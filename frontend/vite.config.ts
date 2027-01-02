import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { portfolioContent } from './vite-plugins/portfolio-content.ts';
import { publicAssets } from './vite-plugins/public-assets.ts';
import { staticRoutes } from './vite-plugins/static-routes.ts';

/** On Vercel, a forgotten setting would quietly publish a site that asks the visitor's own computer for its content. */
function checkHostedSettings(api: string | null, site: string) {
  if (!process.env.VERCEL) return;
  const isHttps = (value: string) => value.startsWith('https://') && URL.canParse(value);
  if (api === null || !isHttps(api) || !api.endsWith('/api/v1/'))
    throw new Error('Set VITE_API_BASE_URL to https://YOUR-SERVICE.onrender.com/api/v1/ in Vercel, and build with npm run build:api.');
  if (!isHttps(site) || new URL(site).pathname !== '/')
    throw new Error('Set VITE_SITE_URL in Vercel to the address of this site, such as https://YOUR-PROJECT.vercel.app');
  // The Neon integration can add a prefix to its variables. With VITE_, they could end up in the public files.
  const exposed = Object.keys(process.env).filter((name) => /^VITE_.*(DATABASE|POSTGRES|PG[A-Z]|PASSWORD|SECRET|ACCESS_KEY|TOKEN)/.test(name));
  if (exposed.length) throw new Error(`Remove these from Vercel, VITE_ values are public: ${exposed.join(', ')}`);
}

export default defineConfig(({ mode, command }) => {
  // `npm run dev:api` and `npm run build:api` use Django without editing any file.
  if (mode === 'api') process.env.VITE_CONTENT_SOURCE = 'api';
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = (env.VITE_SITE_URL ?? '').replace(/\/+$/, '');

  const apiBaseUrl =
    env.VITE_CONTENT_SOURCE === 'api' ? (env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1/').replace(/\/*$/, '/') : null;
  if (command === 'build') checkHostedSettings(apiBaseUrl, siteUrl);

  return {
    plugins: [
      react(),
      tailwindcss(),
      portfolioContent(env.VITE_CONTENT_SOURCE),
      publicAssets(),
      staticRoutes(siteUrl, apiBaseUrl),
    ],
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
