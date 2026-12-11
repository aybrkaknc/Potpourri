import { applyDom, initI18n } from '../core/i18n.js';
import { getSettings } from '../core/storage.js';
import { luminance, parseColor } from '../tools/color-picker/color.js';

function applyAccent(accent) {
  const rgb = parseColor(accent) || [239, 159, 39];
  const style = document.documentElement.style;
  style.setProperty('--pp-accent', accent);
  style.setProperty('--pp-on-accent', luminance(rgb) > 0.4 ? '#1f1f1d' : '#ffffff');
}

// Shared startup for popup, side panel, options and welcome pages.
export async function boot() {
  await initI18n();
  applyDom();
  const settings = await getSettings();
  applyAccent(settings.accent);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.lang) location.reload();
    if (changes.accent) applyAccent(changes.accent.newValue);
  });
  return settings;
}
