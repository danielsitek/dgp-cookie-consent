type GtagConsentCommand = (command: 'consent', action: 'default' | 'update', params: Record<string, string>) => void;

/**
 * Queues a Google tag command in the documented gtag shape, `dataLayer.push(arguments)`.
 * Leaves the host's `window.gtag` untouched.
 * See <https://developers.google.com/tag-platform/security/guides/consent>.
 */
export const gtagCommand: GtagConsentCommand = function () {
  // Keep the Arguments object required by Google tag commands.
  // eslint-disable-next-line prefer-rest-params
  dataLayerPush(arguments);
};

/** Queue a custom event or a Google tag command on the host's dataLayer. */
export function dataLayerPush(entry: Record<string, unknown> | IArguments): void {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(entry);
}
