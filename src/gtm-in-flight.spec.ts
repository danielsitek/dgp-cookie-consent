import { expect, it, vi } from 'vitest';
import { runLoaderAgain } from './gtm.spec-helpers';

it('waits for a pinned CDN panel even when it has no id', async () => {
  const panel = document.createElement('script');
  panel.src = 'https://cdn.jsdelivr.net/gh/danielsitek/dgp-cookie-consent@1.10.0/dist/cookies.min.js?v=1';
  panel.type = ' application/ecmascript ';
  document.head.append(panel);

  await import('@/gtm');
  expect(Array.from(document.scripts)).toEqual([panel]);
  expect(window.dataLayer).toHaveLength(2);

  window.CookieConsent = { marketing: true } as Window['CookieConsent'];
  window.CookieConsentModalOpen = vi.fn();
  window.dispatchEvent(new Event('consent-ready'));
  await runLoaderAgain();

  expect(window.dataLayer).toHaveLength(4);
  expect(window.dataLayer[3]).toEqual({ event: 'cookie_consent_ready' });
  expect(Array.from(document.scripts)).toEqual([panel]);
});
