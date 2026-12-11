import { setDict, t } from '../../core/i18n.js';
import { mount } from '../../ui/overlay.js';
import { parseColor, toHex } from '../color-picker/color.js';
import { canvasMeasurer, googleFontsUrl, pickUsedFamily, splitStack } from './fonts.js';

const CSS = `
.pp-hl { position: fixed; pointer-events: none; border: 2px solid var(--pp-accent); background: rgba(239,159,39,.15); border-radius: 3px; z-index: 1; }
.pp-hint { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); background: var(--pp-fg); color: var(--pp-bg); padding: 6px 12px; border-radius: 99px; font-size: 12px; }
.pp-fcard { position: fixed; top: 16px; right: 16px; width: 300px; max-height: calc(100vh - 32px); overflow: auto; background: var(--pp-bg); color: var(--pp-fg); border: 1px solid var(--pp-border-strong); border-radius: 12px; padding: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.3); }
.pp-fname { font-size: 18px; font-weight: 600; word-break: break-word; }
`;

let session = null;

function stop() {
  if (!session) return;
  window.removeEventListener('mousemove', session.move, true);
  window.removeEventListener('click', session.click, true);
  window.removeEventListener('keydown', session.key, true);
  session.view.destroy();
  session = null;
  delete window.__ppFont;
}

function describe(el) {
  const cs = getComputedStyle(el);
  const stack = splitStack(cs.fontFamily);
  const used = pickUsedFamily(stack, canvasMeasurer());
  const rgb = parseColor(cs.color) || [0, 0, 0];
  return {
    stack,
    used,
    size: cs.fontSize,
    weight: cs.fontWeight,
    style: cs.fontStyle,
    lineHeight: cs.lineHeight,
    letterSpacing: cs.letterSpacing,
    color: toHex(rgb),
    sample: (el.textContent || '').trim().slice(0, 60),
    css: [
      `font-family: ${cs.fontFamily};`,
      `font-size: ${cs.fontSize};`,
      `font-weight: ${cs.fontWeight};`,
      cs.fontStyle !== 'normal' ? `font-style: ${cs.fontStyle};` : null,
      `line-height: ${cs.lineHeight};`,
      cs.letterSpacing !== 'normal' ? `letter-spacing: ${cs.letterSpacing};` : null,
      `color: ${toHex(rgb)};`,
    ].filter(Boolean).join('\n'),
  };
}

function showCard(view, info, again) {
  view.root.querySelector('.pp-fcard')?.remove();
  const card = document.createElement('div');
  card.className = 'pp-fcard';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', t('fontTitle'));

  const sample = document.createElement('div');
  sample.className = 'pp-fname';
  sample.textContent = info.used.family;
  sample.style.fontFamily = info.stack.map((f) => `"${f}"`).join(', ');
  card.append(sample);
  const sub = document.createElement('div');
  sub.className = 'pp-muted';
  sub.textContent = info.used.generic ? t('fontGenericUsed') : t('fontRendered');
  card.append(sub);

  const rows = [
    ['fontStack', info.stack.join(', ')],
    ['fontSize', info.size],
    ['fontWeight', info.weight + (info.style !== 'normal' ? ` ${info.style}` : '')],
    ['fontLineHeight', info.lineHeight],
    ['fontLetterSpacing', info.letterSpacing],
    ['fontColor', info.color],
  ];
  for (const [key, value] of rows) {
    const row = document.createElement('div');
    row.className = 'pp-row';
    const k = document.createElement('span');
    k.textContent = t(key);
    const v = document.createElement('span');
    v.textContent = value;
    row.append(k, v);
    card.append(row);
  }

  const actions = document.createElement('div');
  actions.style.cssText = 'display:grid;gap:6px;margin-top:12px';
  const copy = document.createElement('button');
  copy.className = 'pp-btn pp-primary pp-block';
  copy.textContent = t('fontCopyCss');
  copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(info.css);
    copy.textContent = t('copied');
  });
  actions.append(copy);
  if (!info.used.generic) {
    const link = document.createElement('a');
    link.className = 'pp-btn pp-block';
    link.href = googleFontsUrl(info.used.family);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = t('fontGoogle');
    actions.append(link);
  }
  const more = document.createElement('button');
  more.className = 'pp-btn pp-block';
  more.textContent = t('fontAgain');
  more.addEventListener('click', again);
  const close = document.createElement('button');
  close.className = 'pp-btn pp-block';
  close.textContent = t('close');
  close.addEventListener('click', stop);
  actions.append(more, close);
  card.append(actions);
  view.root.append(card);
  copy.focus();
}

export async function run({ strings }) {
  if (session) return stop();
  setDict(strings);
  const view = await mount({ id: 'font-finder', extraCss: CSS });
  const hl = document.createElement('div');
  hl.className = 'pp-hl';
  hl.hidden = true;
  const hint = document.createElement('div');
  hint.className = 'pp-hint';
  hint.textContent = t('fontHint');
  view.root.append(hl, hint);

  const ours = (el) => !el || el === view.host;
  let hovering = true;
  const move = (e) => {
    if (!hovering) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (ours(el)) return;
    const r = el.getBoundingClientRect();
    hl.hidden = false;
    Object.assign(hl.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  };
  const click = (e) => {
    if (e.target === view.host) return;
    if (!hovering) return;
    e.preventDefault();
    e.stopPropagation();
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (ours(el)) return;
    hovering = false;
    hl.hidden = true;
    hint.hidden = true;
    showCard(view, describe(el), () => {
      hovering = true;
      hint.hidden = false;
      view.root.querySelector('.pp-fcard')?.remove();
    });
  };
  const key = (e) => {
    if (e.key === 'Escape') stop();
  };
  window.addEventListener('mousemove', move, true);
  window.addEventListener('click', click, true);
  window.addEventListener('keydown', key, true);
  session = { view, move, click, key };
  window.__ppFont = { stop };
}
