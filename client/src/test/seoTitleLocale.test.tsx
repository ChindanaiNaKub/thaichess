import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider, useTranslation } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { SeoHeadManager } from '../lib/seo';
import { EN_TRANSLATIONS } from '../lib/i18n.en';
import { TH_TRANSLATIONS } from '../lib/i18n.th';

function LanguageSwitch() {
  const { setLang } = useTranslation();
  return (
    <button type="button" onClick={() => setLang('en')}>
      switch-en
    </button>
  );
}

describe('localised document title', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'th');
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  it('rewrites document.title and meta description when the language switches', async () => {
    await preloadDetectedTranslations();

    render(
      <MemoryRouter initialEntries={['/lessons']}>
        <I18nProvider>
          <SeoHeadManager />
          <LanguageSwitch />
        </I18nProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe(TH_TRANSLATIONS['seo.title.lessons']);
    });

    await userEvent.click(screen.getByText('switch-en'));

    await waitFor(() => {
      expect(document.title).toBe(EN_TRANSLATIONS['seo.title.lessons']);
    });
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content'))
      .toBe(EN_TRANSLATIONS['seo.description.lessons']);
  });
});
