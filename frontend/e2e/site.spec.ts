import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const pages = [
  '/',
  '/about',
  '/projects',
  '/projects/road-traffic-control-system',
  '/projects/wisdom-walk',
  '/experience',
  '/academic',
  '/resume',
  '/academic-cv',
  '/contact',
];
const viewports = [
  [320, 568],
  [360, 800],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
const useAmharic = (page: Page) => page.addInitScript(() => localStorage.setItem('mt-language', 'am'));

/** Collects console errors, page errors and failed requests. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

/** Fails if the page scrolls sideways, naming the elements that stick out. */
async function expectNoOverflow(page: Page) {
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const overflow = await page.evaluate(() => {
      if (document.documentElement.scrollWidth <= window.innerWidth) return [];
      return [...document.querySelectorAll('body *')]
        .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
        .slice(0, 5)
        .map((element) => `${element.tagName}.${element.getAttribute('class')}`);
    });
    expect(overflow, `horizontal overflow at ${width}px`).toEqual([]);
  }
}

for (const path of pages) {
  test(`${path} has no errors, failed requests or overflow at any size`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expectNoOverflow(page);
    expect(problems).toEqual([]);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`${path} passes axe in the ${theme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      const axe = new AxeBuilder({ page });
      // Markup is the same in both themes, so the light pass only repeats the theme-dependent rule.
      if (theme === 'dark') axe.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']);
      else axe.withRules(['color-contrast']);
      const { violations } = await axe.analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    });
  }
}

test('every internal link leads to a real page and section', async ({ page }) => {
  test.slow(); // Visits every page.
  const links = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    for (const href of await page.locator('a[href^="/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))
      links.add(href.replace(/\?[^#]*/, '')); // Query strings only prefill forms, so one visit per page is enough.
  }
  for (const href of links) {
    await page.goto(href);
    await expect(page.locator('h1'), href).toBeVisible();
    await expect(page.locator('h1'), href).not.toHaveText('This page does not exist');
    const hash = href.split('#')[1];
    if (hash) await expect(page.locator(`#${hash}`), href).toHaveCount(1);
  }
});

test('theme follows the system, can be changed, and persists without a flash', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(root).toHaveAttribute('data-theme', 'dark');

  // With the app script blocked, only the inline script can have set the theme.
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('mobile menu traps focus, closes with Escape and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Open menu' });
  await open.click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const escaped = await page.evaluate(() => {
      const active = document.activeElement;
      return Boolean(active && active !== document.body && !active.closest('dialog'));
    });
    expect(escaped).toBe(false);
  }
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await menu.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL('/projects');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
});

test('keyboard: skip link and More menu', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();

  const more = page.getByRole('button', { name: 'More' });
  await more.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('#more-menu').getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  await more.click();
  await page.getByRole('link', { name: 'Leadership', exact: true }).click();
  await expect(page).toHaveURL('/about#leadership');
  await expect(page.locator('#leadership')).toBeInViewport();
});

test('hero actions fit in the first 1366x768 viewport', async ({ page }) => {
  // 768px screen minus typical browser chrome.
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Explore My Work' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'GitHub' }).first()).toBeInViewport({ ratio: 1 });
});

test('portrait loads undistorted and fully visible on laptop and phone', async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const portrait = page.getByRole('img', { name: /navy suit/ });
    await portrait.scrollIntoViewIfNeeded();
    await expect(portrait).toBeInViewport({ ratio: 1 });
    const size = await portrait.evaluate((img: HTMLImageElement) => ({
      loaded: img.naturalWidth > 0,
      stretch: img.width / img.height - img.naturalWidth / img.naturalHeight,
    }));
    expect(size.loaded).toBe(true);
    expect(Math.abs(size.stretch)).toBeLessThan(0.01);
  }
});

