import { DENIED, EVENT_BADGE_CLICK, EVENT_BADGE_HIDE, EVENT_BADGE_SHOW, EVENT_CONSENT_CLOSE, EVENT_CONSENT_HIDE, EVENT_CONSENT_READY, EVENT_CONSENT_SHOW, EVENT_CONSENT_UPDATED, GRANTED } from '@/config';
import { dataLayerPush, gtagCommand } from '@/utils/data-layer-push';
import { onBodyReady } from '@/utils/body-ready';
import type { ConsentRules } from '@/utils/consent';
import { getDefaultConsent } from '@/utils/read-consent';

// Separate copies of the bundle share this key, but each window starts independently.
const loaderStarted = Symbol.for('dgp-cookie-consent.gtm');

declare global {
  interface Window {
    [loaderStarted]?: boolean;
    dataLayer: unknown[];
  }
}

function queueConsent(action: 'default' | 'update', { marketing, statistics, preferences }: ConsentRules) {
  const categories = {
    ad_storage: marketing ? GRANTED : DENIED,
    ad_user_data: marketing ? GRANTED : DENIED,
    ad_personalization: marketing ? GRANTED : DENIED,
    analytics_storage: statistics ? GRANTED : DENIED,
    personalization_storage: preferences ? GRANTED : DENIED,
  };

  gtagCommand('consent', action, {
    ...categories,
    functionality_storage: GRANTED,
    security_storage: GRANTED,
  });

  return categories;
}

function syncReadyConsent(): void {
  queueConsent('update', window.CookieConsent);
  dataLayerPush({ event: 'cookie_consent_ready' });
}

function forwardEvent(name: string, suffix: string): void {
  window.addEventListener(name, () => dataLayerPush({ event: `cookie_consent_${suffix}` }));
}

function configurePanel(): void {
  // Theme
  window.CookieConsentTheme = {
    'base-color': '#3c3c3c',
    'border-radius': '0',

    'color-primary': '#000000',

    'button-default__bg-color': '#f3f3f2',
    'button-default__color': '#676767',
    'button-default__border': '0 none',

    'button-default--hover__bg-color': '#f3f3f2',
    'button-default--hover__color': '#676767',
    'button-default--hover__border': '0 none',
    'button-default--hover__box-shadow': 'none',

    'button-primary__bg-color': '#000000',
    'button-primary__color': '#fff',

    'button-primary--hover__bg-color': '#f3f3f2',
    'button-primary--hover__color': '#000',

    badge__color: '#000000',

    'base-link__color': '#000000',
    'base-link__text-decoration': 'underline',
    'base-link--hover__color': '#3c3c3c',
    'base-link--hover__text-decoration': 'underline',

    ...window.CookieConsentTheme,
  };

  // Darkmode theme
  window.CookieConsentThemeDark = window.CookieConsentThemeDark || {};

  // Translation
  window.CookieConsentTranslations = window.CookieConsentTranslations || {};

  // Settings
  window.CookieConsentSettings = {
    ...window.CookieConsentSettings,
    disableCross: true,
  };
}

function loadPanel(): void {
  // The panel assigns the opener last. Its ready event may still be pending or already past.
  if (window.CookieConsent && typeof window.CookieConsentModalOpen === 'function') {
    syncReadyConsent();
    return;
  }

  window.addEventListener(EVENT_CONSENT_READY, syncReadyConsent, { once: true });

  // The host may have started a pinned release without the loader's usual id.
  const panelUrl = 'https://cdn.jsdelivr.net/gh/danielsitek/dgp-cookie-consent@latest/dist/cookies.min.js';
  const loading = Array.from(document.scripts).some(({ src, type, noModule }) => {
    const url = src.split(/[?#]/)[0].replace(/@[^/]+\//, '@latest/');
    if (url !== panelUrl) {
      return false;
    }

    // Module scripts run even with nomodule. Classic fallbacks are skipped.
    const mime = type.trim();
    if (/^module$/i.test(mime)) {
      return true;
    }
    const classic = /^(text|application)\/(x-)?(java|ecma)script$/i;
    return !noModule && (!type || classic.test(mime));
  });
  if (loading) {
    return;
  }

  const script = document.createElement('script');
  script.src = panelUrl;
  if (!document.getElementById('cookie-consent')) {
    script.id = 'cookie-consent';
  }
  script.defer = true;

  // <head> and document exist even when this runs before <body> is parsed.
  (document.head || document.documentElement).appendChild(script);
}

if (!window[loaderStarted]) {
  // Mark before pushing defaults because host dataLayer handlers can run synchronously.
  window[loaderStarted] = true;
  queueConsent('default', getDefaultConsent());
  dataLayerPush({ event: 'cookie_consent_default' });

  window.addEventListener(EVENT_CONSENT_UPDATED, function () {
    const categories = queueConsent('update', window.CookieConsent);
    dataLayerPush({
      event: 'cookie_consent_update',
      type: window.CookieConsent.type,
      ...categories,
    });
  });

  forwardEvent(EVENT_CONSENT_SHOW, 'bar_show');
  forwardEvent(EVENT_CONSENT_HIDE, 'bar_hide');
  forwardEvent(EVENT_CONSENT_CLOSE, 'bar_close');
  forwardEvent(EVENT_BADGE_SHOW, 'badge_show');
  forwardEvent(EVENT_BADGE_HIDE, 'badge_hide');
  forwardEvent(EVENT_BADGE_CLICK, 'badge_click');

  configurePanel();
  loadPanel();

  // Handle click on the button with class "js-consent-open" to open the consent modal.
  onBodyReady(() => {
    document.body.addEventListener('click', function (event) {
      const target = event.target as HTMLElement;

      if (target && target.classList.contains('js-consent-open')) {
        if (window.CookieConsentModalOpen) {
          event.preventDefault();
          window.CookieConsentModalOpen();
        }
      }
    });
  });
}
