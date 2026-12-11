export default {
  id: 'exif-viewer',
  icon: 'camera',
  category: 'image',
  nameKey: 'toolExifName',
  descKey: 'toolExifDesc',
  popup: { mode: 'panel' },
  menus: [{ id: 'view', titleKey: 'menuExifView', contexts: ['image'] }],
};
