// Must be the first awaited call after a user gesture; one prompt for everything.
export async function ensureAll({ permissions = [], origins = [] }) {
  const request = {};
  if (permissions.length) request.permissions = permissions;
  if (origins.length) request.origins = origins;
  if (await chrome.permissions.contains(request)) return true;
  try {
    return await chrome.permissions.request(request);
  } catch (err) {
    console.warn('[potpourri] permission request failed', err);
    return false;
  }
}

export function originPattern(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? `${u.origin}/*` : null;
  } catch {
    return null;
  }
}
