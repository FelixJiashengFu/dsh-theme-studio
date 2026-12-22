import { createStudio } from './state.js';
import { createAppearanceRuntime } from './appearance.js';
import { PanelIcon } from './controls.js';
import { PANEL_ID, STUDIO_NS, studioDictionaries } from './messages.js';
import { ThemeStudioPage } from './page.js';

function browserStorage() {
  try { return window.localStorage; } catch { return undefined; }
}

function mountStudioStyles() {
  const panel = document.createElement('style');
  panel.dataset.themeStudio = 'panel';
  panel.textContent = STUDIO_CSS;
  const appearance = document.createElement('style');
  appearance.dataset.themeStudio = 'appearance';
  document.head.append(panel);
  return {
    setAppearance(css) {
      if (css) {
        appearance.textContent = css;
        if (!appearance.isConnected) document.head.append(appearance);
      } else {
        appearance.remove();
        appearance.textContent = '';
      }
    },
    dispose() { panel.remove(); appearance.remove(); },
  };
}

function onPageHide(cancelTrial) {
  window.addEventListener('pagehide', cancelTrial);
  return () => window.removeEventListener('pagehide', cancelTrial);
}

export function registerStudio(ctx, { storage, mountStyles, subscribeToPageHide }) {
  ctx.effect(() => ctx.locale.register(STUDIO_NS, studioDictionaries), 'theme-studio: dictionaries');
  const translate = ctx.locale.bind(STUDIO_NS);
  let studio;

  ctx.effect(() => {
    const styles = mountStyles();
    const runtime = createAppearanceRuntime(ctx.theme, styles.setAppearance);
    studio = createStudio({ storage, runtime });
    const stopListening = subscribeToPageHide(studio.cancelTrial);
    return () => {
      try { studio.dispose(); } finally { stopListening(); styles.dispose(); }
    };
  }, 'theme-studio: appearance');

  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main', key: PANEL_ID, locale: STUDIO_NS,
    inject: () => ({ studio }),
  }, ThemeStudioPage));
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: PANEL_ID, order: 10, locale: STUDIO_NS,
    label: () => translate('panel'),
  }, PanelIcon));
}

export const studioPlugin = {
  inject: ['slots', 'locale', 'theme'],
  apply(ctx) { registerStudio(ctx, { storage: browserStorage(), mountStyles: mountStudioStyles, subscribeToPageHide: onPageHide }); },
};
