import { expect, it } from 'vitest';

it('leaves a host script with the same id intact and loads the panel without duplicating the id', async () => {
  const host = document.createElement('script');
  host.id = 'cookie-consent';
  host.src = 'https://example.org/cookies.min.js';
  const inert = document.createElement('script');
  inert.type = 'text/plain';
  inert.src = 'https://cdn.jsdelivr.net/gh/danielsitek/dgp-cookie-consent@latest/dist/cookies.min.js';
  document.head.append(host, inert);

  await import('@/gtm');

  expect(document.scripts).toHaveLength(3);
  expect(document.querySelectorAll('#cookie-consent')).toHaveLength(1);
  expect(document.getElementById('cookie-consent')).toBe(host);
  expect(host.src).toBe('https://example.org/cookies.min.js');
  expect(document.scripts[2].src).toBe(inert.src);
});
