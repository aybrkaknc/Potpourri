export default {
  id: 'hover-zoom',
  icon: 'zoom',
  category: 'image',
  nameKey: 'toolHoverZoomName',
  descKey: 'toolHoverZoomDesc',
  popup: { mode: 'toggle' },
  settings: [
    { key: 'shiftOnly', type: 'checkbox', default: false, labelKey: 'setZoomShift' },
    { key: 'size', type: 'range', min: 30, max: 100, step: 5, default: 80, labelKey: 'setZoomSize' },
    { key: 'delay', type: 'range', min: 0, max: 800, step: 50, default: 150, labelKey: 'setZoomDelay' },
  ],
};
