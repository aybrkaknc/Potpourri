import { t } from '../../core/i18n.js';
import { icon } from '../../ui/icons.js';
import { isJpeg, parseExif, stripJpegMetadata } from './parser.js';
import { originPattern } from '../../core/perms.js';

const IFD_LABEL = { ifd0: 'Image', exif: 'Exif', gps: 'GPS', interop: 'Interop' };

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

const fileName = (url) => {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop() || 'image');
  } catch {
    return 'image';
  }
};

async function reencodePng(blob) {
  const bmp = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bmp.width, bmp.height);
  canvas.getContext('2d').drawImage(bmp, 0, 0);
  return canvas.convertToBlob({ type: 'image/png' });
}

export async function render(el, data) {
  el.innerHTML = '';
  const wrap = document.createElement('div');
  el.append(wrap);

  const pickFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', () => input.files[0] && analyze(input.files[0], input.files[0].name));
    input.click();
  };

  const picker = () => {
    const box = document.createElement('div');
    box.innerHTML = `<p class="pp-muted">${t('exifHint')}</p>`;
    const btn = document.createElement('button');
    btn.className = 'pp-btn pp-block';
    btn.textContent = t('exifChoose');
    btn.addEventListener('click', pickFile);
    box.append(btn);
    return box;
  };

  const showError = (message, url) => {
    wrap.innerHTML = '';
    const err = document.createElement('div');
    err.className = 'pp-badge pp-danger';
    err.setAttribute('role', 'alert');
    err.textContent = message;
    wrap.append(err);
    const origin = url && originPattern(url);
    if (origin) {
      const allow = document.createElement('button');
      allow.className = 'pp-btn pp-block';
      allow.style.marginTop = '10px';
      allow.textContent = t('exifAllow');
      allow.addEventListener('click', async () => {
        if (await chrome.permissions.request({ origins: [origin] })) render(el, data);
      });
      wrap.append(allow);
    }
    const sep = document.createElement('div');
    sep.style.marginTop = '10px';
    sep.append(picker());
    wrap.append(sep);
  };

  async function analyze(source, name) {
    wrap.innerHTML = `<p class="pp-muted">${t('exifLoading')}</p>`;
    let blob;
    try {
      if (typeof source === 'string') {
        const res = await fetch(source);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        blob = await res.blob();
      } else {
        blob = source;
      }
    } catch (err) {
      console.error(err);
      return showError(t('exifFetchFailed'), typeof source === 'string' ? source : null);
    }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const result = parseExif(bytes);
    draw(blob, bytes, result, name);
  }

  function draw(blob, bytes, result, name) {
    wrap.innerHTML = '';
    const thumb = document.createElement('img');
    thumb.src = URL.createObjectURL(blob);
    thumb.alt = name;
    thumb.style.cssText = 'display:block;width:100%;max-height:180px;object-fit:contain;border-radius:8px;background:var(--pp-bg2)';
    thumb.addEventListener('load', () => {
      cap.textContent = `${name} - ${thumb.naturalWidth} x ${thumb.naturalHeight} - ${(blob.size / 1024).toFixed(0)} KB`;
    });
    const cap = document.createElement('div');
    cap.className = 'pp-muted';
    cap.style.margin = '6px 0';
    wrap.append(thumb, cap);

    if (!result) {
      const b = document.createElement('div');
      b.className = 'pp-badge pp-warn';
      b.textContent = t('exifUnsupported');
      wrap.append(b);
      return;
    }
    const s = result.summary;
    if (s.gps) {
      const b = document.createElement('div');
      b.className = 'pp-badge pp-warn';
      b.innerHTML = `${icon('pin')}<span></span>`;
      b.lastChild.textContent = t('exifGpsWarning');
      wrap.append(b);
    }
    if (!result.tags.length) {
      const n = document.createElement('p');
      n.className = 'pp-muted';
      n.textContent = t('exifNone');
      wrap.append(n);
    } else {
      const title = document.createElement('div');
      title.className = 'pp-section';
      title.textContent = t('exifSummary');
      wrap.append(title);
      const rows = [
        ['exifCamera', s.camera], ['exifLens', s.lens], ['exifExposure', s.exposure], ['exifDate', s.date],
        ['exifSoftware', s.software],
        ['exifGps', s.gps ? `${s.gps.lat}, ${s.gps.lon}` : null],
      ];
      for (const [key, value] of rows) {
        if (!value) continue;
        const row = document.createElement('div');
        row.className = 'pp-row';
        const k = document.createElement('span');
        k.textContent = t(key);
        const v = document.createElement('span');
        v.textContent = value;
        if (key === 'exifGps') {
          v.style.cssText = 'display:inline-flex;align-items:center;gap:4px';
          const copy = document.createElement('button');
          copy.className = 'pp-icon-btn';
          copy.setAttribute('aria-label', t('copy'));
          copy.innerHTML = icon('copy');
          copy.addEventListener('click', () => navigator.clipboard.writeText(value));
          v.append(copy);
        }
        row.append(k, v);
        wrap.append(row);
      }

      const all = document.createElement('div');
      all.className = 'pp-section';
      all.textContent = t('exifAllTags');
      const search = document.createElement('input');
      search.className = 'pp-input';
      search.type = 'search';
      search.placeholder = t('exifSearch');
      search.setAttribute('aria-label', t('exifSearch'));
      const list = document.createElement('div');
      const paint = () => {
        const q = search.value.trim().toLowerCase();
        list.innerHTML = '';
        for (const tag of result.tags) {
          const text = Array.isArray(tag.value) ? tag.value.map((n) => (typeof n === 'number' ? Math.round(n * 1e4) / 1e4 : n)).join(', ') : String(tag.value);
          if (q && !`${tag.name} ${text}`.toLowerCase().includes(q)) continue;
          const row = document.createElement('div');
          row.className = 'pp-row';
          const k = document.createElement('span');
          k.textContent = `${IFD_LABEL[tag.ifd] || tag.ifd}: ${tag.name}`;
          const v = document.createElement('span');
          v.className = 'pp-mono';
          v.textContent = text;
          row.append(k, v);
          list.append(row);
        }
      };
      search.addEventListener('input', paint);
      paint();
      wrap.append(all, search, list);
    }

    const actions = document.createElement('div');
    actions.style.cssText = 'display:grid;gap:8px;margin-top:14px';
    const strip = document.createElement('button');
    strip.className = 'pp-btn pp-primary pp-block';
    strip.textContent = t('exifStrip');
    strip.addEventListener('click', async () => {
      try {
        const base = name.replace(/\.[^.]+$/, '');
        if (isJpeg(bytes)) {
          download(new Blob([stripJpegMetadata(bytes)], { type: 'image/jpeg' }), `${base}-clean.jpg`);
        } else {
          download(await reencodePng(blob), `${base}-clean.png`);
        }
      } catch (err) {
        console.error(err);
        strip.textContent = t('exifStripFailed');
      }
    });
    const json = document.createElement('button');
    json.className = 'pp-btn pp-block';
    json.textContent = t('exifCopyJson');
    json.addEventListener('click', async () => {
      await navigator.clipboard.writeText(JSON.stringify(Object.fromEntries(result.tags.map((x) => [`${x.ifd}.${x.name}`, x.value])), null, 2));
      json.textContent = t('copied');
    });
    actions.append(strip, json);
    wrap.append(actions);
  }

  if (data?.url) analyze(data.url, fileName(data.url));
  else wrap.append(picker());
}
