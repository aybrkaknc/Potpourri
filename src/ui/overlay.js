let cssText = null;

async function loadCss() {
  if (cssText == null) {
    const res = await fetch(chrome.runtime.getURL('src/ui/tokens.css'));
    cssText = await res.text();
  }
  return cssText;
}

const HOST_STYLE = 'all:initial;position:fixed;inset:0 auto auto 0;width:0;height:0;z-index:2147483647;';

function build(mode, css, extraCss) {
  const host = document.createElement('div');
  host.style.cssText = HOST_STYLE;
  const wrap = document.createElement('div');
  wrap.className = 'pp-root';
  const style = document.createElement('style');
  style.textContent = css + extraCss;
  let parent;
  if (mode === 'plain') {
    parent = host;
    // Plain DOM: the page can reach these nodes, so styles are global and pp- prefixed.
    document.documentElement.append(host);
    host.append(style, wrap);
  } else {
    parent = host.attachShadow({ mode });
    parent.append(style, wrap);
    document.documentElement.append(host);
  }
  return { host, root: wrap, mode, parent };
}

// Tries closed shadow DOM, then open shadow DOM, then plain DOM with a prefixed reset.
export async function mount({ id = 'potpourri', extraCss = '' } = {}) {
  document.getElementById(`__pp_${id}`)?.remove();
  const css = await loadCss();
  let lastError;
  for (const mode of ['closed', 'open', 'plain']) {
    try {
      const view = build(mode, css, extraCss);
      view.host.id = `__pp_${id}`;
      if (!view.host.isConnected || !view.root.isConnected) throw new Error('not connected');
      return {
        host: view.host,
        root: view.root,
        mode,
        destroy: () => view.host.remove(),
        contains: (node) => node === view.host || view.host.contains(node),
      };
    } catch (err) {
      lastError = err;
      document.getElementById(`__pp_${id}`)?.remove();
    }
  }
  throw lastError;
}
