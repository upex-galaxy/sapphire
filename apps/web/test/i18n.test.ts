import { describe, expect, test } from 'bun:test';
import { dateTime, money } from '../src/format.ts';
import { detectLang, errorMessage, messages, translate } from '../src/i18n.ts';

describe('i18n', () => {
  test('es and en define exactly the same keys', () => {
    expect(Object.keys(messages.es).sort()).toEqual(Object.keys(messages.en).sort());
  });
  test('no empty translations and placeholders match across languages', () => {
    for (const key of Object.keys(messages.es) as Array<keyof typeof messages.es>) {
      expect(messages.es[key].length).toBeGreaterThan(0);
      expect(messages.es[key].match(/\{\w+\}/g) ?? []).toEqual(messages.en[key].match(/\{\w+\}/g) ?? []);
    }
  });
  test('translate fills variables and errors fall back', () => {
    expect(translate('en', 'home.hello', { name: 'Ana' })).toBe('Hello, Ana');
    expect(errorMessage('es', 'SLOT_TAKEN')).toBe('Este horario acaba de ser tomado');
    expect(errorMessage('en', 'NOPE')).toBe(messages.en['err.INTERNAL']);
  });
  test('language detection prefers the stored choice', () => {
    expect(detectLang('en', 'es-ES')).toBe('en');
    expect(detectLang(null, 'en-GB')).toBe('en');
    expect(detectLang('xx', 'fr')).toBe('es');
  });
});

describe('format', () => {
  test('money is cents based and locale aware', () => {
    expect(money(7999, 'en')).toBe('$79.99');
    expect(money(null, 'en')).toBe('—');
    expect(money(12000, 'es')).toContain('120,00');
  });
  test('date time renders in UTC so every tester sees the same clinic hour', () => {
    expect(dateTime('2027-01-04T09:30:00.000Z', 'en')).toContain('9:30');
  });
});
