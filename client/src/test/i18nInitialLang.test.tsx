import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nProvider, useTranslation } from '../lib/i18n';

function LangProbe() {
  const { lang } = useTranslation();
  return <span data-testid="lang">{lang}</span>;
}

describe('I18nProvider initialLang', () => {
  it('uses the explicit initial language over detection', () => {
    localStorage.setItem('thaichess-lang', 'th');
    render(
      <I18nProvider initialLang="en">
        <LangProbe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
  });

  it('defaults to the detected Thai language without an override', () => {
    localStorage.removeItem('thaichess-lang');
    render(
      <I18nProvider>
        <LangProbe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('lang')).toHaveTextContent('th');
  });
});
