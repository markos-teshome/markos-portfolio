import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { PortfolioProvider } from '@/context/PortfolioProvider';
import { ThemeProvider } from '@/context/ThemeProvider';
import { routes } from './routes';

const router = createBrowserRouter(routes);

export function App() {
  return (
    <ThemeProvider>
      <PortfolioProvider>
        <RouterProvider router={router} />
      </PortfolioProvider>
    </ThemeProvider>
  );
}
