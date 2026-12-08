import { expect, test, type Browser, type Page } from '@playwright/test';
import { site } from '../src/data/site';
import { playLink } from '../src/lib/play-link';

// /join: where a Lucento Shared invitation lands when the app can't open it itself (src/pages/join.astro). The QR code
// and the link carry /join#<code>. That the code never leaves the browser is checked on the built site, with the
// headers Vercel serves, in e2e/security.spec.ts.
const CODE = 'AbCdEfGhIjKlMnOpQrStUv';
const OTHER = 'ZyXwVuTsRqPoNmLkJiHgFe';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
// The contract with the app (lucento-android): an explicit intent for com.lucento.app, and Google Play when it isn't
// installed. Written out in full on purpose, so a change to it fails here.
const intent = (code: string) =>
  `intent://www.lucentoapp.com/join?code=${code}#Intent;scheme=https;package=com.lucento.app;` +
  'S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.lucento.app;end';

const phone = (browser: Browser, userAgent = ANDROID, javaScriptEnabled = true) =>
  browser.newContext({ userAgent, javaScriptEnabled, viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

const openButton = (page: Page) => page.getByRole('link', { name: 'Open in Lucento' });
const elsewhere = (page: Page) => page.locator('[data-join="elsewhere"]');
const missing = (page: Page) => page.locator('[data-join="missing"]');

/** Google Play follows the site's rule: a status until the listing is public (site.playListed), then the link. */
async function expectPlay(page: Page) {
  const play = page.locator('.join-actions .play');
  await expect(play).toBeVisible();
  if (site.playListed) {
    // Google's badge, linked to the listing with the join button's tags (src/lib/play-link.ts, CRO-3).
    await expect(play).toHaveAttribute('href', playLink(site.playUrl, 'join'));
    await expect(play.locator('img')).toHaveAttribute('alt', 'Get it on Google Play');
  } else {
    await expect(play).toHaveText(/Coming soon to\s*Google Play/);
    // No direct link to the store page yet (the intent's encoded fallback names it, but that isn't a link to it).
    await expect(page.locator('main a[href^="https://play.google.com"]')).toHaveCount(0);
  }
}

test.describe('join: a Lucento Shared invitation', () => {
  test('on Android with a code, Open in Lucento is the app’s intent, exactly', async ({ browser }) => {
    const context = await phone(browser);
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto(`/join#${CODE}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Join a Shared Space in Lucento.');
    await expect(openButton(page)).toHaveAttribute('href', intent(CODE));
    await expect(openButton(page)).toBeInViewport();
    await expect(elsewhere(page)).toBeHidden();
    await expect(missing(page)).toBeHidden();
    await expectPlay(page);
    await expect(page.getByRole('heading', { level: 2, name: 'How to join' })).toBeVisible();
    await expect(page.locator('.steps > li')).toHaveCount(3);
    await expect(page.locator('.steps')).toContainText('Nothing is shared until the person who invited you lets you in.');
    // The code stays in the fragment: the page never moves it into the address's query string.
    expect(page.url()).toMatch(new RegExp(`/join#${CODE}$`));
    expect(errors).toEqual([]);
    await context.close();
  });

  test('a new invitation opened in the same tab updates the button; the skip link leaves it alone', async ({ browser }) => {
    const context = await phone(browser);
    const page = await context.newPage();
    await page.goto(`/join#${CODE}`);
    await expect(openButton(page)).toHaveAttribute('href', intent(CODE));
    await page.evaluate((code) => (location.hash = code), OTHER);
    await expect(openButton(page)).toHaveAttribute('href', intent(OTHER));
    await page.evaluate(() => (location.hash = 'main'));
    await expect(page).toHaveURL(/#main$/);
    await expect(openButton(page)).toHaveAttribute('href', intent(OTHER));
    await expect(openButton(page)).toHaveCount(1);
    await expect(missing(page)).toBeHidden();
    await context.close();
  });

  test('on Android without a valid code there is no button, and the page says the code is missing', async ({ browser }) => {
    const context = await phone(browser);
    const page = await context.newPage();
    for (const hash of ['', '#', '#main', '#short-code', `#${CODE};component=x`, `#${'a'.repeat(65)}`, `#${CODE}%20`]) {
      await page.goto('about:blank');
      await page.goto(`/join${hash}`);
      await expect(missing(page), hash).toBeVisible();
      await expect(openButton(page), hash).toHaveCount(0);
      await expect(elsewhere(page), hash).toBeHidden();
      await expectPlay(page);
    }
    await context.close();
  });

  test('on a computer or an iPhone there is no button: Lucento is an Android app', async ({ browser, page }) => {
    const errors = collectErrors(page);
    await page.goto(`/join#${CODE}`);
    await expect(elsewhere(page)).toBeVisible();
    await expect(elsewhere(page)).toHaveText(/Lucento is an Android app.*on the Android phone you’ll use\./s);
    await expect(openButton(page)).toHaveCount(0);
    await expect(page.locator('a[href^="intent:"]')).toHaveCount(0);
    await expect(missing(page)).toBeHidden();
    await expectPlay(page);
    expect(errors).toEqual([]);

    const context = await phone(browser, IPHONE);
    const iphone = await context.newPage();
    await iphone.goto(`/join#${CODE}`);
    await expect(elsewhere(iphone)).toBeVisible();
    await expect(openButton(iphone)).toHaveCount(0);
    await context.close();
  });

  test('without JavaScript it still explains, with no button and no notes', async ({ browser }) => {
    const context = await phone(browser, ANDROID, false);
    const page = await context.newPage();
    await page.goto(`/join#${CODE}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.steps > li')).toHaveCount(3);
    await expect(openButton(page)).toHaveCount(0);
    await expect(elsewhere(page)).toBeHidden();
    await expect(missing(page)).toBeHidden();
    await expectPlay(page);
    await context.close();
  });

  test('stays out of search, and its privacy line links the policy', async ({ page }) => {
    await page.goto('/join');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page).toHaveTitle('Join a Shared Space in Lucento');
    await expect(page.locator('.join-private')).toContainText('This page doesn’t send your invitation code anywhere.');
    await expect(page.locator('.join-private').getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
  });

  test('targets are 48 px or more, nothing animates, and nothing scrolls sideways at 320 px with text at 200%', async ({ browser }) => {
    for (const width of [320, 360]) {
      const context = await browser.newContext({ userAgent: ANDROID, viewport: { width, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(`/join#${CODE}`);
      await expect(openButton(page)).toBeVisible();
      for (const size of ['100%', '200%']) {
        await page.evaluate((value) => (document.documentElement.style.fontSize = value), size);
        await page.evaluate(() => document.fonts.ready);
        const report = await page.evaluate(() => {
          const section = document.querySelector('.join')!.getBoundingClientRect();
          const targets = [...document.querySelectorAll<HTMLElement>('.join a, .join button')].map((el) => {
            const r = el.getBoundingClientRect();
            return { name: el.textContent!.trim(), height: Math.round(r.height), inside: r.left >= section.left - 1 && r.right <= section.right + 1 };
          });
          return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, targets };
        });
        expect(report.overflow, `${width}px, text ${size}`).toBeLessThanOrEqual(1);
        expect(report.targets.length).toBeGreaterThanOrEqual(2);
        for (const target of report.targets) {
          expect(target.height, `${target.name} at ${width}px, text ${size}`).toBeGreaterThanOrEqual(48);
          expect(target.inside, `${target.name} at ${width}px, text ${size}`).toBe(true);
        }
      }
      const moving = await page.evaluate(() => document.getAnimations().length);
      expect(moving).toBe(0);
      await context.close();
    }
  });
});
