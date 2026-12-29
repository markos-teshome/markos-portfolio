import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:public-assets';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const FOLDERS = ['images', 'documents', 'projects'];

/**
 * Exposes the list of files that really exist in public/images, public/documents
 * and public/projects. Components use it to decide between a real asset and a
 * fallback, so a missing photo or CV never causes a broken link or a 404 request.
 */
export function publicAssets(): Plugin {
  let publicDir = '';

  const listFiles = () =>
    FOLDERS.flatMap((folder) => {
      const dir = join(publicDir, folder);
      if (!existsSync(dir)) return [];
      return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => join(entry.parentPath, entry.name).slice(publicDir.length).replaceAll('\\', '/'));
    }).sort();

  return {
    name: 'portfolio-public-assets',
    configResolved(config) {
      publicDir = resolve(config.publicDir);
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      return id === RESOLVED_ID ? `export default ${JSON.stringify(listFiles())};` : undefined;
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!resolve(file).startsWith(publicDir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(publicDir);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
