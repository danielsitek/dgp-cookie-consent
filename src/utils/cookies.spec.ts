import { expect, it, vi } from 'vitest';
import { getCookieByName } from './cookies';

it('reads the last exact cookie name and preserves Base64 padding', () => {
  const cookie = vi.spyOn(document, 'cookie', 'get').mockReturnValue(
    'CookieConsent=old; CookieConsent=YQ==; OtherCookieConsent=wrong; CookieConsentExtra=wrong; empty=',
  );
  try {
    expect(getCookieByName('CookieConsent')).toBe('YQ==');
    expect(getCookieByName('empty')).toBe('');
    expect(getCookieByName('missing')).toBeUndefined();
  } finally {
    cookie.mockRestore();
  }
});
