export function register(ctx) {
  // Shortcut: open the panel, where the Pick button supplies the user activation EyeDropper needs.
  ctx.onCommand((tab) => ctx.openPanel('color-picker', {}, { tabId: tab?.id }));
}
