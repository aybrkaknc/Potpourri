import { boot } from '../src/ui/page.js';
import { t } from '../src/core/i18n.js';
import { DEFAULTS, getSettings, isEnabled, setSettings } from '../src/core/storage.js';
import { tools } from '../src/registry.js';
import { icon } from '../src/ui/icons.js';
import { renderToolSettings } from '../src/ui/settings-form.js';

let settings = await boot();
const msg = document.getElementById('msg');
const say = (text) => { msg.textContent = text; };

const lang = document.getElementById('lang');
lang.value = settings.lang;
lang.addEventListener('change', () => setSettings({ lang: lang.value }));

const sites = document.getElementById('sites');
sites.value = settings.disabledSites.join('\n');
sites.addEventListener('change', () => {
  const list = [...new Set(sites.value.split(/[\s,]+/).map((s) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean))];
  sites.value = list.join('\n');
  setSettings({ disabledSites: list });
});

const accents = document.getElementById('accents');
const PRESETS = ['#EF9F27', '#378ADD', '#1D9E75', '#D85A30', '#7F77DD', '#D4537E'];
function paintAccents() {
  accents.innerHTML = '';
  for (const color of PRESETS) {
    const b = document.createElement('button');
    b.style.background = color;
    b.setAttribute('aria-label', color);
    b.setAttribute('aria-pressed', String(settings.accent.toLowerCase() === color.toLowerCase()));
    b.addEventListener('click', async () => {
      settings.accent = color;
      await setSettings({ accent: color });
      paintAccents();
    });
    accents.append(b);
  }
  const custom = document.createElement('input');
  custom.type = 'color';
  custom.value = settings.accent;
  custom.setAttribute('aria-label', t('optAccent'));
  custom.addEventListener('change', async () => {
    settings.accent = custom.value;
    await setSettings({ accent: custom.value });
    paintAccents();
  });
  accents.append(custom);
}
paintAccents();

const list = document.getElementById('toolList');
for (const meta of tools) {
  const box = document.createElement('div');
  box.className = 'tool';
  box.id = `tool-${meta.id}`;
  box.innerHTML = `<div class="tool-head">${icon(meta.icon)}<div class="text"><strong></strong><div class="pp-muted"></div></div></div>`;
  box.querySelector('strong').textContent = t(meta.nameKey);
  box.querySelector('.pp-muted').textContent = t(meta.descKey);
  const label = document.createElement('label');
  label.className = 'pp-switch';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = isEnabled(settings, meta);
  input.setAttribute('aria-label', t(meta.nameKey));
  input.addEventListener('change', async () => {
    const { enabled } = await getSettings();
    await setSettings({ enabled: { ...enabled, [meta.id]: input.checked } });
  });
  label.append(input, document.createElement('span'));
  box.querySelector('.tool-head').append(label);
  if (meta.settings?.length) {
    const form = document.createElement('div');
    form.className = 'tool-settings';
    renderToolSettings(form, meta, settings);
    box.append(form);
  }
  list.append(box);
}

document.getElementById('export').addEventListener('click', async () => {
  const data = await getSettings();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ potpourri: 1, settings: data }, null, 2)], { type: 'application/json' }));
  a.download = 'potpourri-settings.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  say(t('optExported'));
});

document.getElementById('import').addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.addEventListener('change', async () => {
    try {
      const parsed = JSON.parse(await input.files[0].text());
      if (parsed?.potpourri !== 1 || typeof parsed.settings !== 'object') throw new Error('format');
      const patch = Object.fromEntries(Object.entries(parsed.settings).filter(([k]) => k in DEFAULTS));
      await setSettings(patch);
      say(t('optImported'));
      setTimeout(() => location.reload(), 600);
    } catch {
      say(t('optImportFailed'));
    }
  });
  input.click();
});

document.getElementById('reset').addEventListener('click', async () => {
  if (!confirm(t('optResetConfirm'))) return;
  await chrome.storage.sync.clear();
  location.reload();
});
