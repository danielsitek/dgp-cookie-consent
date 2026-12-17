import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// gtm.ts runs on import and registers document listeners that cannot be removed,
// so the loader is imported once for the whole file.
describe('GTM loader before <body> exists', () => {
  let body: HTMLElement;
  let loader: Promise<unknown>;
  const hostEntry = { event: 'host' };

  beforeAll(() => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    window.dataLayer = [hostEntry];
    body = document.body;
    body.remove();
    expect(document.body).toBeNull();

    loader = import('@/gtm');
  });

  afterAll(() => {
    vi.restoreAllMocks();
    if (!document.body) {
      document.documentElement.append(body);
    }
    document.getElementById('cookie-consent')?.remove();
    delete (window as Partial<Window>).CookieConsent;
    delete (window as Partial<Window>).CookieConsentModalOpen;
  });

  it('loads the panel script into <head> without throwing', async () => {
    await expect(loader).resolves.toBeDefined();

    const script = document.getElementById('cookie-consent');
    expect(script?.tagName).toBe('SCRIPT');
    expect(script?.parentNode).toBe(document.head);
  });

  it('queues the default consent command before the default event, after host entries', async () => {
    await loader;

    expect(window.dataLayer).toHaveLength(3);
    const [host, command, event] = window.dataLayer;
    expect(host).toBe(hostEntry);
    expect(Object.prototype.toString.call(command)).toBe('[object Arguments]');
    expect(Array.from(command as IArguments).slice(0, 2)).toEqual(['consent', 'default']);
    expect(event).toEqual({ event: 'cookie_consent_default' });
  });

  it('syncs the service once before ready and reserves the update event for a later choice', async () => {
    await loader;
    const start = window.dataLayer.length;
    const consent = { marketing: false, statistics: true, preferences: false, type: 'advanced' };
    window.CookieConsent = consent as Window['CookieConsent'];
    window.CookieConsentModalOpen = vi.fn();

    window.dispatchEvent(new Event('consent-ready'));
    window.dispatchEvent(new Event('consent-ready'));

    const initial = window.dataLayer.slice(start);
    expect(initial).toHaveLength(2);
    expect(Array.from(initial[0] as IArguments)).toEqual(['consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
      personalization_storage: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    }]);
    expect(initial[1]).toEqual({ event: 'cookie_consent_ready' });

    consent.marketing = true;
    consent.statistics = false;
    consent.preferences = true;
    window.dispatchEvent(new Event('consent-updated'));

    const changed = window.dataLayer.slice(start + 2);
    const categories = {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'denied',
      personalization_storage: 'granted',
    };
    expect(changed).toHaveLength(2);
    expect(Array.from(changed[0] as IArguments)).toEqual(['consent', 'update', {
      ...categories,
      functionality_storage: 'granted',
      security_storage: 'granted',
    }]);
    expect(changed[1]).toEqual({ event: 'cookie_consent_update', type: 'advanced', ...categories });
  });

  it('opens the panel from a .js-consent-open click inside a later <body>', async () => {
    await loader;
    document.documentElement.append(body);
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const open = vi.fn();
    window.CookieConsentModalOpen = open;

    const button = document.createElement('button');
    button.className = 'js-consent-open';
    body.append(button);
    button.click();
    button.remove();

    expect(open).toHaveBeenCalledTimes(1);
  });
});
