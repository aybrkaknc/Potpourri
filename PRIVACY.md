# Privacy Policy

[Türkçe](PRIVACY.tr.md)

Potpourri has no server of its own and collects no analytics or telemetry. The developer receives none of your data.

## Data stored on your device

Your settings (enabled tools, pinned tools, language, accent color, per-tool options and sites where hover zoom is off) are kept in the browser's extension storage and may sync through your browser account if you use browser sync. The color picker history is kept locally and never synced. Settings export and import work with a file you choose.

## Data sent anywhere

None. Images are read and converted inside your browser. EXIF data is parsed locally. The "Search on Google Fonts" button only opens a link you click.

## Permissions

- `activeTab`, `scripting`: run the font finder and read the page palette on the current tab, only after you act.
- `contextMenus`: adds the right-click image options.
- `storage`: keeps your settings.
- `sidePanel`: shows tools with longer results.
- `offscreen`: converts images to PNG, JPG or WebP in a hidden page.
- Access to all sites (content script): lets hover zoom show full-size images on pages you visit. It reads image addresses only on the page you are viewing and is off when you turn the tool off or disable a site.
- Optional `downloads`: asked the first time you save an image.
- Optional access to an image's host: asked the first time you save or inspect an image from that site.
