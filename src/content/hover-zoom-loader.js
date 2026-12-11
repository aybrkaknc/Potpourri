// Classic script: content scripts cannot be ES modules, so load the module build dynamically.
import(chrome.runtime.getURL('src/tools/hover-zoom/content.js')).then((m) => m.start()).catch(() => {});
