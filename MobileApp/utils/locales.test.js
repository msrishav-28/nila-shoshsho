import en from '../locales/en.json';
import hi from '../locales/hi.json';
import bn from '../locales/bn.json';
import kn from '../locales/kn.json';
import ml from '../locales/ml.json';
import mr from '../locales/mr.json';
import ta from '../locales/ta.json';
import te from '../locales/te.json';
import {supportedLanguages} from './lang';

const resources = {en, hi, bn, kn, ml, mr, ta, te};
const nativeScript = {
  hi: /[\u0900-\u097f]/,
  mr: /[\u0900-\u097f]/,
  bn: /[\u0980-\u09ff]/,
  ta: /[\u0b80-\u0bff]/,
  te: /[\u0c00-\u0c7f]/,
  kn: /[\u0c80-\u0cff]/,
  ml: /[\u0d00-\u0d7f]/,
};

function textKeys(value, parent = '') {
  return Object.entries(value).flatMap(([name, item]) => {
    const key = parent ? `${parent}.${name}` : name;
    return typeof item === 'string' ? [key] : textKeys(item, key);
  });
}

test.each(supportedLanguages)('%s has all shared interface copy', code => {
  const translated = new Set(textKeys(resources[code]));
  expect(textKeys(en).filter(key => !translated.has(key))).toEqual([]);
  if (code !== 'en') {
    expect(resources[code].refined.askNila.mixedHint).toMatch(
      nativeScript[code],
    );
    expect(resources[code].refined.askNila.followUp.weather).toMatch(
      nativeScript[code],
    );
    expect(resources[code].refined.homeTools.CropPlanning.title).toMatch(
      nativeScript[code],
    );
    expect(resources[code].refined.copy.editPlot).toMatch(nativeScript[code]);
  }
});
