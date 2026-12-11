async function start(ctx, tab) {
  await ctx.ready();
  if (!tab?.id) return;
  try {
    await ctx.inject(tab.id, 'src/tools/font-finder/inspector.js');
  } catch (err) {
    console.warn('[potpourri] font-finder cannot run here', err);
  }
}

export function register(ctx) {
  ctx.onCommand((tab) => start(ctx, tab));
  ctx.on('run', async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await start(ctx, tab);
  });
}
