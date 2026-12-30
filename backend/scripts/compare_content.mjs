/**
 * Compares all 17 API sections, in both languages, with the content in the React source. Both
 * sides go through the site's own code in frontend/src/services/prepare.ts.
 * Usage: node backend/scripts/compare_content.mjs [http://127.0.0.1:8000/api/v1/]
 */
import { source } from '../../frontend/src/data/index.ts';
import { content as amharic } from './amharic/content.ts';
import { prepareContent } from '../../frontend/src/services/prepare.ts';
import { translate } from './amharic/translate.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8000/api/v1/';
const endpoints = {
  settings: 'settings', profile: 'profile', contact: 'contact-information', highlights: 'highlights',
  categories: 'project-categories', projects: 'projects', experience: 'experience', education: 'education',
  technologyGroups: 'technology-groups', technologies: 'technologies', awards: 'awards',
  certifications: 'certifications', leadership: 'leadership', services: 'services', resumes: 'resumes',
  socialLinks: 'social-links', research: 'research',
};
// Differences that are meant to be there.
const expected = [
  [/^settings\.messageRetentionDays$/, 'new field, used by the notice above the contact form'],
  [/^resumes\.\d\.pdf$/, 'empty until a PDF is approved; the local path points to a file that does not exist'],
];

const differences = [];
function compare(path, local, api) {
  if (local && api && typeof local === 'object' && typeof api === 'object') {
    // The order of `impliedBy` has no meaning.
    if (path.endsWith('.impliedBy')) [local, api] = [[...local].sort(), [...api].sort()];
    for (const key of new Set([...Object.keys(local), ...Object.keys(api)]))
      compare(path ? `${path}.${key}` : key, local[key], api[key]);
  } else if (local !== api) differences.push({ path, local, api });
}

let checked = 0;
for (const language of ['en', 'am']) {
  const loaded = {};
  for (const [key, path] of Object.entries(endpoints)) {
    const response = await fetch(`${base}${path}/?lang=${language}`);
    if (response.status !== 200) throw new Error(`${path}: status ${response.status}`);
    loaded[key] = await response.json();
    checked += 1;
  }
  compare('', prepareContent(language === 'en' ? source : translate(source, amharic)), prepareContent(loaded));
}
const surprising = differences.filter((item) => !expected.some(([pattern]) => pattern.test(item.path)));
for (const [pattern, reason] of expected)
  console.log(`Expected: ${differences.filter((item) => pattern.test(item.path)).length} x ${pattern.source} (${reason})`);
for (const item of surprising) console.log('DIFFERENT', JSON.stringify(item));
console.log(`${checked} responses compared, ${surprising.length} unexpected difference(s).`);
process.exitCode = surprising.length ? 1 : 0;
