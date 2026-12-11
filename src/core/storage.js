export const DEFAULTS = {
  lang: 'auto',
  accent: '#EF9F27',
  enabled: {},
  pinned: [],
  recent: [],
  tools: {},
  disabledSites: [],
};

export async function getSettings() {
  return { ...DEFAULTS, ...(await chrome.storage.sync.get(null)) };
}

export async function setSettings(patch) {
  await chrome.storage.sync.set(patch);
}

export function isEnabled(settings, meta) {
  return settings.enabled[meta.id] ?? meta.defaultEnabled !== false;
}

export function toolSettings(settings, meta) {
  const defaults = Object.fromEntries((meta.settings || []).map((s) => [s.key, s.default]));
  return { ...defaults, ...(settings.tools[meta.id] || {}) };
}

export async function setToolSetting(id, key, value) {
  const { tools } = await getSettings();
  await setSettings({ tools: { ...tools, [id]: { ...(tools[id] || {}), [key]: value } } });
}

export async function touchRecent(id) {
  const { recent } = await getSettings();
  await setSettings({ recent: [id, ...recent.filter((r) => r !== id)].slice(0, 6) });
}
