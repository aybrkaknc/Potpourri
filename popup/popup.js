import { boot } from '../src/ui/page.js';
import { t } from '../src/core/i18n.js';
import { getSettings, isEnabled, setSettings, touchRecent } from '../src/core/storage.js';
import { call } from '../src/core/router.js';
import { categories, tools } from '../src/registry.js';
import { icon } from '../src/ui/icons.js';

let settings = await boot();
document.getElementById('settings').innerHTML = icon('sliders');
document.getElementById('settings').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});

const content = document.getElementById('content');
const chips = document.getElementById('chips');
const search = document.getElementById('search');
let activeCat = 'all';
let host = null;

try {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  host = tab?.url ? new URL(tab.url).hostname : null;
} catch {
  host = null;
}

async function activate(meta) {
  const mode = meta.popup?.mode;
  if (mode === 'panel') {
    // open() needs the click's user gesture, so it runs before any other await.
    const win = await chrome.windows.getCurrent();
    const opened = chrome.sidePanel.open({ windowId: win.id });
    await chrome.storage.session.set({ panel: { tool: meta.id, data: {}, ts: Date.now() } });
    await opened;
    await touchRecent(meta.id);
    window.close();
  } else if (mode === 'run') {
    await touchRecent(meta.id);
    await call(meta.id, 'run');
    window.close();
  }
}

function card(meta) {
  const wrap = document.createElement('div');
  wrap.style.position = 'relative';
  const el = document.createElement(meta.popup?.mode === 'toggle' ? 'div' : 'button');
  el.className = 'pp-card';
  el.style.width = '100%';
  el.innerHTML = `<span class="head">${icon(meta.icon)}<span class="pp-card-title"></span></span><span class="pp-card-desc"></span>`;
  el.querySelector('.pp-card-title').textContent = t(meta.nameKey);
  el.querySelector('.pp-card-desc').textContent = t(meta.descKey);
  if (meta.popup?.mode === 'toggle') {
    const row = document.createElement('div');
    row.className = 'togglerow';
    const label = document.createElement('label');
    label.className = 'pp-switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = isEnabled(settings, meta);
    input.setAttribute('aria-label', t(meta.nameKey));
    input.addEventListener('change', async () => {
      settings.enabled = { ...settings.enabled, [meta.id]: input.checked };
      await setSettings({ enabled: settings.enabled });
    });
    label.append(input, document.createElement('span'));
    row.append(label);
    if (host) {
      const site = document.createElement('button');
      site.className = 'site';
      const off = settings.disabledSites.includes(host);
      site.textContent = off ? t('enableOnSite') : t('disableOnSite');
      site.addEventListener('click', async () => {
        const list = new Set(settings.disabledSites);
        if (list.has(host)) list.delete(host);
        else list.add(host);
        settings.disabledSites = [...list];
        await setSettings({ disabledSites: settings.disabledSites });
        site.textContent = list.has(host) ? t('enableOnSite') : t('disableOnSite');
      });
      row.append(site);
    }
    el.append(row);
  } else {
    el.addEventListener('click', () => activate(meta));
  }
  const star = document.createElement('button');
  star.className = 'pp-icon-btn star';
  const pinned = settings.pinned.includes(meta.id);
  star.setAttribute('aria-pressed', String(pinned));
  star.setAttribute('aria-label', t(pinned ? 'unpinTool' : 'pinTool'));
  star.innerHTML = icon('star', { filled: pinned });
  star.addEventListener('click', async (e) => {
    e.stopPropagation();
    const set = new Set(settings.pinned);
    if (set.has(meta.id)) set.delete(meta.id);
    else set.add(meta.id);
    settings.pinned = [...set];
    await setSettings({ pinned: settings.pinned });
    paint();
  });
  wrap.append(el, star);
  return wrap;
}

function section(title, items) {
  if (!items.length) return;
  const head = document.createElement('div');
  head.className = 'pp-section';
  head.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'grid';
  for (const meta of items) grid.append(card(meta));
  content.append(head, grid);
}

function paint() {
  const q = search.value.trim().toLowerCase();
  const visible = tools.filter((m) => isEnabled(settings, m));
  const match = (m) => !q || `${t(m.nameKey)} ${t(m.descKey)}`.toLowerCase().includes(q);
  content.innerHTML = '';

  chips.innerHTML = '';
  const used = categories.filter((c) => visible.some((m) => m.category === c.id));
  for (const cat of [{ id: 'all', nameKey: 'catAll' }, ...used]) {
    const b = document.createElement('button');
    b.className = 'pp-chip';
    b.textContent = t(cat.nameKey);
    b.setAttribute('aria-pressed', String(activeCat === cat.id));
    b.addEventListener('click', () => { activeCat = cat.id; paint(); });
    chips.append(b);
  }

  const inCat = visible.filter((m) => (activeCat === 'all' || m.category === activeCat) && match(m));
  if (!inCat.length) {
    content.innerHTML = `<div class="empty">${t('noToolsFound')}</div>`;
    return;
  }
  if (!q && activeCat === 'all') {
    const pinned = inCat.filter((m) => settings.pinned.includes(m.id));
    const recent = settings.recent.map((id) => inCat.find((m) => m.id === id)).filter((m) => m && !pinned.includes(m)).slice(0, 2);
    section(t('pinned'), pinned);
    section(t('recent'), recent);
  }
  for (const cat of categories) section(t(cat.nameKey), inCat.filter((m) => m.category === cat.id));
}

search.addEventListener('input', paint);
search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') content.querySelector('.pp-card:not(div)')?.click();
  if (e.key === 'ArrowDown') content.querySelector('.pp-card')?.focus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== search) {
    e.preventDefault();
    search.focus();
  }
});
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync') return;
  settings = await getSettings();
  paint();
});
paint();
search.focus();
