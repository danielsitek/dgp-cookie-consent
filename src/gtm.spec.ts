import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { expectConsentUpdate } from './gtm.spec-helpers';

// Re-evaluate the loader in the same window, as separate GTM tags would.
describe('GTM loader before <body> exists', () => {
  let body: HTMLElement;
  let startupEntries: unknown[];
  const hostEntry = { event: 'host' };

  beforeAll(async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    window.dataLayer = [hostEntry];
    body = document.body;
    body.remove();
    expect(document.body).toBeNull();

    await import('@/gtm');
    vi.resetModules();
    await import('@/gtm');
    startupEntries = window.dataLayer.slice();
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

  it('loads a single panel script into <head> across repeated executions', () => {
    expect(document.scripts).toHaveLength(1);
    const script = document.getElementById('cookie-consent');
    expect(script?.tagName).toBe('SCRIPT');
    expect(script?.parentNode).toBe(document.head);
  });

  it('queues the default consent command before the default event, after host entries', () => {
    expect(startupEntries).toHaveLength(3);
    const [host, command, event] = startupEntries;
    expect(host).toBe(hostEntry);
    expect(Object.prototype.toString.call(command)).toBe('[object Arguments]');
    expect(Array.from(command as IArguments).slice(0, 2)).toEqual(['consent', 'default']);
    expect(event).toEqual({ event: 'cookie_consent_default' });
  });

  it('syncs the service once before ready and reserves the update event for a later choice', () => {
    const start = window.dataLayer.length;
    const consent = { marketing: false, statistics: true, preferences: false, type: 'advanced' };
    window.CookieConsent = consent as Window['CookieConsent'];
    window.CookieConsentModalOpen = vi.fn();

    window.dispatchEvent(new Event('consent-ready'));
    window.dispatchEvent(new Event('consent-ready'));

    const initial = window.dataLayer.slice(start);
    expect(initial).toHaveLength(2);
    expectConsentUpdate(initial[0], {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
      personalization_storage: 'denied',
    });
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
    expectConsentUpdate(changed[0], categories);
    expect(changed[1]).toEqual({ event: 'cookie_consent_update', type: 'advanced', ...categories });
  });

  it.each([
    ['consent-show', 'bar_show'],
    ['consent-hide', 'bar_hide'],
    ['consent-close', 'bar_close'],
    ['consent-badge-show', 'badge_show'],
    ['consent-badge-hide', 'badge_hide'],
    ['consent-badge-click', 'badge_click'],
  ])('forwards %s exactly once', (name, suffix) => {
    const start = window.dataLayer.length;
    window.dispatchEvent(new Event(name));
    expect(window.dataLayer.slice(start)).toEqual([{ event: `cookie_consent_${suffix}` }]);
  });

  it('opens the panel from a .js-consent-open click inside a later <body>', () => {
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
