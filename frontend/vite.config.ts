import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { portfolioContent } from './vite-plugins/portfolio-content.ts';
import { publicAssets } from './vite-plugins/public-assets.ts';
import { staticRoutes } from './vite-plugins/static-routes.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = (env.VITE_SITE_URL ?? '').replace(/\/+$/, '');

  return {
    plugins: [react(), tailwindcss(), portfolioContent(env.VITE_CONTENT_SOURCE), publicAssets(), staticRoutes(siteUrl)],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: {
      rolldownOptions: {
        // Libraries change rarely, so visitors keep them cached when the site is updated.
        output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ }] } },
      },
    },
    test: {
      globals: true,
      setupFiles: './src/test/setup.ts',
      css: false,
      projects: [
        { extends: true, test: { name: 'logic', environment: 'node', include: ['src/**/*.test.ts'] } },
        {
          extends: true,
          // Creating jsdom is the slowest step, so component tests share one instance.
          test: { name: 'components', environment: 'jsdom', isolate: false, include: ['src/**/*.test.tsx'] },
        },
      ],
    },
  };
});
