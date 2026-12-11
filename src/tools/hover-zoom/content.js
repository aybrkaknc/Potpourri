import { mount } from '../../ui/overlay.js';
import { fitSize, pickSource, placePreview, worthShowing } from './resolve.js';

const DEFAULTS = { shiftOnly: false, size: 80, delay: 150 };
const CSS = `.pp-zoom { position: fixed; background: #fff; border-radius: 6px; box-shadow: 0 10px 40px rgba(0,0,0,.45); object-fit: contain; pointer-events: none; }`;

let cfg = { ...DEFAULTS };
let enabled = false;
let attached = false;
let view = null;
let zoomEl = null;
let target = null;
let timer = 0;
let cursor = { x: 0, y: 0 };
let token = 0;

async function loadConfig() {
  const s = await chrome.storage.sync.get(['enabled', 'tools', 'disabledSites']);
  cfg = { ...DEFAULTS, ...(s.tools?.['hover-zoom'] || {}) };
  const on = s.enabled?.['hover-zoom'] ?? true;
  const siteOff = (s.disabledSites || []).includes(location.hostname);
  enabled = on && !siteOff;
}

function hide() {
  clearTimeout(timer);
  token++;
  target = null;
  if (zoomEl) zoomEl.hidden = true;
}

async function ensureView() {
  if (view) return;
  view = await mount({ id: 'hover-zoom', extraCss: CSS });
  zoomEl = document.createElement('img');
  zoomEl.className = 'pp-zoom';
  zoomEl.alt = '';
  zoomEl.hidden = true;
  view.root.append(zoomEl);
}

function sourceFor(img) {
  const a = img.closest('a');
  return pickSource({
    src: img.getAttribute('src'),
    currentSrc: img.currentSrc,
    srcset: img.getAttribute('srcset'),
    href: a?.href,
    dataset: { ...img.dataset },
    base: document.baseURI,
  });
}

async function show(img) {
  const mine = ++token;
  const source = sourceFor(img);
  if (!source) return;
  await ensureView();
  const probe = new Image();
  probe.src = source.url;
  try {
    await probe.decode();
  } catch {
    return;
  }
  if (mine !== token || target !== img) return;
  const rect = img.getBoundingClientRect();
  const natural = { width: probe.naturalWidth, height: probe.naturalHeight };
  if (!worthShowing(rect, natural)) return;
  const max = cfg.size / 100;
  const size = fitSize(natural, innerWidth * max, innerHeight * max);
  zoomEl.src = source.url;
  zoomEl.style.width = `${size.width}px`;
  zoomEl.style.height = `${size.height}px`;
  zoomEl.hidden = false;
  position(size);
}

function position(size = { width: zoomEl.offsetWidth, height: zoomEl.offsetHeight }) {
  const { left, top } = placePreview(cursor, size, { width: innerWidth, height: innerHeight });
  zoomEl.style.left = `${left}px`;
  zoomEl.style.top = `${top}px`;
}

function schedule(img, shiftHeld) {
  clearTimeout(timer);
  if (cfg.shiftOnly && !shiftHeld) return;
  timer = setTimeout(() => show(img), cfg.delay);
}

const onOver = (e) => {
  const img = e.target instanceof Element ? e.target.closest('img') : null;
  if (!img || (view && view.contains(img))) return;
  const r = img.getBoundingClientRect();
  if (r.width < 24 || r.height < 24) return;
  cursor = { x: e.clientX, y: e.clientY };
  target = img;
  schedule(img, e.shiftKey);
};
const onOut = (e) => {
  if (target && e.target === target) hide();
};
let frame = 0;
const onMove = (e) => {
  cursor = { x: e.clientX, y: e.clientY };
  if (!zoomEl || zoomEl.hidden) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => position());
};
const onKey = (e) => {
  if (e.key === 'Escape') hide();
  else if (e.key === 'Shift' && cfg.shiftOnly && target && (!zoomEl || zoomEl.hidden)) schedule(target, true);
};

function attach() {
  if (attached) return;
  attached = true;
  document.addEventListener('mouseover', onOver, true);
  document.addEventListener('mouseout', onOut, true);
  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('scroll', hide, true);
}

function detach() {
  if (!attached) return;
  attached = false;
  document.removeEventListener('mouseover', onOver, true);
  document.removeEventListener('mouseout', onOut, true);
  document.removeEventListener('mousemove', onMove, true);
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('mousedown', hide, true);
  document.removeEventListener('scroll', hide, true);
  hide();
}

function sync() {
  if (enabled) attach();
  else detach();
}

export async function start() {
  if (window.top !== window) return;
  await loadConfig();
  sync();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') loadConfig().then(sync);
  });
}
