import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const DJANGO = 'http://127.0.0.1:8010';
const ADMIN = `${DJANGO}/studio`;
const DATA = '../backend/var/e2e';
const ALT = 'Route list with three stops';

/** The six digits an authenticator app would show now. */
function code(hexKey: string) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac('sha1', Buffer.from(hexKey, 'hex')).update(counter).digest();
  const offset = hash[19] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

const slugs = async (page: Page, lang = 'en') =>
  ((await (await page.request.get(`${DJANGO}/api/v1/projects/?lang=${lang}`)).json()) as { slug: string }[]).map((p) => p.slug);

async function choose(page: Page, field: string, name: string) {
  await page.locator(`.field-${field.split('-').pop()} .select2-selection`).last().click();
  await page.locator('.select2-search__field').fill(name);
  await page.getByRole('option', { name, exact: true }).click();
}

const save = async (page: Page, name = 'Save and continue editing') => {
  await page.getByRole('button', { name }).first().click();
  await expect(page.locator('.messagelist .success')).toBeVisible();
};

test.describe.configure({ mode: 'serial' });

let admin: Page;
test.beforeAll(async ({ browser }) => {
  admin = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
});

test('the dashboard needs a password and a code', async () => {
  const login = JSON.parse(readFileSync(`${DATA}/login.json`, 'utf8')) as Record<'username' | 'password' | 'key', string>;
  await admin.goto(`${ADMIN}/`);
  await admin.screenshot({ path: `${DATA}/shot-login.png` });
  await admin.getByLabel('Username').fill(login.username);
  await admin.getByLabel('Password').fill(login.password);
  await admin.getByRole('button', { name: 'Next' }).click();
  await expect(admin.getByLabel('Token')).toBeVisible();
  expect((await admin.request.get(`${ADMIN}/content/project/`, { maxRedirects: 0 })).status()).toBe(302);
  await admin.getByLabel('Token').fill(code(login.key));
  await admin.getByRole('button', { name: 'Next' }).click();
  await expect(admin.getByRole('heading', { name: 'Overview' })).toBeVisible();
  await admin.screenshot({ path: `${DATA}/shot-overview.png`, fullPage: true });
});

let editUrl = '';
let imageUrl = '';

test('a new project stays private until it is published', async ({ page }) => {
  await admin.goto(`${ADMIN}/content/project/add/`);
  await admin.locator('#id_title').pressSequentially('Bus Finder');
  await expect(admin.locator('#id_slug')).toHaveValue('bus-finder');
  await admin.locator('#id_summary').fill('An app that shows bus stops.');
  await admin.getByRole('button', { name: 'Add another Category' }).click();
  await choose(admin, 'category', 'Mobile Applications');
  await admin.getByRole('button', { name: 'Add another Technology' }).click();
  await choose(admin, 'technology', 'Flutter');
  const links = [
    ['live', 'https://example.com/bus', true],
    ['frontend-repo', 'https://github.com/example/bus-frontend', true],
    ['backend-repo', 'https://github.com/example/bus-backend', false],
  ] as const;
  for (const [index, [type, url, visible]] of links.entries()) {
    await admin.getByRole('button', { name: 'Add another Link' }).click();
    await admin.locator(`#id_links-${index}-type`).selectOption(type);
    await admin.locator(`#id_links-${index}-url`).fill(url);
    if (visible) await admin.locator(`#id_links-${index}-visible`).check();
  }
  await admin.getByRole('button', { name: 'Add another Project screenshot' }).click();
  await admin.locator('#id_images-0-image').setInputFiles('public/og-image.png');
  await admin.locator('#id_images-0-alt').fill(ALT);
  await admin.locator('#id_images-0-published').check();
  await save(admin);
  editUrl = admin.url();
  await admin.screenshot({ path: `${DATA}/shot-project.png`, fullPage: true });
  expect(await slugs(page)).not.toContain('bus-finder');

  // The private preview works for the editor and for nobody else.
  await admin.getByRole('link', { name: 'Preview' }).click();
  await expect(admin.getByText('Draft. Only signed-in staff can see this.')).toBeVisible();
  const picture = admin.getByRole('img', { name: ALT });
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const privateImage = new URL((await picture.getAttribute('src'))!, DJANGO).href;
  for (const url of [admin.url(), privateImage])
    expect((await page.request.get(url, { maxRedirects: 0 })).status()).toBe(302);
  await admin.screenshot({ path: `${DATA}/shot-preview.png`, fullPage: true });
});

