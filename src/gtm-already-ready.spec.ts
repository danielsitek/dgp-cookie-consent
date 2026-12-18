import { expect, it, vi } from 'vitest';
import { expectConsentUpdate } from './gtm.spec-helpers';
import { ConsentService } from '@/services/consent-service';

// Isolate the loader's global listeners from the normal startup path in gtm.spec.ts.
it('syncs an initialized panel from memory when cookie writes are blocked', async () => {
  vi.useFakeTimers();
  vi.spyOn(document, 'cookie', 'set').mockImplementation(() => undefined);
  try {
    window.CookieConsent = new ConsentService();
    window.CookieConsentModalOpen = vi.fn();
    window.CookieConsent.marketing = true;
    vi.runAllTimers();
    expect(document.cookie).toBe('');

    await import('@/gtm');

    expect(window.dataLayer).toHaveLength(4);
    const [defaults, defaultEvent, sync, ready] = window.dataLayer;
    expect(Array.from(defaults as IArguments)).toEqual(['consent', 'default', expect.objectContaining({ ad_storage: 'denied' })]);
    expect(defaultEvent).toEqual({ event: 'cookie_consent_default' });
    expectConsentUpdate(sync, {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'denied',
      personalization_storage: 'denied',
    });
    expect(ready).toEqual({ event: 'cookie_consent_ready' });

    const theme = window.CookieConsentTheme;
    vi.resetModules();
    await import('@/gtm');
    expect(window.CookieConsentTheme).toBe(theme);
    expect(window.dataLayer).toHaveLength(4);

    // A delayed ready notification from the panel must not repeat the sync.
    window.dispatchEvent(new Event('consent-ready'));
    expect(window.dataLayer).toHaveLength(4);
    expect(document.getElementById('cookie-consent')).toBeNull();
  } finally {
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});
