import { DENIED, EVENT_BADGE_CLICK, EVENT_BADGE_HIDE, EVENT_BADGE_SHOW, EVENT_CONSENT_CLOSE, EVENT_CONSENT_HIDE, EVENT_CONSENT_READY, EVENT_CONSENT_SHOW, EVENT_CONSENT_UPDATED, GRANTED } from '@/config';
import { dataLayerPush, gtagCommand } from '@/utils/data-layer-push';
import { onBodyReady } from '@/utils/body-ready';
import type { ConsentRules } from '@/utils/consent';
import { getDefaultConsent } from '@/utils/read-consent';

declare global {
  interface Window {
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

queueConsent('default', getDefaultConsent());
dataLayerPush({ event: 'cookie_consent_default' });

function syncReadyConsent(): void {
  queueConsent('update', window.CookieConsent);
  dataLayerPush({ event: 'cookie_consent_ready' });
}

window.addEventListener(EVENT_CONSENT_UPDATED, function () {
  const categories = queueConsent('update', window.CookieConsent);
  dataLayerPush({
    event: 'cookie_consent_update',
    type: window.CookieConsent.type,
    ...categories,
  });
});

// Send event to dataLayer on consent window open
window.addEventListener(EVENT_CONSENT_SHOW, function () {
  dataLayerPush({
    event: 'cookie_consent_bar_show',
  });
});

// Send event to dataLayer on consent window close.
window.addEventListener(EVENT_CONSENT_HIDE, function () {
  dataLayerPush({
    event: 'cookie_consent_bar_hide',
  });
});

// Send event to dataLayer on consent window close by cross/ESC.
window.addEventListener(EVENT_CONSENT_CLOSE, function () {
  dataLayerPush({
    event: 'cookie_consent_bar_close',
  });
});

// Send event to dataLayer on consent badge show.
window.addEventListener(EVENT_BADGE_SHOW, function () {
  dataLayerPush({
    event: 'cookie_consent_badge_show',
  });
});

// Send event to dataLayer on consent badge hide.
window.addEventListener(EVENT_BADGE_HIDE, function () {
  dataLayerPush({
    event: 'cookie_consent_badge_hide',
  });
});

// Send event to dataLayer on consent badge click.
window.addEventListener(EVENT_BADGE_CLICK, function () {
  dataLayerPush({
    event: 'cookie_consent_badge_click',
  });
});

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

// COOKIE CONSENT PANEL INITIALIZATION
// ===
// The panel assigns the opener last. Its ready event may still be pending or already past.
if (window.CookieConsent && typeof window.CookieConsentModalOpen === 'function') {
  syncReadyConsent();
} else {
  window.addEventListener(EVENT_CONSENT_READY, syncReadyConsent, { once: true });

  const scriptEl = document.createElement('script');
  scriptEl.src = 'https://cdn.jsdelivr.net/gh/danielsitek/dgp-cookie-consent@latest/dist/cookies.min.js';
  scriptEl.type = 'text/javascript';
  scriptEl.id = 'cookie-consent';
  scriptEl.defer = true;

  // <head> and document exist even when this runs before <body> is parsed.
  (document.head || document.documentElement).appendChild(scriptEl);
}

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
