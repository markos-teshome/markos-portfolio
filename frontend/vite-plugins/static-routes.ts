import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { seo } from '../src/locales/en/seo.ts';
import { allRouteMeta, type RouteMeta } from '../src/utils/seo.ts';
import { fetchPublishedRoutes, loadPublishedContent } from './portfolio-content.ts';

const escape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function headFor(meta: RouteMeta, siteUrl: string): string {
  const url = `${siteUrl}${meta.path === '/' ? '/' : meta.path}`;
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
  ];
  if (siteUrl) {
    tags.push(
      `<link rel="canonical" href="${escape(url)}" />`,
      `<meta property="og:url" content="${escape(url)}" />`,
      `<meta property="og:image" content="${escape(siteUrl)}/og-image.png" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
    );
  }
  return tags.join('\n    ');
}

/**
 * Social networks and some crawlers read HTML without running JavaScript. After
 * the build, this writes one HTML file per known route with the right title,
 * description and social tags, plus robots.txt and (when VITE_SITE_URL is set)
 * sitemap.xml. The page body is still rendered by React.
 *
 * With the API as the source, projects are read from it during the build. Projects added later
 * work at once, but get their own HTML head only at the next build.
 */
export function staticRoutes(siteUrl: string, apiBaseUrl: string | null): Plugin {
  let outDir = '';
  return {
    name: 'portfolio-static-routes',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const template = readFileSync(join(outDir, 'index.html'), 'utf8');
      const marker = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
      if (!marker.test(template)) throw new Error('index.html is missing the seo:start / seo:end markers');

      const content = apiBaseUrl ? await fetchPublishedRoutes(apiBaseUrl) : (await loadPublishedContent('en')).content;
      const routes = allRouteMeta(seo, content.projects, content.profile.fullName);
      for (const meta of routes) {
        const file = join(outDir, meta.path, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, template.replace(marker, () => headFor(meta, siteUrl)));
      }

      const robots = ['User-agent: *', 'Allow: /'];
      if (siteUrl) {
        robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
        const urls = routes.map((r) => `  <url><loc>${escape(siteUrl + r.path)}</loc></url>`).join('\n');
        writeFileSync(
          join(outDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        );
      }
      writeFileSync(join(outDir, 'robots.txt'), `${robots.join('\n')}\n`);
    },
  };
}
