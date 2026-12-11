import { initI18n, t, getDict, getLang } from './core/i18n.js';
import { getSettings, isEnabled, toolSettings } from './core/storage.js';
import { injectModule } from './core/inject.js';
import { openPanel } from './core/panel.js';
import { call, listen, on } from './core/router.js';
import { categories, tools } from './registry.js';
import { backends } from './backends.js';

const handlers = { menu: new Map(), command: new Map() };

function makeCtx(meta) {
  return {
    meta,
    t,
    ready,
    call,
    on: (action, fn) => on(meta.id, action, fn),
    onMenu: (fn) => handlers.menu.set(meta.id, fn),
    onCommand: (fn) => handlers.command.set(meta.id, fn),
    openPanel,
    inject: injectModule,
    settings: async () => toolSettings(await getSettings(), meta),
    toast: (tabId, message, kind = 'info') =>
      injectModule(tabId, 'src/ui/toast.js', { message, kind }).catch((err) => console.warn('toast failed', err)),
  };
}

async function ready() {
  await initI18n();
}

for (const meta of tools) backends[meta.id]?.register(makeCtx(meta));
on('core', 'strings', () => ({ strings: getDict(), lang: getLang() }));
on('core', 'run', async ({ tool }) => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  await handlers.command.get(tool)?.(tab);
});
listen();

async function rebuildMenus() {
  await ready();
  const settings = await getSettings();
  await chrome.contextMenus.removeAll();
  const entries = [];
  for (const meta of tools) {
    if (!isEnabled(settings, meta)) continue;
    for (const menu of meta.menus || []) entries.push({ meta, menu });
  }
  if (!entries.length) return;
  chrome.contextMenus.create({ id: 'pp', title: 'Potpourri', contexts: ['image'] });
  for (const { meta, menu } of entries) {
    chrome.contextMenus.create({
      id: `pp:${meta.id}:${menu.id}`,
      parentId: 'pp',
      title: t(menu.titleKey),
      contexts: menu.contexts,
    });
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  await rebuildMenus();
  if (details.reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
});
chrome.runtime.onStartup.addListener(rebuildMenus);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && (changes.enabled || changes.lang)) rebuildMenus();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const [, toolId, menuId] = String(info.menuItemId).split(':');
  const handler = handlers.menu.get(toolId);
  // No await before the handler: side panel and permission prompts need the user gesture.
  if (handler) handler(menuId, info, tab);
});

chrome.commands.onCommand.addListener((command, tab) => {
  const meta = tools.find((tool) => tool.command === command);
  if (!meta) return;
  handlers.command.get(meta.id)?.(tab);
});

export { categories };
