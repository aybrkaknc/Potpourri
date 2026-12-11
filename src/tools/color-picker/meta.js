export default {
  id: 'color-picker',
  icon: 'pipette',
  category: 'color',
  nameKey: 'toolColorName',
  descKey: 'toolColorDesc',
  popup: { mode: 'panel' },
  command: 'color-picker',
  settings: [
    {
      key: 'historySize', type: 'select', default: 15, labelKey: 'setHistorySize',
      options: [{ value: 10, label: '10' }, { value: 15, label: '15' }, { value: 20, label: '20' }],
    },
  ],
};
