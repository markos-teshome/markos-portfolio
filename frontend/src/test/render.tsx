import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { PortfolioContext } from '@/context/portfolio-context';
import { loadContent } from '@/services/content';

const content = await loadContent();

/** Renders with the real content and a router. */
export function renderWithContent(ui: ReactNode, url = '/') {
  return render(
    <PortfolioContext value={content}>
      <RouterProvider router={createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [url] })} />
    </PortfolioContext>,
  );
}
