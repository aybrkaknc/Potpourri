import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = async (lang) => JSON.parse(await readFile(join(root, `_locales/${lang}/messages.json`), 'utf8'));
const en = await load('en');
const tr = await load('tr');
const errors = [];

for (const key of Object.keys(en)) if (!(key in tr)) errors.push(`missing in tr: ${key}`);
for (const key of Object.keys(tr)) if (!(key in en)) errors.push(`missing in en: ${key}`);
for (const [lang, dict] of [['en', en], ['tr', tr]]) {
  for (const [key, value] of Object.entries(dict)) {
    if (typeof value?.message !== 'string' || !value.message) errors.push(`empty message: ${lang}.${key}`);
  }
}

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

const used = new Set();
for (const dir of ['src', 'popup', 'sidepanel', 'options', 'welcome']) {
  for (const file of await walk(join(root, dir))) {
    if (!/\.(js|html)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    for (const m of text.matchAll(/\bt\(\s*['"]([A-Za-z0-9_]+)['"]/g)) used.add(m[1]);
    for (const m of text.matchAll(/data-i18n(?:-attr)?="([^"]+)"/g)) {
      for (const part of m[1].split(';')) used.add(part.includes(':') ? part.split(':')[1] : part);
    }
    for (const m of text.matchAll(/(?:nameKey|descKey|labelKey|titleKey|hintKey):\s*['"]([A-Za-z0-9_]+)['"]/g)) used.add(m[1]);
  }
}
for (const key of used) if (!(key in en)) errors.push(`used but undefined: ${key}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`i18n ok: ${Object.keys(en).length} keys, ${used.size} used`);
