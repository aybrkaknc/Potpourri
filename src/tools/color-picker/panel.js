import { t } from '../../core/i18n.js';
import { injectModule } from '../../core/inject.js';
import { getSettings, toolSettings } from '../../core/storage.js';
import { icon } from '../../ui/icons.js';
import meta from './meta.js';
import { contrastRatio, parseColor, toHex, toHslString, toRgbString, wcag } from './color.js';

const KEY = 'colorHistory';

const swatch = (hex, label) => {
  const b = document.createElement('button');
  b.className = 'pp-icon-btn';
  b.style.cssText = `width:26px;height:26px;border-radius:6px;background:${hex};border:1px solid var(--pp-border-strong)`;
  b.setAttribute('aria-label', label || hex);
  b.title = hex;
  return b;
};

export async function render(el) {
  const state = { current: null, fg: null, bg: null };
  const settings = toolSettings(await getSettings(), meta);
  const stored = (await chrome.storage.local.get(KEY))[KEY] || [];
  let history = stored.slice(0, settings.historySize);

  el.innerHTML = '';
  const root = document.createElement('div');
  el.append(root);

  const pick = document.createElement('button');
  pick.className = 'pp-btn pp-primary pp-block';
  pick.innerHTML = `${icon('pipette')}<span>${t('colorPick')}</span>`;
  const status = document.createElement('p');
  status.className = 'pp-muted';
  status.setAttribute('aria-live', 'polite');
  root.append(pick, status);

  const current = document.createElement('div');
  const hist = document.createElement('div');
  const paletteBox = document.createElement('div');
  const contrast = document.createElement('div');
  root.append(current, hist, paletteBox, contrast);

  const copy = (text, btn) => {
    navigator.clipboard.writeText(text);
    const prev = btn.textContent;
    btn.textContent = t('copied');
    setTimeout(() => { btn.textContent = prev; }, 1000);
  };

  function paintCurrent() {
    current.innerHTML = '';
    if (!state.current) return;
    const rgb = parseColor(state.current);
    const big = document.createElement('div');
    big.style.cssText = `height:56px;border-radius:10px;margin:10px 0;background:${state.current};border:1px solid var(--pp-border-strong)`;
    current.append(big);
    for (const value of [toHex(rgb), toRgbString(rgb), toHslString(rgb)]) {
      const row = document.createElement('div');
      row.className = 'pp-row';
      const text = document.createElement('span');
      text.className = 'pp-mono';
      text.style.color = 'var(--pp-fg)';
      text.textContent = value;
      const btn = document.createElement('button');
      btn.className = 'pp-btn';
      btn.textContent = t('copy');
      btn.addEventListener('click', () => copy(value, btn));
      row.append(text, btn);
      current.append(row);
    }
    const roles = document.createElement('div');
    roles.style.cssText = 'display:flex;gap:6px;margin-top:8px';
    for (const [role, key] of [['fg', 'colorSetText'], ['bg', 'colorSetBackground']]) {
      const b = document.createElement('button');
      b.className = 'pp-btn';
      b.textContent = t(key);
      b.addEventListener('click', () => { state[role] = state.current; paintContrast(); });
      roles.append(b);
    }
    current.append(roles);
  }

  function paintHistory() {
    hist.innerHTML = '';
    if (!history.length) return;
    const title = document.createElement('div');
    title.className = 'pp-section';
    title.textContent = t('colorHistory');
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    for (const hex of history) {
      const b = swatch(hex);
      b.addEventListener('click', () => select(hex, false));
      row.append(b);
    }
    hist.append(title, row);
  }

  function paintContrast() {
    contrast.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'pp-section';
    title.textContent = t('colorContrast');
    contrast.append(title);
    if (!state.fg || !state.bg) {
      const hint = document.createElement('p');
      hint.className = 'pp-muted';
      hint.textContent = t('colorContrastHint');
      contrast.append(hint);
      return;
    }
    const ratio = contrastRatio(parseColor(state.fg), parseColor(state.bg));
    const result = wcag(ratio);
    const preview = document.createElement('div');
    preview.style.cssText = `padding:10px;border-radius:8px;background:${state.bg};color:${state.fg};border:1px solid var(--pp-border-strong)`;
    preview.textContent = t('colorSampleText');
    const ratioEl = document.createElement('div');
    ratioEl.style.cssText = 'font-size:20px;font-weight:600;margin:8px 0';
    ratioEl.textContent = `${ratio.toFixed(2)} : 1`;
    const badges = document.createElement('div');
    badges.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    for (const [label, ok] of [['AA', result.aa], ['AA ' + t('colorLarge'), result.aaLarge], ['AAA', result.aaa], ['AAA ' + t('colorLarge'), result.aaaLarge]]) {
      const b = document.createElement('span');
      b.className = `pp-badge ${ok ? 'pp-ok' : 'pp-danger'}`;
      b.textContent = `${label}: ${ok ? t('colorPass') : t('colorFail')}`;
      badges.append(b);
    }
    contrast.append(preview, ratioEl, badges);
  }

  async function select(hex, remember = true) {
    state.current = hex;
    paintCurrent();
    if (!remember) return;
    history = [hex, ...history.filter((h) => h !== hex)].slice(0, settings.historySize);
    await chrome.storage.local.set({ [KEY]: history });
    paintHistory();
  }

  async function pickColor() {
    status.textContent = '';
    if (!('EyeDropper' in window)) {
      status.textContent = t('colorNoEyedropper');
      return;
    }
    try {
      const { sRGBHex } = await new EyeDropper().open();
      await select(toHex(parseColor(sRGBHex)));
    } catch (err) {
      if (err?.name !== 'AbortError') status.textContent = t('colorPickFailed');
    }
  }
  pick.addEventListener('click', pickColor);

  const paletteBtn = document.createElement('button');
  paletteBtn.className = 'pp-btn pp-block';
  paletteBtn.style.marginTop = '10px';
  paletteBtn.textContent = t('colorPalette');
  paletteBtn.addEventListener('click', async () => {
    paletteBox.innerHTML = '';
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const colors = await injectModule(tab.id, 'src/tools/color-picker/palette.js');
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
      for (const hex of colors || []) {
        const b = swatch(hex);
        b.addEventListener('click', () => select(hex));
        row.append(b);
      }
      paletteBox.append(row);
      if (!colors?.length) paletteBox.textContent = t('colorPaletteEmpty');
    } catch (err) {
      console.warn(err);
      paletteBox.innerHTML = '';
      const e = document.createElement('p');
      e.className = 'pp-badge pp-danger';
      e.textContent = t('colorPaletteFailed');
      paletteBox.append(e);
    }
  });
  root.insertBefore(paletteBtn, current);

  paintHistory();
  paintContrast();
  pick.focus();
}
