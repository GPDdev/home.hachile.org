export const languages = [
  ['', 'zh-CN', '简体中文'], ['fz', 'zh-Hant', '繁體中文'], ['en', 'en', 'English'],
  ['ja', 'ja', '日本語'], ['ko', 'ko', '한국어'], ['de', 'de', 'Deutsch'],
  ['fr', 'fr', 'Français'], ['it', 'it', 'Italiano']
];

export const route = (code, mobile) => (mobile ? '/m/' : '/') + (code ? code + '/' : '');

export function alternates(host, mobile) {
  return languages.map(([code, lang]) =>
    '<link rel="alternate" hreflang="' + lang + '" href="https://' + host + route(code, mobile) + '">'
  ).join('\n  ');
}

export function languageMenu(code, mobile, label) {
  const options = languages.map(([key, lang, name]) =>
    '<option lang="' + lang + '" value="' + route(key, mobile) + '"' + (key === code ? ' selected' : '') + '>' + name + '</option>'
  ).join('');
  return '<label class="locale" title="' + label + '"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M2.5 12h19"/></svg>' +
    '<span>' + languages.find(lang => lang[0] === code)[2] + '</span>' +
    '<svg aria-hidden="true" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4"/></svg>' +
    '<select aria-label="' + label + '">' + options + '</select></label>';
}
