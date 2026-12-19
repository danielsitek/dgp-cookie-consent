import { expect, vi } from 'vitest';

// Re-evaluate the loader in the same window, as separate GTM tags would.
export async function runLoaderAgain(): Promise<void> {
  vi.resetModules();
  await import('@/gtm');
}

export function expectConsentUpdate(entry: unknown, categories: Record<string, string>): void {
  expect(Object.prototype.toString.call(entry)).toBe('[object Arguments]');
  expect(Array.from(entry as IArguments)).toEqual([
    'consent',
    'update',
    {
      ...categories,
      functionality_storage: 'granted',
      security_storage: 'granted',
    },
  ]);
}
