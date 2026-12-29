import { fileURLToPath } from 'node:url';
import { runnerImport, type Plugin } from 'vite';
import type { PortfolioContent } from '../src/types/content.ts';
import type * as Prepare from '../src/services/prepare.ts';

const PREFIX = 'virtual:portfolio-content/';
const path = (file: string) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

/** Reads src/data in Node and returns only what may be published. */
export async function loadPublishedContent(locale: string) {
  const [{ module: data, dependencies }, { module: prepare }] = await Promise.all([
    runnerImport<{ source: PortfolioContent }>(path('data/index.ts')),
    runnerImport<typeof Prepare>(path('services/prepare.ts')),
  ]);
  let content = data.source;
  if (locale !== 'en') {
    const overlay = await runnerImport<{ content: Prepare.Translation<PortfolioContent> }>(
      path(`locales/${locale}/content.ts`),
    );
    content = prepare.translate(content, overlay.module.content);
    dependencies.push(...overlay.dependencies, path(`locales/${locale}/content.ts`));
  }
  return { content: prepare.prepareContent(content), dependencies: [...dependencies, path('data/index.ts')] };
}

/** What the published site needs from the API at build time. Fails the build rather than using local content. */
export async function fetchPublishedRoutes(apiBaseUrl: string) {
  const load = async (path: string) => {
    const response = await fetch(new URL(path, apiBaseUrl), { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (!response?.ok) throw new Error(`The build needs ${new URL(path, apiBaseUrl)}, which did not answer correctly.`);
    return response.json() as Promise<unknown>;
  };
  const [projects, profile] = await Promise.all([load('projects/?lang=en'), load('profile/?lang=en')]);
  return { projects, profile } as Pick<PortfolioContent, 'projects' | 'profile'>;
}

/**
 * Serves `virtual:portfolio-content/<locale>`. Drafts are filtered out here, in
 * Node, so they are never part of the browser bundle. With the API as the
 * source the module is empty and no local content is shipped at all.
 */
export function portfolioContent(source: string): Plugin {
  return {
    name: 'portfolio-content',
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return;
      if (source === 'api') return 'export default null;';
      const { content, dependencies } = await loadPublishedContent(id.slice(PREFIX.length + 1));
      for (const file of dependencies) this.addWatchFile(file);
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(content))});`;
    },
    handleHotUpdate({ file, server }) {
      if (!/\/src\/(data|locales\/\w+\/content|services\/prepare)/.test(file)) return;
      for (const [id, mod] of server.moduleGraph.idToModuleMap) {
        if (id.startsWith(`\0${PREFIX}`)) server.moduleGraph.invalidateModule(mod);
      }
      server.ws.send({ type: 'full-reload' });
      return [];
    },
  };
}
