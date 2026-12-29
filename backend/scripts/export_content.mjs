/**
 * Writes the content of the React source (English, and the Amharic overlay) to
 * backend/var/export/content.json, for `manage.py import_content`.
 * Run from any folder: node backend/scripts/export_content.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { source } from '../../frontend/src/data/index.ts';
import { content as amharic } from '../../frontend/src/locales/am/content.ts';

const target = process.argv[2] ?? fileURLToPath(new URL('../var/export/content.json', import.meta.url));
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify({ version: 1, english: source, amharic }, null, 2));
const count = Object.values(source).reduce((sum, value) => sum + (Array.isArray(value) ? value.length : 1), 0);
console.log(`Exported ${Object.keys(source).length} sections with ${count} records.`);
