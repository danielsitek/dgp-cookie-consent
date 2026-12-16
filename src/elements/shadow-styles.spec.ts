import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/elements/consent-dialog/consent-dialog';
import '@/elements/consent-badge/consent-badge';
import { consentDialogInstance } from '@/components/consent-dialog/consent-dialog-instances';
import { BADGE_ELEMENT_NAME, DIALOG_ELEMENT_NAME, INLINE_STYLES_BADGE, INLINE_STYLES_MAIN } from '@/config';
import { setupDialogSuite } from './consent-dialog/dialog.spec-helpers';

describe('shadow styles', () => {
  setupDialogSuite();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Once connected, fadeIn writes display through the CSSOM.
  const initialStyle = consentDialogInstance.getAttribute('style');

  it('creates the dialog without a style attribute', () => {
    expect(initialStyle).toBeNull();
  });

  it.each([
    [DIALOG_ELEMENT_NAME, INLINE_STYLES_MAIN],
    [BADGE_ELEMENT_NAME, INLINE_STYLES_BADGE],
  ])('adopts the %s styles and theme once across reconnections', (tag, css) => {
    vi.stubGlobal('CookieConsentTheme', { 'base-color': 'red' });
    const replace = vi.spyOn(CSSStyleSheet.prototype, 'replaceSync');
    const host = document.createElement(tag);
    document.body.append(host);
    const root = host.shadowRoot;
    expect(root?.querySelector('style')).toBeNull();
    expect(root?.adoptedStyleSheets).toHaveLength(1);
    expect(replace).toHaveBeenCalledWith(css + '.t{--base-color:red;}');
    expect(root?.querySelector<HTMLElement>('.t')?.style.display).toBe('block');

    host.remove();
    document.body.append(host);
    expect(root?.adoptedStyleSheets).toHaveLength(1);
  });

  it('falls back to a single style element when sheet construction fails', () => {
    vi.spyOn(CSSStyleSheet.prototype, 'replaceSync').mockImplementationOnce(() => {
      throw new Error('Unsupported');
    });
    const badge = document.createElement(BADGE_ELEMENT_NAME);
    document.body.append(badge);
    badge.remove();
    document.body.append(badge);

    const styles = badge.shadowRoot?.querySelectorAll('style');
    expect(styles).toHaveLength(1);
    expect(styles?.[0].textContent).toBe(INLINE_STYLES_BADGE + '.t{}');
    expect(styles?.[0].hasAttribute('nonce')).toBe(false);
  });

  it('uses the configured nonce when adopted stylesheets are unavailable', () => {
    vi.stubGlobal('CookieConsentSettings', { styleNonce: 'test-nonce' });
    vi.spyOn(ShadowRoot.prototype, 'adoptedStyleSheets', 'get').mockReturnValue(undefined);
    const dialog = document.createElement(DIALOG_ELEMENT_NAME);
    document.body.append(dialog);

    const style = dialog.shadowRoot?.querySelector('style');
    expect(style?.nonce).toBe('test-nonce');
    expect(style?.textContent).toBe(INLINE_STYLES_MAIN + '.t{}');
  });
});
