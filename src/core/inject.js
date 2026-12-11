import { getDict, getLang } from './i18n.js';

// Runs `run(args)` exported by an extension module inside the tab (isolated world).
export async function injectModule(tabId, path, args = {}) {
  const payload = { ...args, strings: getDict(), lang: getLang() };
  const [res] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (p, a) => import(chrome.runtime.getURL(p)).then((m) => m.run(a)),
    args: [path, payload],
  });
  return res?.result;
}
