import * as saveImage from './tools/save-image/background.js';
import * as exifViewer from './tools/exif-viewer/background.js';
import * as colorPicker from './tools/color-picker/background.js';
import * as fontFinder from './tools/font-finder/background.js';

// Service workers cannot import() dynamically, so backends are listed statically.
export const backends = {
  'save-image': saveImage,
  'exif-viewer': exifViewer,
  'color-picker': colorPicker,
  'font-finder': fontFinder,
};
