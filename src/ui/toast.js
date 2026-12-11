import { mount } from './overlay.js';

let current;

export async function showToast(message, { kind = 'info', ms = 4000 } = {}) {
  current?.destroy();
  const view = await mount({ id: 'toast' });
  current = view;
  const el = document.createElement('div');
  el.className = `pp-toast ${kind === 'error' ? 'pp-error' : kind === 'ok' ? 'pp-ok' : ''}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.textContent = message;
  view.root.append(el);
  setTimeout(() => {
    if (current === view) {
      view.destroy();
      current = null;
    }
  }, ms);
}

// Entry point when injected from the service worker.
export function run({ message, kind }) {
  return showToast(message, { kind });
}
