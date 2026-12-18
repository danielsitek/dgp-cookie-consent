import { COOKIE_NAME, COOKIE_EXPIRATION, CONSENT_ID_LENGTH } from '@/config';
import { getCookieByName, setCookie } from './cookies';
import { getDateString } from './date-time';
import { randomClientId } from './random-client-id';

export interface ConsentRules {
  necessary: boolean;
  preferences: boolean;
  statistics: boolean;
  marketing: boolean;
}

export interface ConsentOptions extends ConsentRules {
  updated: string;
  id: string;
  type: ConsentType;
}

export type ConsentOptionsKeys = keyof ConsentOptions;

export type ConsentType = 'full' | 'advanced' | 'rejected' | '';

const defaultRules: ConsentRules = {
  necessary: true,
  preferences: false,
  statistics: false,
  marketing: false,
};

const defaultConsent: ConsentOptions = {
  ...defaultRules,
  updated: '',
  id: '',
  type: '',
};

const consentTypes: ConsentType[] = ['full', 'advanced', 'rejected', ''];

function parseConsentData(encodedData: string): Record<string, unknown> {
  let data: unknown;
  try {
    data = JSON.parse(decodeURIComponent(encodedData));
  } catch {
    try {
      data = JSON.parse(decodeURIComponent(atob(encodedData)));
    } catch {
      return {};
    }
  }

  return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

// Only explicit booleans override the defaults. The GTM loader needs no panel metadata.
function normalizeRules({ necessary, preferences, statistics, marketing }: Record<string, unknown>): ConsentRules {
  return {
    necessary: typeof necessary === 'boolean' ? necessary : defaultRules.necessary,
    preferences: typeof preferences === 'boolean' ? preferences : defaultRules.preferences,
    statistics: typeof statistics === 'boolean' ? statistics : defaultRules.statistics,
    marketing: typeof marketing === 'boolean' ? marketing : defaultRules.marketing,
  };
}

export function decodeConsentRules(encodedData: string): ConsentRules {
  return normalizeRules(parseConsentData(encodedData));
}

function encodeConsentData(data: ConsentOptions): string {
  return encodeURIComponent(JSON.stringify(data));
}

export function decodeConsentData(encodedData: string): ConsentOptions {
  const data = parseConsentData(encodedData);
  const { updated, id, type } = data;

  return {
    ...normalizeRules(data),
    updated: typeof updated === 'string' ? updated : defaultConsent.updated,
    id: typeof id === 'string' ? id : defaultConsent.id,
    type: consentTypes.find((value) => value === type) ?? defaultConsent.type,
  };
}

// Fallback for the page lifetime when the cookie cannot be written (blocked cookies, insecure context).
let memoryConsent: ConsentOptions | undefined;

function saveConsent(data: ConsentOptions): void {
  const encodedData = encodeConsentData(data);

  setCookie(COOKIE_NAME, encodedData, COOKIE_EXPIRATION);

  // Verify the write, otherwise keep the consent in memory.
  memoryConsent = getCookieByName(COOKIE_NAME) === encodedData ? undefined : data;
}

function createConsent(data: ConsentOptions): ConsentOptions {
  saveConsent({
    ...data,
    id: randomClientId(CONSENT_ID_LENGTH),
  });

  return getConsent();
}

export function getConsent(): ConsentOptions {
  if (memoryConsent) {
    return { ...memoryConsent };
  }

  const cookieDataString = getCookieByName(COOKIE_NAME);

  if (!cookieDataString) {
    return createConsent(defaultConsent);
  }

  const cookieData = decodeConsentData(cookieDataString);

  // Check if ID exists, otherwise set a new ID.
  if (!cookieData.id || !cookieData.id.length) {
    return createConsent(cookieData);
  }

  return cookieData;
}

// Backup for adding consent ID to existing consents.
export function createConsentId(): ConsentOptions {
  const consentData = getConsent();

  if (!consentData.id || !consentData.id.length) {
    consentData.id = randomClientId(CONSENT_ID_LENGTH);
  }

  saveConsent(consentData);

  return getConsent();
}

export function updateConsent(data: ConsentOptions, cb?: (consent: ConsentOptions) => void): ConsentOptions {
  const { id } = getConsent();

  const consentData = {
    ...defaultConsent,
    ...data,
    updated: getDateString(),
    id,
  };

  saveConsent(consentData);

  const consent = getConsent();

  if (cb && typeof cb === 'function') {
    cb.call(null, consent);
  }

  return consent;
}
