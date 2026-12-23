import { describe, expect, test } from 'bun:test';
import { messages as webMessages } from '../../web/src/i18n.ts';
import { TID as webTid } from '../../web/src/testids.ts';
import { normalizeServerUrl, parseConfigLink } from '../src/config.ts';
import { messages } from '../src/i18n.ts';
import { TID } from '../src/testids.ts';

describe('runtime server url', () => {
  test('normalizes what a person types', () => {
    expect(normalizeServerUrl('10.0.2.2:8787')).toBe('http://10.0.2.2:8787');
    expect(normalizeServerUrl(' https://sapphire.example.com/ ')).toBe('https://sapphire.example.com');
    expect(normalizeServerUrl('http://localhost:8787/api/')).toBe('http://localhost:8787/api');
  });
  test('rejects empty and malformed values', () => {
    expect(normalizeServerUrl('')).toBeNull();
    expect(normalizeServerUrl('http://')).toBeNull();
  });
  test('reads the server from a deep link', () => {
    expect(parseConfigLink('sapphire://config?server=192.168.1.20:8787')).toBe('http://192.168.1.20:8787');
    expect(parseConfigLink('sapphire://config')).toBeNull();
    expect(parseConfigLink('https://example.com')).toBeNull();
  });
});

describe('web and mobile share one vocabulary', () => {
  test('test ids are identical (testID on mobile, data-testid on web)', () => {
    const sample = (o: typeof TID) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? (v as (n: number) => string)(7) : v]));
    expect(sample(TID)).toEqual(sample(webTid));
  });
  test('messages are identical copies', () => {
    expect(messages).toEqual(webMessages);
  });
});
