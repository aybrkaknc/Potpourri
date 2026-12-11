import saveImage from './tools/save-image/meta.js';
import hoverZoom from './tools/hover-zoom/meta.js';
import exifViewer from './tools/exif-viewer/meta.js';
import colorPicker from './tools/color-picker/meta.js';
import fontFinder from './tools/font-finder/meta.js';

export const tools = [saveImage, hoverZoom, exifViewer, colorPicker, fontFinder];

export const categories = [
  { id: 'image', nameKey: 'catImage' },
  { id: 'color', nameKey: 'catColor' },
  { id: 'web', nameKey: 'catWeb' },
  { id: 'text', nameKey: 'catText' },
];

export const byId = (id) => tools.find((tool) => tool.id === id);
