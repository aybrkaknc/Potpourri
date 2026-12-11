const cache = {};
let dict = {};
let lang = 'en';

async function load(code) {
  if (!cache[code]) {
    const res = await fetch(chrome.runtime.getURL(`_locales/${code}/messages.json`));
    cache[code] = await res.json();
  }
  return cache[code];
}

export function resolveLang(pref) {
  if (pref === 'tr' || pref === 'en') return pref;
  return chrome.i18n.getUILanguage().toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

// Merges English under the chosen language so a missing key never shows raw.
export async function initI18n() {
  const { lang: pref = 'auto' } = await chrome.storage.sync.get('lang');
  lang = resolveLang(pref);
  const [en, chosen] = await Promise.all([load('en'), load(lang)]);
  dict = Object.fromEntries(Object.entries({ ...en, ...chosen }).map(([k, v]) => [k, v.message]));
  return lang;
}

export function setDict(next, nextLang = 'en') {
  dict = next;
  lang = nextLang;
}

export const getDict = () => dict;
export const getLang = () => lang;

export function t(key, ...subs) {
  const message = dict[key] ?? key;
  return message.replace(/\{(\d+)\}/g, (_, i) => subs[i] ?? '');
}

export function applyDom(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    }
  }
  document.documentElement.lang = lang;
}
