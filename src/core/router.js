const handlers = new Map();

export function on(tool, action, fn) {
  handlers.set(`${tool}.${action}`, fn);
}

export function listen() {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || !msg.tool) return false;
    const fn = handlers.get(`${msg.tool}.${msg.action}`);
    if (!fn) return false;
    Promise.resolve()
      .then(() => fn(msg.data, sender))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => {
        console.error(`[potpourri] ${msg.tool}.${msg.action}`, err);
        sendResponse({ ok: false, error: String(err?.message || err) });
      });
    return true;
  });
}

export async function call(tool, action, data) {
  const res = await chrome.runtime.sendMessage({ tool, action, data });
  if (!res?.ok) throw new Error(res?.error || 'No response');
  return res.data;
}
