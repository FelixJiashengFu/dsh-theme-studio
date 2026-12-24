// DSH 0.4 previews files with CodeMirror and paints them in a fixed GitHub palette, even
// on a themed canvas. CodeMirror generates its class names at run time, so each rule is
// recognized by the color it sets and pointed at the matching DSH token. Colors that are
// not in this table stay as they are, which keeps an unknown future palette intact.
const githubPalettes = {
  '--shiki-token-keyword': ['207, 34, 46', '255, 123, 114'],
  '--shiki-token-function': ['130, 80, 223', '210, 168, 255'],
  '--shiki-token-constant': ['5, 80, 174', '121, 192, 255'],
  '--shiki-token-string': ['10, 48, 105', '165, 214, 255'],
  '--shiki-token-parameter': ['149, 56, 0', '255, 166, 87'],
  '--shiki-token-string-expression': ['17, 99, 41', '126, 231, 135'],
  '--shiki-token-comment': ['110, 119, 129', '139, 148, 158'],
  '--dsw-alias-state-error-primary': ['130, 7, 30', '255, 161, 152'],
  '--dsw-alias-label-primary': ['31, 35, 40', '230, 237, 243'],
};
const tokenByColor = new Map(Object.entries(githubPalettes)
  .flatMap(([token, colors]) => colors.map(color => [`rgb(${color})`, token])));
// style-mod, the library behind CodeMirror themes, starts every generated class with U+037C.
const generatedClass = /^\.\u037C[0-9a-z]+$/;

export function codeViewerCss(styleSheets) {
  const rules = [];
  for (const sheet of styleSheets) {
    if (!sheet.ownerNode?.textContent?.includes('\u037C')) continue;
    for (const { selectorText, style } of sheet.cssRules) {
      const token = generatedClass.test(selectorText ?? '') && tokenByColor.get(style.color);
      if (token) rules.push(`.cm-editor ${selectorText} { color: var(${token}); }`);
    }
  }
  return rules.join('\n');
}
