import { test, expect } from '@playwright/test';
import { buildCalendar } from '../src/components/contributions.js';

test.use({ channel: 'chrome', reducedMotion: 'reduce' });

test('calendar bounds, totals, alignment and invalid responses', () => {
  const calendar = buildCalendar({ contributions: [
    { date: '2026-01-01', count: 2, level: 1 },
    { date: '2026-01-02', count: 4, level: 2 },
    { date: '2026-01-03', count: 9, level: 3 },
    { date: '2024-01-01', count: 100, level: 4 },
    { date: '2026-01-02', count: -1, level: 9 },
    null,
  ] }, new Date('2026-01-02T12:00:00Z'));
  expect(calendar.total).toBe(6);
  expect(calendar.cells.slice(0, 4)).toEqual([null, null, null, null]);
  expect(calendar.cells.filter(Boolean)).toHaveLength(2);
  expect(() => buildCalendar({ contributions: [] })).toThrow();
  expect(() => buildCalendar({})).toThrow();
});

test('image-only TV, project carousel, skill tapes, history and mobile layout', async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/abacus.jasoncameron.dev/**', route => route.fulfill({ json: { value: 1234 } }));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('http://127.0.0.1:5173/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(page.locator('.screen-stage canvas')).toBeVisible();
  await expect(page.getByText('1,234 visits')).toBeVisible();
  await expect(page.getByRole('region', { name: 'experience' }).getByRole('listitem')).toHaveCount(3);
  await expect(nav.getByRole('link', { name: 'me', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText("hi! i'm monish - learning to code, bit by bit 🐌")).toBeVisible();
  await expect(page.getByText('love movies, sketching, and I have an origami collection.')).toBeVisible();
  await expect(page.locator('h1 .first-name')).toHaveCSS('font-family', /Damselfly/);
  await expect(page.locator('h1 .last-name')).toHaveCSS('font-family', /EB Garamond/);
  await expect(page.locator('.bio')).toHaveCSS('font-family', /Epilogue/);
  await expect(page.locator('h1 .last-name')).toHaveCSS('font-style', 'normal');
  await expect(page.locator('.screen-stage')).toHaveText('');
  await page.screenshot({ path: 'test-results/about-desktop.png' });
  await nav.getByRole('link', { name: 'projects', exact: true }).click();
  await expect(page.locator('.project-heading :not([aria-hidden]) > h2')).toHaveCSS('font-family', /EB Garamond/);
  const titles = ['Campout', 'FlyBy', 'MedVR Haptic Glove', 'Monkish'];
  for (const title of titles) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: `tv showing ${title}`, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'source on github', exact: true })).toHaveAttribute('href', /github.com/);
    if (title === 'FlyBy') await expect(page.getByRole('link', { name: 'devpost', exact: true })).toHaveAttribute('href', /devpost.com/);
    await page.getByRole('link', { name: 'next project', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: titles[0], exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'previous project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Monkish', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Monkish', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: titles[0], exact: true })).toBeVisible();
  await page.locator('.screen-stage').click();
  await expect(page.getByRole('dialog', { name: 'Campout image preview' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Campout image preview' })).toBeHidden();
  await nav.getByRole('link', { name: 'skills', exact: true }).click();
  await expect(page.getByRole('group', { name: 'skills' }).getByRole('button')).toHaveCount(10);
  await page.getByRole('button', { name: 'PyTorch', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.skill-detail')).toContainText('10 million+');
  await expect(page.getByRole('button', { name: 'PyTorch', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Flutter', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.skill-detail')).toContainText('800+');
  await page.screenshot({ path: 'test-results/skills-desktop.png' });
  await expect(page.getByRole('link', { name: /résumé/i })).toHaveAttribute('href', /resume.pdf$/);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const name of ['me', 'projects', 'skills']) {
      await nav.getByRole('link', { name, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (name === 'skills') {
        await page.getByRole('button', { name: 'Docker', exact: true }).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('.skill-detail')).toContainText('Container tooling');
      }
      if (width === 390 && ['projects', 'skills'].includes(name)) await page.screenshot({ path: `test-results/${name}-mobile.png`, fullPage: true });
    }
  }
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'copy email address' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'email copied' })).toHaveCount(1);
  await expect(page.getByText('copied email!')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('mrameshj@purdue.edu');
  await page.goto('http://127.0.0.1:5173/#/?channel=monkish');
  await expect(page.getByRole('heading', { name: 'Monkish', exact: true })).toBeVisible();
  await page.goto('http://127.0.0.1:5173/#/projects');
  await expect(page.getByRole('heading', { name: titles[0], exact: true })).toBeVisible();
  await page.goto('http://127.0.0.1:5173/#/?view=unknown');
  await expect(nav.getByRole('link', { name: 'me', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});

test('project carousel remains usable when the TV model cannot load', async ({ page }) => {
  await page.route('**/grandmas_tv.glb', route => route.abort());
  await page.goto('http://127.0.0.1:5173/');
  await expect(page.locator('.screen-fallback')).toBeVisible();
  await page.getByRole('link', { name: 'projects', exact: true }).click();
  await expect(page.locator('.screen-fallback')).toHaveAttribute('src', /campout.png$/);
  await page.getByRole('link', { name: 'next project', exact: true }).click();
  await expect(page.locator('.screen-fallback')).toHaveAttribute('src', /flyby.png$/);
  await page.locator('.screen-stage').click();
  await expect(page.getByRole('dialog', { name: 'FlyBy image preview' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'skills', exact: true }).click();
  await page.getByRole('button', { name: 'Python', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.skill-detail')).toContainText('140,000+');
});

test.describe('desktop motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the carousel pauses while reading the caption or inspecting the TV', async ({ page }) => {
    await page.clock.install();
    await page.goto('http://127.0.0.1:5173/#/?view=projects');
    await expect(page.locator('.screen-stage:not(.booting)')).toBeVisible({ timeout: 15000 });
    const title = page.locator('.project-heading :not([aria-hidden]) > h2');
    for (const selector of ['.screen-stage', '.project-desc p.current']) {
      await page.locator(selector).hover();
      await page.clock.fastForward(10000);
      await expect(title).toHaveText('Campout');
    }
    await page.mouse.move(5, 5);
    await page.clock.fastForward(10000);
    await expect(title).toHaveText('FlyBy');
  });

  test('a mouse still moves the TV on a laptop with a touchscreen', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }));
    await page.goto('http://127.0.0.1:5173/');
    const tv = page.locator('.screen-stage:not(.booting) canvas');
    await expect(tv).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.intro')).toHaveCount(0);
    await page.mouse.move(20, 20);
    // Wait for power-on and easing to finish, then compare the TV alone.
    await page.waitForTimeout(1200);
    const before = await tv.screenshot();
    await page.mouse.move(1150, 620);
    await expect.poll(async () => (await tv.screenshot()).equals(before)).toBe(false);
  });
});

