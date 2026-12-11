import { boot } from '../src/ui/page.js';
import { t } from '../src/core/i18n.js';
import { byId } from '../src/registry.js';
import { icon } from '../src/ui/icons.js';

await boot();
const title = document.getElementById('title');
const panel = document.getElementById('panel');
const close = document.getElementById('close');
close.innerHTML = icon('x');
close.addEventListener('click', () => window.close());

// Same module path pattern per tool: src/tools/<id>/panel.js exporting render(el, data).
const loaders = {
  'save-image': () => import('../src/tools/save-image/panel.js'),
  'exif-viewer': () => import('../src/tools/exif-viewer/panel.js'),
  'color-picker': () => import('../src/tools/color-picker/panel.js'),
};

let current = null;

async function show(state) {
  panel.innerHTML = '';
  const meta = state && byId(state.tool);
  if (!meta || !loaders[meta.id]) {
    title.textContent = 'Potpourri';
    panel.innerHTML = `<p class="empty">${t('panelEmpty')}</p>`;
    return;
  }
  current = state;
  title.textContent = t(meta.nameKey);
  try {
    const mod = await loaders[meta.id]();
    await mod.render(panel, state.data || {});
  } catch (err) {
    console.error(err);
    panel.innerHTML = `<div class="pp-badge pp-danger">${t('panelError')}</div>`;
  }
}

const { panel: initial } = await chrome.storage.session.get('panel');
await show(initial);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.panel) show(changes.panel.newValue);
});
// A host permission granted after the panel opened (EXIF on cross-origin images).
chrome.permissions.onAdded.addListener(() => current && show(current));
