import { source } from '@/data';
import { content as amharic } from '@/locales/am/content';
import { am } from '@/locales/am';
import { en } from '@/locales/en';
import { isSafeLink, prepareContent, translate } from '@/services/prepare';
import { hasAsset } from '@/utils/assets';
import { filterOptions, filterProjects, noFilters, relatedProjects, technologyEvidence } from '@/utils/projects';
import { allRouteMeta } from '@/utils/seo';

const content = prepareContent(source);
const { projects, experience, awards, research, education, technologies, categories } = content;
const slugs = projects.map((project) => project.slug);
const search = (filters: Partial<typeof noFilters>) =>
  filterProjects(projects, { ...noFilters, ...filters }, { categories, technologies }).map((project) => project.slug);

/** Every key path in a dictionary, with the {{placeholders}} each string uses. */
function shape(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return [`${path} ${[...new Set(value.match(/{{\w+}}/g))].sort().join()}`];
  return Object.entries(value as object).flatMap(([key, inner]) => shape(inner, `${path}.${key}`));
}

describe('content integrity', () => {
  it('has unique project slugs', () => {
    expect(new Set(slugs).size).toBe(projects.length);
  });

  it('only references projects that exist in the source', () => {
    const known = source.projects.map((project) => project.slug);
    const references = [
      ...source.experience.flatMap((role) => role.relatedProjects),
      ...source.awards.map((award) => award.relatedProject),
      ...source.research.explorations.map((item) => item.projectSlug),
      education.finalProjectSlug,
    ].filter(Boolean);
    for (const slug of references) expect(known).toContain(slug);
  });

  it('uses known categories and valid date ranges', () => {
    const ids = categories.map((category) => category.id);
    for (const project of projects) for (const id of project.categories) expect(ids).toContain(id);
    for (const { start, end } of [...projects, ...experience]) if (start && end) expect(end >= start).toBe(true);
  });

  it('lists experience most recent first', () => {
    const starts = experience.map((role) => role.start);
    expect(starts).toEqual([...starts].sort().reverse());
  });

  it('gives every route a unique title and path', () => {
    const meta = allRouteMeta(en.seo, projects, content.profile.fullName);
    expect(new Set(meta.map((item) => item.path)).size).toBe(meta.length);
    expect(new Set(meta.map((item) => item.title)).size).toBe(meta.length);
  });

  it('treats absent files as unavailable', () => {
    expect(hasAsset('/documents/does-not-exist.pdf')).toBe(false);
  });
});

describe('publishing', () => {
  it('removes drafts, hidden links, unsafe links and references to drafts', () => {
    const [first, second, ...rest] = source.projects;
    const result = prepareContent({
      ...source,
      projects: [
        { ...first, published: false },
        {
          ...second,
          links: [
            { type: 'live', url: 'https://example.com/' },
            { type: 'demo', url: 'https://example.com/hidden', visible: false },
            { type: 'docs', url: 'javascript:alert(1)' },
            { type: 'github', url: 'https://user:secret@example.com/' },
          ],
        },
        ...rest,
      ],
    });
    const text = JSON.stringify(result);
    expect(result.projects.map((project) => project.slug)).not.toContain(first.slug);
    expect(result.projects.find((project) => project.slug === second.slug)?.links).toHaveLength(1);
    for (const secret of ['hidden', 'javascript:', 'secret@']) expect(text).not.toContain(secret);
    expect(result.awards.map((award) => award.relatedProject)).not.toContain(first.slug);
  });

  it('applies display order, with unordered items last', () => {
    const order = [undefined, 2, 1];
    const result = prepareContent({
      ...source,
      awards: source.awards.slice(0, 3).map((award, i) => ({ ...award, order: order[i] })),
    });
    expect(result.awards.map((award) => award.order)).toEqual([1, 2, undefined]);
  });

  it('accepts only https links without credentials', () => {
    expect(isSafeLink('https://example.com')).toBe(true);
    for (const url of ['http://example.com', 'data:text/html,x', 'https://a:b@example.com', 'nope'])
      expect(isSafeLink(url)).toBe(false);
  });
});

describe('translation', () => {
  it('has every interface key and placeholder in Amharic', () => {
    expect(shape(am).sort()).toEqual(shape(en).sort());
  });

  it('translates content and falls back to English', () => {
    const base = { title: 'One', list: ['a', 'b'], items: [{ id: 'x', name: 'X' }, { id: 'y', name: 'Y' }] };
    expect(translate(base, { title: 'አንድ', items: { y: { name: 'ዋይ' } } })).toEqual({
      ...base,
      title: 'አንድ',
      items: [{ id: 'x', name: 'X' }, { id: 'y', name: 'ዋይ' }],
    });
    expect(translate(base, { list: ['only one'] }).list).toEqual(base.list);
  });

  it('keeps addresses, dates and slugs unchanged in Amharic', () => {
    const translated = translate(source, amharic);
    const facts = (value: typeof source) => [
      value.projects.map((p) => [p.slug, p.start, p.end, p.links?.map((link) => link.url)]),
      value.experience.map((role) => [role.start, role.end, role.relatedProjects]),
      value.contact.email,
    ];
    expect(facts(translated)).toEqual(facts(source));
  });
});

describe('project helpers', () => {
  it('filters by category, technology, status and featured', () => {
    expect(search({ category: 'mobile' }).length).toBeGreaterThan(0);
    for (const slug of search({ category: 'mobile' }))
      expect(projects.find((project) => project.slug === slug)?.categories).toContain('mobile');
    expect(search({ tech: 'moodle' })).toEqual(['ecamel-jara-education']);
    for (const slug of search({ status: 'live', featured: true }))
      expect(projects.find((project) => project.slug === slug)).toMatchObject({ status: 'live', featured: true });
  });

  it('matches every search word, ignoring case', () => {
    expect(search({ query: 'FLUTTER wallet' })).toEqual(['ethiopia-smart-transit-platform']);
    expect(search({ query: 'nothing-like-this' })).toEqual([]);
  });

  it('sorts by date in both directions and keeps undated projects last', () => {
    const dated = (list: string[]) => list.map((slug) => projects.find((p) => p.slug === slug)?.end ?? '');
    const newest = dated(search({ sort: 'newest' }));
    const oldest = dated(search({ sort: 'oldest' }));
    const known = newest.filter(Boolean);
    expect(newest).toEqual([...[...known].sort().reverse(), ...newest.filter((end) => !end)]);
    expect(oldest.filter(Boolean)).toEqual([...known].sort());
    expect(oldest.lastIndexOf('')).toBe(newest.lastIndexOf(''));
  });

  it('only offers filters that return something', () => {
    const options = filterOptions(projects, categories, technologies);
    for (const category of options.categories) expect(search({ category: category.id })).not.toEqual([]);
  });

  it('never relates a project to itself', () => {
    for (const project of projects) expect(relatedProjects(projects, project)).not.toContain(project);
  });

  it('links technologies to the work that used them', () => {
    const find = (name: string) => technologies.find((item) => item.name === name)!;
    const flutter = technologyEvidence(find('Flutter'), projects, experience);
    expect(flutter.projects.length).toBeGreaterThan(0);
    expect(flutter.projects.every((project) => project.technologies.includes('Flutter'))).toBe(true);
    expect(technologyEvidence(find('Moodle'), projects, experience).level).toBe('professional');
  });

  it('keeps research and award links pointing at published projects', () => {
    for (const slug of [...research.explorations.map((e) => e.projectSlug), ...awards.map((a) => a.relatedProject)])
      if (slug) expect(slugs).toContain(slug);
  });
});