test('the stage stays hidden until the TV is ready, with no placeholder photo flashing first', async ({ page }) => {
  test.setTimeout(40000);
  await page.route('**/abacus.jasoncameron.dev/**', route => route.fulfill({ json: { value: 1 } }));
  await page.addInitScript(() => {
    window.__sawPlaceholder = false;
    new MutationObserver(() => { if (document.querySelector('.screen-fallback')) window.__sawPlaceholder = true; }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('http://127.0.0.1:5173/');
  await expect(page.locator('.screen-stage')).toHaveClass(/booting/); // hidden while loading
  await expect(page.locator('.screen-stage:not(.booting)')).toBeVisible({ timeout: 30000 }); // revealed once ready
  await expect(page.locator('.screen-stage canvas')).toBeVisible();
  expect(await page.evaluate(() => window.__sawPlaceholder)).toBe(false);
});

test('phones get photos and an icon grid, no 3D TV', async ({ page }) => {
  const glb = [];
  page.on('request', r => { if (/\.glb$|three/.test(r.url())) glb.push(r.url()); }); // the model, or any three.js chunk
  await page.route('**/abacus.jasoncameron.dev/**', route => route.fulfill({ json: { value: 1 } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:5173/');
  await expect(page.locator('.screen-photo.in')).toBeVisible();
  await page.getByRole('link', { name: 'projects', exact: true }).click();
  await expect(page.locator('.screen-photo.in')).toHaveAttribute('src', /campout.png$/);
  await page.getByRole('link', { name: 'next project', exact: true }).click();
  await expect(page.locator('.screen-photo.in')).toHaveAttribute('src', /flyby.png$/);
  await page.getByRole('link', { name: 'skills', exact: true }).click();
  await expect(page.locator('.skill-grid button')).toHaveCount(10);
  await expect(page.locator('.screen-photo, .glass-edge')).toHaveCount(0); // nothing of the photo is left behind the icons
  await page.getByRole('button', { name: 'Docker', exact: true }).click();
  await expect(page.locator('.skill-detail')).toContainText('Container tooling');
  await page.screenshot({ path: 'test-results/skills-phone.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(glb).toEqual([]);
});

test('the layout follows the window between phone and desktop without a reload', async ({ page }) => {
  await page.route('**/abacus.jasoncameron.dev/**', route => route.fulfill({ json: { value: 1 } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:5173/');
  await expect(page.locator('.screen-photo.in')).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.locator('.screen-stage canvas')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.screen-photo')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.screen-photo.in')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
});