for (const path of ['/', '/projects/road-traffic-control-system', '/about', '/contact']) {
  test(`${path} works in Amharic`, async ({ page }) => {
    const problems = watch(page);
    await useAmharic(page);
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'am');
    await expect(page.getByRole('navigation', { name: 'የግርጌ ማውጫ' })).toBeVisible();
    // A missing translation key would show up as raw text such as "nav.home".
    await expect(page.locator('body')).not.toContainText(/\b(nav|pages|actions|forms|states)\.[a-z]/);
    await expectNoOverflow(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('language can be switched, is remembered, and leaves the resume in English', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/projects?category=mobile');
  await page.getByRole('button', { name: 'አማ, አማርኛ' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'am');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ፕሮጀክቶች');
  await expect(page).toHaveURL('/projects?category=mobile');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ፕሮጀክቶች');
  await page.goto('/resume');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Markos Teshome Shiferaw');
  await page.getByRole('button', { name: 'EN, English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('command palette opens from the keyboard, searches and navigates', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox');
  await expect(search).toBeFocused();
  await search.fill('moodle');
  await expect(page.getByRole('option')).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects/ecamel-jara-education');
  await expect(search).toBeHidden();

  await page.getByRole('button', { name: 'Search and commands' }).click();
  await search.fill('zzz');
  await expect(page.getByText('Nothing matches that search.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Search and commands' })).toBeFocused();
});

test('project filters are kept in the address and survive going back', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('button', { name: 'Mobile Applications' }).click();
  await page.getByLabel('Technology').selectOption('Flutter');
  await page.getByLabel('Status').selectOption('live');
  await page.getByLabel('Featured only').check();
  await expect(page).toHaveURL('/projects?category=mobile&tech=flutter&status=live&featured=1');
  const count = await page.getByRole('status').first().textContent();
  await page.getByRole('link', { name: 'Nilewing', exact: true }).click();
  await expect(page).toHaveURL('/projects/nilewing');
  await page.goBack();
  await expect(page.getByLabel('Status')).toHaveValue('live');
  await expect(page.getByRole('status').first()).toHaveText(count!);

  // Fast typing keeps every letter, and the menu link resets the filters.
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('searchbox', { name: 'Search projects' }).pressSequentially('moodle learning');
  await expect(page.getByRole('searchbox', { name: 'Search projects' })).toHaveValue('moodle learning');
  await expect(page).toHaveURL('/projects?q=moodle+learning');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL('/projects');
  await expect(page.getByRole('searchbox', { name: 'Search projects' })).toHaveValue('');
});

test('project link is copied', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/projects/nilewing');
  await page.getByRole('button', { name: 'Copy project link' }).click();
  await expect(page.getByText('Project link copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/projects/nilewing`);
});

test('Resume menu offers both documents', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('#resume-menu').getByRole('link')).toHaveCount(2);
  await page.locator('#resume-menu').getByRole('link').last().click();
  await expect(page).toHaveURL('/academic-cv');
});

test('unpublished and private details are absent from every built file', async ({ page }) => {
  const files: string[] = [];
  page.on('response', async (response) => {
    if (/\.(js|html)$|\/$/.test(response.url())) files.push(await response.text().catch(() => ''));
  });
  await useAmharic(page);
  for (const path of pages) await page.goto(path, { waitUntil: 'networkidle' });
  const text = files.join('\n');
  expect(text).toContain('road-traffic-control-system');
  for (const pattern of [/drive\.google/i, /"published":false/, /"visible":false/, /\+?251\d{9}/, /\b09\d{8}\b/])
    expect(text).not.toMatch(pattern);
});

test('resumes print on white without site navigation', async ({ page }) => {
  await page.goto('/resume');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Skip to content', includeHidden: true })).toBeHidden();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('contact form validates and never claims an unsent message was sent', async ({ page }) => {
  await page.goto('/contact?service=api');
  await expect(page.getByLabel('Freelance project')).toBeChecked();
  await expect(page.getByLabel('Subject')).toHaveValue('REST API Development');
  await page.getByRole('button', { name: 'Open as email' }).click();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await page.getByLabel('Full name').fill('Ada Example');
  await page.getByLabel('Email address').fill('ada@example.com');
  await page.getByRole('textbox', { name: 'Message' }).fill('I would like to discuss an API project.');
  await page.getByRole('button', { name: 'Open as email' }).click();
  await expect(page.getByText('Your message has not been sent yet.')).toBeVisible();
});

test('unknown routes and unknown projects show the not found page', async ({ page }) => {
  for (const path of ['/nope', '/projects/nope']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page does not exist');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test('built HTML has route-specific titles before JavaScript runs', async ({ request }) => {
  const html = await (await request.get('/projects/teamflow-saas/')).text();
  expect(html).toContain('<title>TeamFlow SaaS | Markos Teshome Shiferaw</title>');
  expect(await (await request.get('/robots.txt')).text()).toContain('User-agent: *');
});
