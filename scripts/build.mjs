import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const SOURCES = ['src', 'popup', 'sidepanel', 'options', 'welcome', '_locales', 'icons'];
const ICON_SIZES = [16, 32, 48, 128];

const readJson = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  }));
  return nested.flat().sort();
}

async function zipDirectory(dir, target) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const file of await listFiles(dir)) {
    const name = Buffer.from(relative(dir, file).split(sep).join('/'));
    const data = await readFile(file);
    const packed = deflateRawSync(data);
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);

    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }

  const centralData = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(centralData.length, 12);
  end.writeUInt32LE(offset, 16);

  await writeFile(target, Buffer.concat([...locals, centralData, end]));
}

function checkI18n() {
  execFileSync(process.execPath, [join(root, 'scripts/check-i18n.mjs')], { stdio: 'inherit' });
}

async function build(dev = false) {
  const out = join(dist, dev ? 'chrome-dev' : 'chrome');
  if (!dev) await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const source of SOURCES) await cp(join(root, source), join(out, source), { recursive: true });

  const manifest = { ...(await readJson('manifests/base.json')), ...(await readJson('manifests/chrome.json')) };
  const icons = {};
  for (const size of ICON_SIZES) {
    const path = `icons/icon-${size}.png`;
    if (existsSync(join(root, path))) icons[size] = path;
  }
  manifest.icons = icons;
  manifest.action = { ...manifest.action, default_icon: icons };

  if (dev) {
    // The reload client runs inside the service worker; it only exists in the dev build.
    await cp(join(root, 'scripts/dev-client.js'), join(out, 'src/dev-client.js'));
    await writeFile(join(out, 'src/dev-background.js'), "import './dev-client.js';\nimport './background.js';\n");
    manifest.background = { ...manifest.background, service_worker: 'src/dev-background.js' };
    manifest.name = `${manifest.name} (dev)`;
    manifest.permissions = [...manifest.permissions, 'tabs'];
    manifest.host_permissions = [...(manifest.host_permissions || []), 'http://127.0.0.1/*'];
  }

  await writeFile(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
  if (dev) return;
  await zipDirectory(out, join(dist, 'chrome.zip'));
  console.log('Built dist/chrome and dist/chrome.zip');
}

export const buildDev = () => build(true);

const isMain = resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  checkI18n();
  await build();
}
