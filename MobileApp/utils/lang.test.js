import {adviceLang, adviceLangName, supportedLanguages} from './lang';

test('maps short codes, English names, and Hindi script to hi', () => {
  expect(adviceLang('hi')).toBe('hi');
  expect(adviceLang('Hindi')).toBe('hi');
  expect(adviceLang('हिन्दी')).toBe('hi');
  expect(adviceLang('en-IN')).toBe('en');
  expect(adviceLang(null, 'English')).toBe('en');
});

test('supports exactly eight interface locales and matches regional settings', () => {
  expect([...supportedLanguages].sort()).toEqual([
    'bn',
    'en',
    'hi',
    'kn',
    'ml',
    'mr',
    'ta',
    'te',
  ]);
  for (const code of supportedLanguages) {
    expect(adviceLang(`${code}-IN`)).toBe(code);
    expect(adviceLang(adviceLangName(code))).toBe(code);
  }
  expect(adviceLang('constructor', 'Tamil')).toBe('ta');
});
