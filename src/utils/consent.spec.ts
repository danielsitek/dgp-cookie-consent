import { expect, it } from 'vitest';
import { decodeConsentData, decodeConsentRules } from './consent';

const defaults = { necessary: true, preferences: false, statistics: false, marketing: false };
const metadata = { id: 'visitor', type: 'advanced', updated: '2026-12-18' };
const rules = { ...defaults, statistics: true, marketing: true };
const encoded = encodeURIComponent(JSON.stringify({ ...rules, ...metadata }));

it.each([encoded, btoa(encoded)])('decodes the same categories for GTM and the panel', (cookie) => {
  expect(decodeConsentRules(cookie)).toEqual(rules);
  expect(decodeConsentData(cookie)).toEqual({ ...rules, ...metadata });
});

it('preserves explicit false for necessary and rejects truthy non-booleans', () => {
  const cookie = JSON.stringify({ necessary: false, preferences: 1, marketing: 'true', statistics: true });
  const expected = { ...defaults, necessary: false, statistics: true };
  expect(decodeConsentRules(cookie)).toEqual(expected);
  expect(decodeConsentData(cookie)).toMatchObject(expected);
});

it.each(['', '%invalid', 'null', '[]', '{"marketing":"true","statistics":1,"id":2,"type":"other"}'])(
  'falls back to the same defaults for invalid cookie data %s',
  (cookie) => {
    expect(decodeConsentRules(cookie)).toEqual(defaults);
    expect(decodeConsentData(cookie)).toEqual({ ...defaults, id: '', type: '', updated: '' });
  },
);
