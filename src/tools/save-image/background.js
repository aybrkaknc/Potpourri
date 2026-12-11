import { ensureAll, originPattern } from '../../core/perms.js';

const FORMATS = {
  png: { mime: 'image/png', ext: 'png', qualityKey: null },
  jpg: { mime: 'image/jpeg', ext: 'jpg', qualityKey: 'jpgQuality' },
  webp: { mime: 'image/webp', ext: 'webp', qualityKey: 'webpQuality' },
};

export function baseName(url) {
  try {
    const last = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '');
    const name = last.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim();
    return name.slice(0, 80) || 'image';
  } catch {
    return 'image';
  }
}

async function ensureOffscreen() {
  const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (contexts.length) return;
  await chrome.offscreen.createDocument({
    url: 'src/offscreen/offscreen.html',
    reasons: ['BLOBS'],
    justification: 'Re-encode images to PNG, JPG or WebP',
  });
}

export function register(ctx) {
  ctx.onMenu(async (menuId, info, tab) => {
    const url = info.srcUrl;
    // First await is the permission prompt so the user gesture is still valid.
    const origin = originPattern(url);
    const granted = await ensureAll({
      permissions: ['downloads'],
      origins: origin && menuId !== 'original' ? [origin] : [],
    });
    await ctx.ready();
    if (!url) return ctx.toast(tab.id, ctx.t('errSaveFailed') + ' ' + ctx.t('errSaveNoImage'), 'error');
    if (!granted) return ctx.toast(tab.id, ctx.t('errPermission'), 'error');

    try {
      if (menuId === 'original') {
        await chrome.downloads.download({ url });
        return ctx.toast(tab.id, ctx.t('okSaved'), 'ok');
      }
      const fmt = FORMATS[menuId];
      const settings = await ctx.settings();
      await ensureOffscreen();
      const quality = fmt.qualityKey ? settings[fmt.qualityKey] : 100;
      const out = await ctx.call('offscreen', 'encode', { url, mime: fmt.mime, quality });
      await chrome.downloads.download({ url: out.blobUrl, filename: `${baseName(url)}.${fmt.ext}` });
      setTimeout(() => ctx.call('offscreen', 'revoke', { blobUrl: out.blobUrl }).catch(() => {}), 120000);
      ctx.toast(tab.id, ctx.t('okSaved'), 'ok');
    } catch (err) {
      console.error('[potpourri] save-image', err);
      ctx.toast(tab.id, `${ctx.t('errSaveFailed')} ${ctx.t('errSaveHint')}`, 'error');
    }
  });
}
