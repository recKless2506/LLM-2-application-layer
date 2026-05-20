export const LANGUAGES = [
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'Английский' },
  { code: 'de', label: 'Немецкий' },
  { code: 'fr', label: 'Французский' },
  { code: 'es', label: 'Испанский' },
  { code: 'zh', label: 'Китайский' },
  { code: 'ja', label: 'Японский' },
  { code: 'ko', label: 'Корейский' },
  { code: 'it', label: 'Итальянский' },
  { code: 'pt', label: 'Португальский' },
];

export function languageLabel(code) {
  return LANGUAGES.find((l) => l.code === code)?.label ?? code;
}
