export default {
  id: 'save-image',
  icon: 'download',
  category: 'image',
  nameKey: 'toolSaveImageName',
  descKey: 'toolSaveImageDesc',
  popup: { mode: 'panel' },
  menus: [
    { id: 'png', titleKey: 'menuSavePng', contexts: ['image'] },
    { id: 'jpg', titleKey: 'menuSaveJpg', contexts: ['image'] },
    { id: 'webp', titleKey: 'menuSaveWebp', contexts: ['image'] },
    { id: 'original', titleKey: 'menuSaveOriginal', contexts: ['image'] },
  ],
  settings: [
    { key: 'jpgQuality', type: 'range', min: 50, max: 100, step: 1, default: 92, labelKey: 'setJpgQuality' },
    { key: 'webpQuality', type: 'range', min: 50, max: 100, step: 1, default: 90, labelKey: 'setWebpQuality' },
  ],
};
