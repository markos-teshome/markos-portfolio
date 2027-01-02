import { fileURLToPath } from 'node:url';
import { runnerImport, type Plugin } from 'vite';
import { isHostStatus, NotAwakeError, patiently } from '../src/services/patience.ts';
import type { PortfolioContent } from '../src/types/content.ts';
import type * as Prepare from '../src/services/prepare.ts';

const VIRTUAL_ID = 'virtual:portfolio-content';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const path = (file: string) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

/** Reads src/data in Node and returns only what may be published. */
export async function loadPublishedContent() {
  const [{ module: data, dependencies }, { module: prepare }] = await Promise.all([
    runnerImport<{ source: PortfolioContent }>(path('data/index.ts')),
    runnerImport<typeof Prepare>(path('services/prepare.ts')),
  ]);
  return { content: prepare.prepareContent(data.source), dependencies: [...dependencies, path('data/index.ts')] };
}

/**
 * What the published site needs from the API at build time. Fails the build rather than using local content.
 * A hosted server may be asleep when the build starts, so it gets a few minutes.
 */
export async function fetchPublishedRoutes(apiBaseUrl: string, patience = apiBaseUrl.startsWith('https:') ? 240_000 : 0) {
  const load = async (path: string) => {
    const url = new URL(path, apiBaseUrl);
    const ask = async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000), headers: { Accept: 'application/json' } }).catch(() => null);
      if (!response || isHostStatus(response.status)) throw new NotAwakeError();
      if (!response.ok) throw new Error(`status ${response.status}`);
      const body = await response.json().catch(() => null);
      if (body === null || typeof body !== 'object') throw new NotAwakeError();
      return body as unknown;
    };
    return patiently(ask, { patience, pause: 5000 }).catch((error: unknown) => {
      const reason = error instanceof NotAwakeError ? 'no usable answer' : String((error as Error).message);
      throw new Error(`The build needs ${url}, which did not answer correctly (${reason}).`);
    });
  };
  const [projects, profile] = await Promise.all([load('projects/?lang=en'), load('profile/?lang=en')]);
  return { projects, profile } as Pick<PortfolioContent, 'projects' | 'profile'>;
}

/**
 * Serves `virtual:portfolio-content`. Drafts are filtered out here, in
 * Node, so they are never part of the browser bundle. With the API as the
 * source the module is empty and no local content is shipped at all.
 */
export function portfolioContent(source: string): Plugin {
  return {
    name: 'portfolio-content',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return;
      if (source === 'api') return 'export default null;';
      const { content, dependencies } = await loadPublishedContent();
      for (const file of dependencies) this.addWatchFile(file);
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(content))});`;
    },
    handleHotUpdate({ file, server }) {
      if (!/\/src\/(data|services\/prepare)/.test(file)) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
      return [];
    },
  };
}
