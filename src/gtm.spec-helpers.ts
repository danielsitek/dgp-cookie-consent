import { expect } from 'vitest';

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
