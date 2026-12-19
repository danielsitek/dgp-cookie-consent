import { getDateUTCString } from './date-time';

// Keep the last exact match, including any '=' padding in the value.
export function getCookieByName(name: string): string | undefined {
  const prefix = `${name}=`;
  let value: string | undefined;
  for (const pair of document.cookie.split(';')) {
    const row = pair.trim();
    if (row.startsWith(prefix)) {
      value = row.slice(prefix.length);
    }
  }
  return value;
}

export function setCookie(name: string, data: string, days?: number): string {
  const cookieData = [`${name}=${data}`, 'path=/', 'SameSite=Lax'];

  // Browsers reject Secure cookies on plain http.
  if (window.location.protocol === 'https:') {
    cookieData.push('Secure');
  }

  if (days) {
    const utcString = getDateUTCString(days);
    cookieData.push(`expires=${utcString}`);
  }

  const cookiesString = cookieData.join('; ');

  document.cookie = cookiesString;

  return cookiesString;
}
