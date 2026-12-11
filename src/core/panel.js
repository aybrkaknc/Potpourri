// Stores what the side panel should show, then opens it. open() needs a user gesture,
// so callers must not await anything before calling this.
export function openPanel(toolId, data = {}, { tabId, windowId } = {}) {
  const opened = windowId != null
    ? chrome.sidePanel.open({ windowId })
    : chrome.sidePanel.open({ tabId });
  const stored = chrome.storage.session.set({ panel: { tool: toolId, data, ts: Date.now() } });
  return Promise.all([opened, stored]);
}
