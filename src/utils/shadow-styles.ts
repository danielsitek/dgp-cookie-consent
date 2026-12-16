import { settingsService } from '@/services/settings-service';
import { themeService } from '@/services/theme-service';

// TypeScript 4.5's DOM library lacks the constructable stylesheet APIs.
type StyledRoot = ShadowRoot & { adoptedStyleSheets?: CSSStyleSheet[] };
type ConstructedSheet = CSSStyleSheet & { replaceSync(css: string): void };

export const attachStyledShadow = (host: HTMLElement, styles: string): void => {
  const root: StyledRoot = host.attachShadow({ mode: 'open' });
  const css = styles + themeService().themeTextContent;

  if (root.adoptedStyleSheets) {
    try {
      const sheet = new CSSStyleSheet() as ConstructedSheet;
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [sheet];
      return;
    } catch {
      // Some environments expose adoptedStyleSheets without full construction support.
    }
  }

  const style = document.createElement('style');
  const { styleNonce } = settingsService();
  if (styleNonce) {
    style.nonce = styleNonce;
  }
  style.textContent = css;
  root.append(style);
};
