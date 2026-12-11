import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2];
if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) {
  console.error('Usage: npm run new-tool <id>   (lowercase letters, digits, dashes)');
  process.exit(1);
}
const dir = join(root, 'src/tools', id);
if (existsSync(dir)) {
  console.error(`src/tools/${id} already exists`);
  process.exit(1);
}

const camel = id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const pascal = camel[0].toUpperCase() + camel.slice(1);
const nameKey = `tool${pascal}Name`;
const descKey = `tool${pascal}Desc`;

await mkdir(dir, { recursive: true });
await writeFile(join(dir, 'meta.js'), `export default {
  id: '${id}',
  icon: 'info',
  category: 'web',
  nameKey: '${nameKey}',
  descKey: '${descKey}',
  popup: { mode: 'panel' },
};
`);
await writeFile(join(dir, 'background.js'), `export function register(ctx) {
  // ctx.onMenu, ctx.onCommand, ctx.on(action, fn), ctx.openPanel, ctx.inject, ctx.toast
}
`);
await writeFile(join(dir, 'panel.js'), `export async function render(el, data) {
  el.textContent = '${id}';
}
`);

const addLine = async (file, anchor, line) => {
  const path = join(root, file);
  const text = await readFile(path, 'utf8');
  await writeFile(path, text.replace(anchor, `${line}\n${anchor}`));
};
await addLine('src/registry.js', '\nexport const tools = [', `import ${camel} from './tools/${id}/meta.js';`);
let registry = await readFile(join(root, 'src/registry.js'), 'utf8');
registry = registry.replace(/export const tools = \[(.*)\];/, (_, list) => `export const tools = [${list}, ${camel}];`);
await writeFile(join(root, 'src/registry.js'), registry);

let backends = await readFile(join(root, 'src/backends.js'), 'utf8');
backends = backends.replace('\n// Service workers', `\nimport * as ${camel} from './tools/${id}/background.js';\n\n// Service workers`);
backends = backends.replace(/\n};\s*$/, `\n  '${id}': ${camel},\n};\n`);
await writeFile(join(root, 'src/backends.js'), backends);

const label = id.replace(/-/g, ' ');
for (const lang of ['en', 'tr']) {
  const path = join(root, `_locales/${lang}/messages.json`);
  const json = JSON.parse(await readFile(path, 'utf8'));
  json[nameKey] = { message: label };
  json[descKey] = { message: label };
  await writeFile(path, JSON.stringify(json, null, 2) + '\n');
}
console.log(`Created src/tools/${id}. Fill in the names in _locales (en and tr), add a loader line in sidepanel/sidepanel.js if it has a panel.`);