test('publishing shows it on the site, without the hidden link, in both languages', async ({ page }) => {
  await admin.goto(editUrl);
  await admin.locator('#id_published').check();
  await save(admin);
  await page.goto('/projects/bus-finder');
  await expect(page.getByRole('heading', { level: 1, name: 'Bus Finder' })).toBeVisible();
  await expect(page.locator('a[href="https://example.com/bus"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://github.com/example/bus-frontend"]').first()).toBeVisible();
  expect(await page.content()).not.toContain('bus-backend');
  const image = page.getByRole('img', { name: ALT }).first();
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  imageUrl = (await image.getAttribute('src'))!;
  expect(imageUrl).toMatch(/^http:\/\/127\.0\.0\.1:8010\/media\/[0-9a-f]{32}\/\d+\.webp$/);

  await page.getByRole('button', { name: 'አማ, አማርኛ' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'am');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bus Finder'); // Not translated yet, so English.
});

test('edits, translations and a new order show after a refresh', async ({ page }) => {
  await page.goto('/projects/bus-finder');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bus Finder');
  await admin.goto(editUrl);
  await admin.locator('#id_title').fill('Bus Finder Two');
  await admin.locator('#id_title_am').fill('የአውቶቡስ ፈላጊ');
  await save(admin);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bus Finder Two');
  await page.getByRole('button', { name: 'አማ, አማርኛ' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('የአውቶቡስ ፈላጊ');

  expect((await slugs(page)).at(-1)).toBe('bus-finder');
  await admin.goto(`${ADMIN}/content/project/`);
  const row = admin.locator('#result_list tbody tr', { hasText: 'Bus Finder Two' });
  const up = row.getByRole('button', { name: 'Move up' });
  await up.focus();
  for (let i = 0; i < 10; i++) await admin.keyboard.press('Enter');
  await admin.screenshot({ path: `${DATA}/shot-list.png`, fullPage: true });
  await save(admin, 'Save');
  expect((await slugs(page))[0]).toBe('bus-finder');

  // Dragging does the same.
  const grip = await row.getByRole('button', { name: 'Drag to reorder' }).boundingBox();
  const next = await admin.locator('#result_list tbody tr').nth(1).boundingBox();
  await admin.mouse.move(grip!.x + 5, grip!.y + 5);
  await admin.mouse.down();
  await admin.mouse.move(grip!.x + 5, next!.y + next!.height - 3, { steps: 6 });
  await admin.mouse.up();
  await save(admin, 'Save');
  expect((await slugs(page)).indexOf('bus-finder')).toBe(1);
});

test('unpublishing removes the project and its picture at once', async ({ page }) => {
  expect((await page.request.get(imageUrl)).status()).toBe(200);
  await admin.goto(`${ADMIN}/content/project/`);
  await admin.locator('#result_list tbody tr', { hasText: 'Bus Finder Two' }).getByRole('checkbox').first().check();
  await admin.locator('select[name="action"]').first().selectOption('unpublish');
  await admin.locator('button[name="index"], button[type="submit"][value="0"]').first().click();
  await expect(admin.getByText('1 moved back to draft.')).toBeVisible();
  expect((await page.request.get(imageUrl)).status()).toBe(404);
  await page.goto('/projects/bus-finder');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page does not exist');
});

test('a current job appears first, with its achievement and project', async ({ page }) => {
  await admin.goto(`${ADMIN}/content/experience/add/`);
  await admin.locator('#id_role').fill('Backend Engineer');
  await admin.locator('#id_organisation').fill('Example PLC');
  await admin.locator('#id_start').fill('2026-11');
  await admin.locator('#id_summary').fill('Works on APIs.');
  await admin.locator('#id_published').check();
  await admin.getByRole('button', { name: 'Add another Achievement' }).click();
  await admin.locator('#id_achievements-0-text').fill('Built the booking API');
  await admin.locator('#id_achievements-0-highlight').check();
  await admin.getByRole('button', { name: 'Add another Related project' }).click();
  await choose(admin, 'project', 'Nilewing');
  await save(admin);
  await expect(admin.getByText('shown as a current job')).toBeVisible();

  const jobs = await (await page.request.get(`${DJANGO}/api/v1/experience/?lang=am`)).json();
  expect(jobs[0]).toMatchObject({
    role: 'Backend Engineer', start: '2026-11', end: null, relatedProjects: ['nilewing'],
    achievements: [{ text: 'Built the booking API', highlight: true }],
  });
  await page.goto('/experience');
  await expect(page.getByText('Backend Engineer').first()).toBeVisible();
  await expect(page.getByText('Built the booking API').first()).toBeVisible();
});

async function fillContact(page: Page, message: string) {
  await page.getByLabel('Freelance project').check();
  await page.getByLabel('Full name').fill('Ada Example');
  await page.getByLabel('Email address').fill('ada@example.com');
  await page.getByLabel('Subject').fill('Booking app');
  await page.getByRole('textbox', { name: 'Message' }).fill(message);
}

test('the contact form reports an unreachable server and keeps the message', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.getByText('I plan to delete messages after 90 days')).toBeVisible();
  await fillContact(page, 'I would like to talk about a booking app.');
  await page.route('**/api/v1/contact/', (route) => route.abort()); // Simulated outage.
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('I cannot confirm that your message arrived')).toBeVisible();
  await expect(page.getByText('Message received')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue('I would like to talk about a booking app.');
});

test('a message is stored even when the notification email fails, and only staff can read it', async ({ page }) => {
  await page.goto('/contact');
  await fillContact(page, 'I would like to talk about a booking app.');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  const answer = page.waitForResponse((response) => response.url().endsWith('/contact/') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Send message' }).click();
  expect((await answer).status()).toBe(201);
  await expect(page.getByText('Message received. I will reply by email.')).toBeVisible();

  await admin.goto(`${ADMIN}/`);
  await admin.getByRole('link', { name: '1 unread messages' }).click();
  await expect(admin.locator('#result_list tbody tr')).toHaveCount(1);
  await admin.getByRole('link', { name: 'Booking app' }).click();
  await expect(admin.getByText('I would like to talk about a booking app.')).toBeVisible();
  await admin.screenshot({ path: `${DATA}/shot-message.png`, fullPage: true });
  for (const url of [admin.url(), `${ADMIN}/inbox/contactmessage/`])
    expect((await page.request.get(url, { maxRedirects: 0 })).status()).toBe(302);
});

test('too many messages are refused with a clear reason', async ({ page }) => {
  await page.goto('/contact');
  for (let i = 0; i < 4; i++) {
    await fillContact(page, `Another long enough message, number ${i}.`);
    const answer = page.waitForResponse((response) => response.url().endsWith('/contact/') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Send message' }).click();
    if ((await answer).status() === 429) break;
    await expect(page.getByLabel('Full name')).toHaveValue('');
  }
  await expect(page.getByText('there were too many attempts')).toBeVisible();
});

test('every page works with the API, and a failed load can be retried', async ({ page }) => {
  test.slow();
  const problems: string[] = [];
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  page.on('pageerror', (error) => problems.push(error.message));
  const paths = ['/', '/about', '/projects?category=mobile', '/projects/nilewing', '/academic', '/resume', '/academic-cv', '/contact'];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('h1'), path).toBeVisible();
  }
  await page.goto('/');
  await expect(page.getByRole('img', { name: /navy suit/ })).toBeVisible();
  expect(problems).toEqual([]);

  await page.route('**/api/v1/**', (route) => route.abort());
  await page.reload();
  const retry = page.getByRole('button', { name: /try again/i });
  await expect(retry).toBeVisible();
  await page.unroute('**/api/v1/**');
  await retry.click();
  await expect(page.locator('h1')).toBeVisible();

  const html = await (await page.request.get('/projects/nilewing/')).text();
  expect(html).toContain('<title>Nilewing | Markos Teshome Shiferaw</title>');
});

test('dashboard pages have no serious accessibility problems', async () => {
  for (const path of ['/', '/translations/', '/content/project/', '/content/websitesettings/1/change/']) {
    await admin.goto(`${ADMIN}${path}`);
    const { violations } = await new AxeBuilder({ page: admin }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(serious.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});
