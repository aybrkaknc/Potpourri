<div align="center">

<img src="icons/icon-128.png" alt="" width="104">

# Potpourri

**A toolbox of small browser utilities, all in one extension.**

Save images in any format, zoom on hover, read EXIF data, pick colors and find fonts. Everything runs on your device. There is no server, no account and no telemetry.

[Türkçe](README.tr.md)

![Platform](https://img.shields.io/badge/Platform-Chrome_Edge_Brave-0078D4)
![Version](https://img.shields.io/badge/version-0.1.0-7b3fb3)
![License](https://img.shields.io/badge/license-MIT-blue)

</div>

<br>

## What you can do

| Tool | What you can do |
|---|---|
| **Save image** | Right-click an image and save it as PNG, JPG, WebP or the original file |
| **Hover zoom** | Hover over an image to see its full-size version. Optionally require Shift |
| **EXIF viewer** | Read camera, date and GPS data. Save a copy without metadata |
| **Color picker** | Pick any color on screen, keep a history, extract the page palette, check WCAG contrast |
| **Font finder** | Click any text to see the font the browser renders, size, weight and a copy-ready CSS block |

**And also:**

- A popup with search, categories, pinned and recent tools
- A side panel for tools with longer results
- English and Turkish interface with a language setting, light and dark themes, a custom accent color
- Settings backup and restore

## Getting started

1. **Install** the extension from the [Releases page](../../releases), or build it from source below.
2. Pin Potpourri to the toolbar and open it, or right-click any image.
3. Open the settings to turn tools on or off and tune them.

### Shortcuts

| Action | Default |
|---|---|
| Open the color picker | Alt+Shift+C |
| Inspect a font on the page | Alt+Shift+F |

Change them at `chrome://extensions/shortcuts`.

## Requirements

- Chrome 116 or later, or a Chromium browser such as Edge or Brave

## Build from source

```powershell
npm run build
```

Load `dist/chrome` as an unpacked extension. Run the unit tests with `npm test`.

## Questions

**Why does it ask for permissions later?**
Potpourri installs with a minimal set. Downloads and access to a specific image host are requested the first time a tool needs them.

**Where does my data go?**
Nowhere. See [PRIVACY.md](PRIVACY.md).

## Roadmap

Planned tools are listed in [ROADMAP.md](ROADMAP.md).

## Reporting problems

Open an [issue](../../issues/new/choose) and attach the browser, its version and what you saw.

## Contributing

A new tool is a folder in `src/tools/<id>/`. Run `npm run new-tool <id>` to create one, then fill in its names in both `_locales/en` and `_locales/tr`.

## License

[MIT](LICENSE)
