import { t } from '../core/i18n.js';
import { setToolSetting, toolSettings } from '../core/storage.js';

// Renders the controls declared in meta.settings; each change is saved immediately.
export function renderToolSettings(container, meta, settings) {
  const values = toolSettings(settings, meta);
  for (const def of meta.settings || []) {
    const id = `set-${meta.id}-${def.key}`;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = t(def.labelKey);
    let input;
    if (def.type === 'checkbox') {
      const wrap = document.createElement('span');
      wrap.className = 'pp-switch';
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!values[def.key];
      const track = document.createElement('span');
      wrap.append(input, track);
      input.addEventListener('change', () => setToolSetting(meta.id, def.key, input.checked));
      input.id = id;
      row.append(label, wrap);
    } else if (def.type === 'range') {
      const wrap = document.createElement('span');
      wrap.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:150px';
      input = document.createElement('input');
      input.type = 'range';
      input.min = def.min;
      input.max = def.max;
      input.step = def.step;
      input.value = values[def.key];
      input.style.flex = '1';
      const out = document.createElement('output');
      out.textContent = input.value;
      out.style.minWidth = '28px';
      input.addEventListener('input', () => { out.textContent = input.value; });
      input.addEventListener('change', () => setToolSetting(meta.id, def.key, Number(input.value)));
      input.id = id;
      wrap.append(input, out);
      row.append(label, wrap);
    } else if (def.type === 'select') {
      input = document.createElement('select');
      input.className = 'pp-select';
      input.style.width = 'auto';
      for (const opt of def.options) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        input.append(o);
      }
      input.value = values[def.key];
      input.addEventListener('change', () => {
        const raw = input.value;
        setToolSetting(meta.id, def.key, Number.isNaN(Number(raw)) ? raw : Number(raw));
      });
      input.id = id;
      row.append(label, input);
    }
    container.append(row);
  }
}
