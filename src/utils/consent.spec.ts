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

it.each(['', '%invalid', 'null', '[]', '{"marketing":"true","statistics":1,"id":2,"type":"other"}'])(
  'falls back to the same defaults for invalid cookie data %s',
  (cookie) => {
    expect(decodeConsentRules(cookie)).toEqual(defaults);
    expect(decodeConsentData(cookie)).toEqual({ ...defaults, id: '', type: '', updated: '' });
  },
);
