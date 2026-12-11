import { ensureAll, originPattern } from '../../core/perms.js';

export function register(ctx) {
  ctx.onMenu((menuId, info, tab) => {
    // Panel first, synchronously, while the user gesture is alive. The side panel
    // re-renders when the permission arrives (permissions.onAdded).
    ctx.openPanel('exif-viewer', { url: info.srcUrl }, { tabId: tab.id });
    const origin = originPattern(info.srcUrl);
    if (origin) ensureAll({ origins: [origin] });
  });
}
