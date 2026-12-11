import { t } from '../../core/i18n.js';
import { getSettings } from '../../core/storage.js';
import { renderToolSettings } from '../../ui/settings-form.js';
import meta from './meta.js';

export async function render(el) {
  el.innerHTML = '';
  const hint = document.createElement('p');
  hint.className = 'pp-muted';
  hint.textContent = t('saveHint');
  const title = document.createElement('div');
  title.className = 'pp-section';
  title.textContent = t('saveQuality');
  el.append(hint, title);
  renderToolSettings(el, meta, await getSettings());
}
