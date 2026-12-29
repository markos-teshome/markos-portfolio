import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { PortfolioContext } from '@/context/portfolio-context';
import '@/i18n';
import { loadContent } from '@/services/content';

const content = await loadContent('en');

/** Renders with the real English content and a router. */
export function renderWithContent(ui: ReactNode, url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <PortfolioContext value={{ content, english: content, language: 'en', setLanguage: () => undefined }}>
        {ui}
      </PortfolioContext>
    </MemoryRouter>,
  );
}
