import { boot } from '../src/ui/page.js';
import { t } from '../src/core/i18n.js';
import { getSettings, isEnabled, setSettings } from '../src/core/storage.js';
import { tools } from '../src/registry.js';
import { icon } from '../src/ui/icons.js';

const settings = await boot();
const list = document.getElementById('tools');
for (const meta of tools) {
  const row = document.createElement('div');
  row.className = 'tool';
  row.innerHTML = `${icon(meta.icon)}<div class="text"><strong></strong><div class="pp-muted"></div></div>`;
  row.querySelector('strong').textContent = t(meta.nameKey);
  row.querySelector('.pp-muted').textContent = t(meta.descKey);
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
  row.append(label);
  list.append(row);
}

const langButtons = document.querySelectorAll('[data-lang]');
const labels = { auto: t('langAuto') };
for (const b of langButtons) {
  if (b.dataset.lang === 'auto') b.textContent = labels.auto;
  b.setAttribute('aria-pressed', String(settings.lang === b.dataset.lang));
  b.addEventListener('click', () => setSettings({ lang: b.dataset.lang }));
}
document.getElementById('done').addEventListener('click', () => window.close());
