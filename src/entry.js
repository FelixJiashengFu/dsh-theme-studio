import { createStudio } from './state.js';
import { createAppearanceRuntime } from './appearance.js';
import { codeViewerCss } from './code-viewer.js';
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
  const viewer = document.createElement('style');
  viewer.dataset.themeStudio = 'code-viewer';
  document.head.append(panel);

  const setSheet = (sheet, css) => {
    // Writing the same text again would wake the observer below for nothing.
    if (sheet.textContent !== css) sheet.textContent = css;
    if (!css) sheet.remove();
    else if (!sheet.isConnected) document.head.append(sheet);
  };
  // The previewer adds its styles to the head when a file opens or the color scheme changes.
  const matchViewer = () => setSheet(viewer, codeViewerCss(document.styleSheets));
  const observer = new MutationObserver(matchViewer);
  return {
    setAppearance(css, themesCode) {
      setSheet(appearance, css);
      observer.disconnect();
      if (themesCode) {
        observer.observe(document.head, { childList: true, subtree: true });
        matchViewer();
      } else {
        setSheet(viewer, '');
      }
    },
    dispose() {
      observer.disconnect();
      for (const sheet of [panel, appearance, viewer]) sheet.remove();
    },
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
