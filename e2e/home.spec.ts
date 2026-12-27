import { readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { faq, foreignWallets, looks, netWorthWithForeign, screens } from '../src/data/content';
import { compareGroups, planCards } from '../src/data/plans';
import { guides, tools } from '../src/data/guides';

// The one-page site (2026-11-08). Screens and figures are the app's own (src/data/content.ts names the sources);
// negative amounts carry U+2212, never a hyphen.
const MINUS = '−';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Things that must stay inside their own section (owner review, 2026-11-08: "images overflow to some sections"):
 * every phone, card and drawing, both ways (the hero's cropped phones are checked as their stage). Dialogs are
 * checked while open, against the dialog's own box.
 */
const spills = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ')[0]}`;
    const check = (box: DOMRect, el: Element, label: string, sideways: boolean) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const across = sideways;
      if (r.top < box.top - 1 || r.bottom > box.bottom + 1 || (across && (r.left < box.left - 1 || r.right > box.right + 1))) {
        out.push(`${label}: ${name(el)} ${Math.round(r.top)}–${Math.round(r.bottom)} / ${Math.round(r.left)}–${Math.round(r.right)} outside ${Math.round(box.top)}–${Math.round(box.bottom)} / ${Math.round(box.left)}–${Math.round(box.right)}`);
      }
    };
    const open = document.querySelector('dialog.sheet[open]');
    if (open) {
      const box = open.getBoundingClientRect();
      const body = open.querySelector('.sheet-body')!;
      // inside a dialog, content scrolls vertically, so only the sides are checked
      open.querySelectorAll('.device, svg, table, .fx-ledger, .lanes').forEach((el) => {
        // The composer replica clips its own off-screen panes (the Transactions screen waiting to slide in).
        if (el.closest('.sim')) return;
        const r = el.getBoundingClientRect();
        if (r.width && (r.left < box.left - 1 || r.right > box.right + 1)) out.push(`${open.id}: ${name(el)} ${Math.round(r.left)}–${Math.round(r.right)} outside ${Math.round(box.left)}–${Math.round(box.right)}`);
      });
      if (body.scrollWidth > body.clientWidth + 1) out.push(`${open.id}: scrolls sideways`);
      return out;
    }
    document.querySelectorAll('main > section').forEach((section) => {
      const box = section.getBoundingClientRect();
      // The hero's phones are cropped by their stage on purpose; the stage itself must stay inside the hero.
      section.querySelectorAll('.stage, .device, .fcard, .type-demo, .plan').forEach((el) => {
        if (!el.closest('dialog') && !el.closest('.stage-layer')) check(box, el, section.id || name(section), true);
      });
    });
    document.querySelectorAll('.fcard').forEach((card) => {
      const box = card.getBoundingClientRect();
      card.querySelectorAll('.ficon, .fcard-title, .fcard-line, .fcard-go').forEach((el) => check(box, el, card.parentElement!.id, true));
    });
    return out;
  });

const scrollThrough = async (page: Page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    window.scrollTo(0, 0);
  });
};

const visibleVariant = (page: Page) =>
  page.locator('.studio-stage picture').evaluateAll((nodes) =>
    nodes.filter((n) => getComputedStyle(n).display !== 'none').map((n) => (n as HTMLElement).dataset.v),
  );

test.describe('homepage', () => {
  test('loads quietly, and every section the navigation names exists', async ({ page }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Everything about your money, in one clear view.');
    await expect(page.locator('#how')).toHaveCount(0);
    for (const id of ['features', 'record', 'themes', 'pricing', 'faq', 'multicurrency', 'shared', 'privacy']) {
      await expect(page.locator(`#${id}`), id).toHaveCount(1);
    }
    // Owner review 3: currencies and Shared are features, so the navigation names only the sections.
    await expect(page.locator('.nav a')).toHaveText(['Themes', 'Features', 'Pricing', 'FAQ']);
    await expect(page.locator('section#privacy')).toHaveCount(0);
    await page.locator('.nav').getByRole('link', { name: 'Pricing' }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Free to start. Pro when you want more.' })).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test('tablets get the section links and the Play button; only phones get the menu', async ({ page }) => {
    // 720 px is a foldable held upright, 820 an iPad held upright (critic 2026-11-08: the links fit there).
    for (const width of [720, 820]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(page.locator('.nav'), `${width}`).toBeVisible();
      await expect(page.locator('.header-cta'), `${width}`).toBeVisible();
      await expect(page.locator('.menu'), `${width}`).toBeHidden();
      const [lastLink, button] = await page.evaluate(() => [
        document.querySelectorAll('.nav a')[3].getBoundingClientRect().right,
        document.querySelector('.header-cta')!.getBoundingClientRect().left,
      ]);
      expect(button - lastLink, `${width}: room before the Play button`).toBeGreaterThanOrEqual(24);
      expect(await overflow(page), `${width}`).toBeLessThanOrEqual(1);
    }
    await page.setViewportSize({ width: 719, height: 900 });
    await expect(page.locator('.menu')).toBeVisible();
    await expect(page.locator('.nav')).toBeHidden();
  });

  test('the hero stage shows the Dashboard in focus, Budget and Wallets beside it, and no more', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const stage = page.locator('[data-stage]');
    const centre = stage.locator('.sp-centre img');
    await expect(centre).toHaveAttribute('alt', screens.find((s) => s.id === 'dashboard')!.alt);
    await expect(centre).toHaveAttribute('src', /s-dashboard/);
    await expect(centre).toBeInViewport();
    // Sharp: no blur on the Dashboard or its two companions; the peripheral pair is out of focus and silent.
    for (const sel of ['.sp-centre', '.sp-side.is-left', '.sp-side.is-right']) {
      expect(await stage.locator(sel).evaluate((el) => getComputedStyle(el).filter), sel).toBe('none');
    }
    await expect(stage.locator('.sp-side.is-left img')).toHaveAttribute('src', /s-budget/);
    await expect(stage.locator('.sp-side.is-right img')).toHaveAttribute('src', /s-wallets/);
    for (const far of await stage.locator('.sp-far').all()) {
      await expect(far).toHaveAttribute('aria-hidden', 'true');
      expect(await far.evaluate((el) => getComputedStyle(el).filter)).toContain('blur');
    }
    // Five phones at most, and no tabs, arrows or captions that enumerate the app.
    await expect(stage.locator('.device')).toHaveCount(5);
    await expect(page.locator('.hero [data-tab], .hero [data-prev], .hero [data-next]')).toHaveCount(0);
    // The supporting phones are cropped: about two thirds of each is on show.
    await page.waitForTimeout(1600); // after the entrance
    const shown = await stage.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const centre = el.querySelector('.sp-centre .device')!.getBoundingClientRect();
      return [...el.querySelectorAll('.sp-side .device')].map((d) => {
        const r = d.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left)) - Math.max(0, Math.min(r.right, centre.right) - Math.max(r.left, centre.left));
        const h = Math.max(0, Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top));
        return (w * h) / (r.width * r.height);
      });
    });
    for (const share of shown) {
      expect(share).toBeGreaterThan(0.55);
      expect(share).toBeLessThan(0.75);
    }
  });

  test('on a phone the hero leads with the Dashboard and stays short', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.sp-centre .device')).toBeVisible();
    await expect(page.locator('.sp-far').first()).toBeHidden();
    const [hero, cta] = await page.evaluate(() => [
      document.querySelector('.hero')!.getBoundingClientRect().height,
      document.querySelector('.hero .play')!.getBoundingClientRect().bottom,
    ]);
    expect(cta).toBeLessThan(844); // the call to action is on the first screen
    expect(hero).toBeLessThan(844 * 1.35);
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });

  test('screens kept back from the site are not published anywhere on it', async ({ page, request }) => {
    await page.goto('/');
    const html = await page.content();
    for (const file of ['s-ask', 's-scheduled', 'f-card', 'f-report', 'f-presets', 'f-composer', 'f-categories', 'mc-usd']) {
      expect(html, file).not.toContain(`/screens/${file}-`);
      expect((await request.get(`/screens/${file}-560.webp`)).status(), file).toBe(404);
    }
    for (const file of ['f-shown-720.webp', 'f-hidden-720.webp']) expect((await request.get(`/screens/${file}`)).status(), file).toBe(404);
    // And nothing else: every file in public/screens is one the site shows (principle 13), so a dialog screen has no
    // 720 px file and no unused capture is published. The guides (2026-12-06) show screens too.
    let shown = html;
    for (const link of [...guides, ...tools]) {
      await page.goto(link.href);
      shown += await page.content();
    }
    const unused = readdirSync(new URL('../public/screens/', import.meta.url)).filter((file) => !shown.includes(`/screens/${file}`));
    expect(unused).toEqual([]);
    await expect(page.locator('.matrix')).toHaveCount(0);
  });

  test('no feature dialog shows a screen flat and whole', async ({ page }) => {
    await page.goto('/');
    // Screenshots only: the composer replica (Type your way) is a working copy of the app, not a capture.
    const phones = page.locator('dialog .device:not(.type-phone .device)');
    expect(await phones.count()).toBeGreaterThan(5);
    for (const phone of await phones.all()) {
      await expect(phone).toHaveClass(/is-(window|focus|angle|lift)/);
      // Dialog screens stop at 560 px files: less detail to trace.
      expect(await phone.locator('img').first().getAttribute('srcset')).not.toContain('-720.');
    }
    await expect(page.locator('#themes .device')).toHaveClass(/is-angle/);
    // The screens are dark, so every phone frame is light (owner review 3).
    const frames = await page.locator('.device').evaluateAll((els) => els.map((el) => {
      const [r, g, b] = getComputedStyle(el).backgroundColor.match(/\d+/g)!.map(Number);
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    }));
    for (const lum of frames) expect(lum).toBeGreaterThan(0.8);
    await expect(page.locator('footer')).toContainText('App screens © Lucento');
    // The closing band's buttons keep clear of the footer (owner, 2026-11-08).
    const gap = await page.evaluate(() => {
      const band = document.querySelector('.finale')!.getBoundingClientRect();
      const play = document.querySelector('.finale .play')!.getBoundingClientRect();
      return band.bottom - play.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(96);
  });

  test('every phone uses the one template, with a mock status bar', async ({ page }) => {
    await page.goto('/');
    // One read, so the carousel's loop copies (added after load) can't arrive in between.
    const [devices, bars] = await page.evaluate(() => [
      document.querySelectorAll('main .device').length,
      document.querySelectorAll('main .device .statusbar').length,
    ]);
    expect(devices).toBeGreaterThan(10);
    expect(bars).toBe(devices);
    const time = await page.locator('main .device .statusbar .sb-time').first().evaluate((el) => getComputedStyle(el, '::before').content);
    expect(time).toBe('"9:41"');
  });

  test('the theme switcher shows the real Wallets screen in each theme and mode', async ({ page }) => {
    await page.goto('/');
    const studio = page.locator('#themes');
    await studio.scrollIntoViewIfNeeded();
    expect(await visibleVariant(page)).toEqual(['sunrise-light']);
    await studio.locator('label.look', { hasText: 'Grove' }).click();
    expect(await visibleVariant(page)).toEqual(['grove-light']);
    await studio.locator('label.mode', { hasText: 'Dark' }).click();
    expect(await visibleVariant(page)).toEqual(['grove-dark']);
    const groveDark = looks.find((l) => l.id === 'grove')!.modes.find((m) => m.mode === 'dark')!;
    const hex = groveDark.bg.slice(1);
    const expected = `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`;
    await expect.poll(() => studio.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(expected);
    // Midnight is always dark, whatever the mode says.
    await studio.locator('label.look', { hasText: 'Midnight' }).click();
    expect(await visibleVariant(page)).toEqual(['midnight-dark']);
    await expect(studio.locator('.mode-note')).toBeVisible();
    // The chosen screen loads.
    await expect
      .poll(() => studio.locator('[data-v="midnight-dark"] img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  });

  test('security and privacy opens as a feature: hide amounts swaps to the app’s own hidden view', async ({ page }) => {
    await page.goto('/');
    await page.locator('#privacy .fcard-link').click();
    const sheet = page.locator('dialog#about-privacy');
    await expect(sheet).toBeVisible();
    // Every send path from the policy's short version is still listed, with the link to the policy. Online voice joined
    // with lucento-android 0.5.8 (the app's Privacy Policy 2026-11-14); AI answers and Smarter reading became separate
    // rows when AI answers turned on by default, confirmed once (Privacy Policy 2026-11-17). Scanning joined with
    // lucento-android 0.5.16 (Privacy Policy 2026-11-23: ML Kit's and the document scanner's diagnostics); the code scanner
    // (Lucento Shared invite codes, Privacy Policy 2026-11-30) joined that row.
    await expect(sheet.locator('.ledger > div')).toHaveCount(11);
    await expect(sheet.locator('.ledger')).toContainText('never the images or the text');
    await expect(sheet.locator('.ledger')).toContainText('Online voice');
    await expect(sheet.locator('.ledger')).toContainText('Nothing is sent until you confirm your first question');
    await expect(sheet.locator('.ledger')).toContainText('Pro, off until you turn it on');
    await expect(sheet.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('href', '/privacy');
    const toggle = page.getByRole('switch', { name: 'Hide amounts' });
    const shown = page.locator('.reveal-toggle picture.is-shown');
    const hidden = page.locator('.reveal-toggle picture.is-hidden-view');
    await toggle.scrollIntoViewIfNeeded();
    await expect(shown).toBeVisible();
    await expect(hidden).toBeHidden();
    await toggle.check();
    await expect(shown).toBeHidden();
    await expect(hidden).toBeVisible();
  });

  test('type your way: send, give the shampoo a category, save, and Transactions adds up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Owner review 3: Type your way is a feature card; the working replica opens in its dialog.
    await page.locator('#record .fcard-link').click();
    await expect(page.locator('dialog#about-record')).toBeVisible();
    const demo = page.locator('dialog#about-record [data-type-demo]');
    const sim = demo.locator('[data-sim]');
    await expect(sim.locator('.sim-typed')).toHaveText('Lunch 250Groceries 1,200Shampoo 180');
    await demo.getByRole('button', { name: 'Send it' }).click();
    await expect(sim.locator('.sim-reply-line .when-open')).toHaveText('Here are 3 transactions — 1 needs a look:');
    // The button that was pressed goes away; focus moves on to the next thing to do.
    await expect(demo.locator('.demo-cat').first()).toBeFocused();
    await expect(sim.locator('.sim-bar-title .when-open')).toBeVisible();
    await expect(sim.locator('.sim-bar-title .when-open')).toHaveText('1 transaction is incomplete');
    const shownTotals = () => sim.locator('.sim-bar small').evaluate((el) => (el as HTMLElement).innerText);
    await expect.poll(shownTotals).toBe(`Expenses ${MINUS}₱1,450.00`);
    await expect(sim.locator('.sim-save')).toBeDisabled();
    await expect.poll(() => sim.locator('.sim-save').evaluate((el) => (el as HTMLElement).innerText)).toBe('Fix 1 highlighted to save');
    // The phone's own category menu
    await sim.getByRole('button', { name: 'Choose category' }).click();
    await sim.getByRole('menuitem', { name: 'Personal care' }).click();
    await expect(sim.locator('.sim-bar-title .when-ready')).toBeVisible();
    await expect(sim.locator('.sim-bar-title .when-ready')).toHaveText('3 transactions ready');
    await expect.poll(shownTotals).toBe(`Expenses ${MINUS}₱1,630.00`);
    await expect(demo.locator('.demo-cat[data-cat="personal"]')).toHaveAttribute('aria-pressed', 'true');
    await demo.locator('.demo-action[data-act="save"]').click();
    await expect(demo).toHaveAttribute('data-state', 'saved');
    const list = sim.locator('[data-screen="list"]');
    await expect(list).not.toHaveAttribute('aria-hidden', 'true');
    await expect(list.locator('.sim-snack')).toHaveText('3 transactions saved');
    // The demo month (10 transactions, expenses −₱7,979.90) with the three rows added.
    await expect(list.locator('.sim-count')).toContainText('13 transactions');
    await expect(list.locator('.sim-sums')).toContainText(`${MINUS}₱9,609.90`);
    await expect(list.locator('.sim-sums')).toContainText('+₱32,390.10');
    await expect(list.locator('.sim-dayhead')).toContainText(`${MINUS}₱3,995.90`);
    await expect(demo.locator('[data-say]')).toContainText('Transactions now shows 13 this month');
    await expect(list.locator('.sim-tx').first()).toContainText('Shampoo');
    await expect(list.locator('.sim-tx').first()).toContainText('Personal care');
    // And again, from the start.
    await demo.getByRole('button', { name: 'Try it again' }).click();
    await expect(demo).toHaveAttribute('data-state', 'ready');
    await expect(list.locator('.sim-count')).toContainText('10 transactions');
    await expect(demo.getByRole('button', { name: 'Send it' })).toBeFocused();
  });

  test('type your way: Escape closes the category menu, not the dialog around it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('#record .fcard-link').click();
    const dialog = page.locator('dialog#about-record');
    await expect(dialog).toBeVisible();
    const demo = dialog.locator('[data-type-demo]');
    const sim = demo.locator('[data-sim]');
    await demo.getByRole('button', { name: 'Send it' }).click();
    await expect(sim.locator('.sim-bar-title .when-open')).toBeVisible();
    const chooser = sim.getByRole('button', { name: 'Choose category' });
    await chooser.click();
    await expect(chooser).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(chooser).toHaveAttribute('aria-expanded', 'false');
    await expect(chooser).toBeFocused();
    // A second Escape, with the menu closed, closes the dialog as usual.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('each feature card opens its details in a dialog that closes and returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto('/');
    const links = page.locator('.fcard-link');
    await expect(links).toHaveCount(12);
    // Identical cards, one line each: icon, name and a single line; the details only on click (owner review 3).
    const boxes = await page.locator('.fcard').evaluateAll((cards) => cards.map((c) => {
      const r = c.getBoundingClientRect();
      const line = c.querySelector('.fcard-line')!;
      return { w: Math.round(r.width), h: Math.round(r.height), lines: Math.round(line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight)), icon: !!c.querySelector('.ficon svg') };
    }));
    expect(new Set(boxes.map((b) => `${b.w}x${b.h}`)).size).toBe(1);
    for (const b of boxes) expect(b).toMatchObject({ lines: 1, icon: true });
    await expect(page.locator('.fcard img, .fcard .device, .fcard .ticks')).toHaveCount(0);
    for (const link of await links.all()) {
      const id = (await link.getAttribute('data-dialog'))!;
      const dialog = page.locator(`dialog#${id}`);
      await link.scrollIntoViewIfNeeded();
      await link.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { level: 2 })).toBeVisible();
      await page.waitForTimeout(350);
      expect(await spills(page), id).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(link).toBeFocused();
    }
    // The close button and a click on the backdrop close it too.
    await links.first().click();
    await page.getByRole('button', { name: /^Close / }).first().click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await links.first().click();
    await page.mouse.click(8, 8);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('section heads below the first screen ease in once, and nothing in the hero waits', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    expect(await page.locator('.rv').count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.rv:not(.section-head)')).toHaveCount(0);
    await expect(page.locator('.hero .rv')).toHaveCount(0);
    const head = page.locator('#pricing .section-head');
    await head.scrollIntoViewIfNeeded();
    await expect.poll(() => head.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('the offline dialog points to every send path and the policy, and its link swaps dialogs', async ({ page }) => {
    await page.goto('/');
    await page.locator('#offline .fcard-link').click();
    const offline = page.locator('dialog#about-offline');
    await expect(offline).toContainText('billing component');
    // Every default path the policy names, scanning included (critic r1 P0-1): never a count that leaves one out.
    await expect(offline).toContainText('download the document scanner');
    await expect(offline).toContainText('ML Kit and the scanner may send Google technical diagnostics');
    await expect(offline).not.toContainText('two things');
    await expect(offline).toContainText('Crash reports, usage counts and online voice stay off');
    await expect(offline.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('href', '/privacy');
    await offline.getByRole('link', { name: 'What leaves your phone' }).click();
    await expect(page.locator('dialog#about-privacy')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(1);
  });

  test('on a phone the composer dialog scrolls its body, never its own box', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#record .fcard-link').click();
    const dialog = page.locator('dialog#about-record');
    await dialog.getByRole('button', { name: 'Send it' }).click();
    await page.waitForTimeout(1500);
    expect(await dialog.evaluate((d) => d.scrollTop)).toBe(0);
    await expect(dialog.getByRole('button', { name: /^Close / })).toBeInViewport({ ratio: 1 });
  });

  test('deep links open their dialog', async ({ page }) => {
    await page.goto('/#about-privacy');
    await expect(page.locator('dialog#about-privacy')).toBeVisible();
    await expect.poll(() => page.locator('dialog#about-privacy').evaluate((d) => d.matches(':modal'))).toBe(true);
    // Closing leaves no copy of it in the page, drops the hash and focuses the card that opens it.
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog#about-privacy')).toBeHidden();
    // The dialog's close event (which drops the hash) is dispatched as a task after the dialog hides: wait for it.
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    await expect(page.locator('#privacy .fcard-link')).toBeFocused();
  });

  test('a link to a dialog opens it', async ({ page }) => {
    await page.goto('/#about-shared');
    await expect(page.locator('dialog#about-shared')).toBeVisible();
    await expect.poll(() => page.locator('dialog#about-shared').evaluate((d) => d.matches(':modal'))).toBe(true);
    await expect(page.locator('dialog#about-shared .ticks')).toBeVisible();
  });

  test('multicurrency figures are the app’s conversions and add up', async ({ page }) => {
    await page.goto('/');
    const rows = page.locator('.fx-ledger li');
    // The three foreign wallets, then the peso rest, so the visible rows add up to the total (critic r3 P1-1).
    await expect(rows).toHaveCount(foreignWallets.length + 1);
    await expect(rows.nth(3)).toContainText('Peso wallets, cards and loans');
    await expect(rows.nth(3)).toContainText('₱232,350.10');
    await expect(rows.nth(0)).toContainText('$1,850.00');
    await expect(rows.nth(0)).toContainText('₱106,930.00');
    await expect(rows.nth(1)).toContainText('₱66,108.00');
    await expect(rows.nth(2)).toContainText('¥60,000');
    await expect(rows.nth(2)).toContainText('₱22,950.00');
    // The demo month's net worth (₱232,350.10) plus the three conversions, as mc-home and mc-rows show it.
    expect(23_235_010 + foreignWallets.reduce((sum, w) => sum + w.pesoMinor, 0)).toBe(netWorthWithForeign);
    await expect(page.locator('.fx-total b')).toHaveText('₱428,338.10');
    // Signed amounts use U+2212.
    const money = await page.locator('.money').allTextContents();
    expect(money.some((t) => t.startsWith(MINUS))).toBe(true);
    for (const text of money) expect(text, text).not.toContain('-');
  });

  test('pricing shows every plan and names every comparison cell', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.plan h3')).toHaveText(planCards.map((p) => p.name));
    // Pro opens on yearly billing, with its saving; monthly is one tap away.
    const pro = page.locator('.plan-pro');
    await pro.scrollIntoViewIfNeeded();
    await expect(pro.getByRole('radio', { name: /Yearly/ })).toBeChecked();
    await expect(pro.locator('.price-yearly')).toBeVisible();
    await expect(pro.locator('.price-yearly .plan-price')).toHaveText(/₱1,190\s*a year/);
    await expect(pro.locator('.save-pill')).toHaveText('Save 33%');
    await expect(pro.locator('.price-yearly .saving')).toHaveText('₱598 less than paying monthly for a year');
    await pro.locator('label', { hasText: 'Monthly' }).click();
    await expect(pro.locator('.price-monthly .plan-price')).toHaveText(/₱149\s*a month/);
    await expect(pro.locator('.price-yearly')).toBeHidden();
    await expect(page.locator('.plan-lifetime .plan-price')).toHaveText(/₱2,490\s*once/);
    // Nothing promises a free plan without ads (owner, 2026-11-08: ads may come to Free).
    await expect(page.locator('main')).not.toContainText(/no ads/i);
    // The comparison opens in a dialog, not inline.
    const compare = page.locator('dialog#compare');
    await expect(compare).toBeHidden();
    await page.getByRole('link', { name: 'Compare the plans' }).first().click();
    await expect(compare).toBeVisible();
    await expect(compare.locator('tbody tr:not(:has(th[scope="rowgroup"]))')).toHaveCount(compareGroups.reduce((n, g) => n + g.rows.length, 0));
    await page.keyboard.press('Escape');
    await expect(compare).toBeHidden();
    const marks = page.locator('.compare td.yes, .compare td.no');
    expect(await marks.count()).toBeGreaterThan(10);
    for (const cell of await marks.all()) {
      await expect(cell.locator('.sr-only')).toHaveText(/^(Included|Not included)$/);
    }
    await expect(page.locator('#pricing')).toContainText('Up to 3');
    await expect(page.locator('#pricing')).toContainText('45 a month');
  });

  test('the copy follows app 0.5.8: free net-worth history, Android-only Shared, sign-out keeps phone-only records', async ({ page }) => {
    await page.goto('/');
    // Tester round 3 removed the Pro "what your net worth is made of" view from Insights (it lives on Wallets now).
    await expect(page.locator('main')).not.toContainText(/net worth is made of|net worth make-up/);
    await page.getByRole('link', { name: 'Compare the plans' }).first().click();
    const row = page.locator('dialog#compare tr', { hasText: 'Where your money went and net worth over time' });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Last 3 months');
    await page.keyboard.press('Escape');
    await expect(page.locator('#shared .fcard-line')).toHaveText('One budget, two Android phones.');
    await expect(page.locator('#faq')).toContainText('records that were only ever on that phone can stay there');
    await expect(page.locator('#faq')).toContainText('Quick add widget');
  });

  test('tablets and foldables: three real screens, honest captions, and the foldable opens once as it arrives', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const band = page.locator('#tablets');
    // It sits between Features and Pricing.
    const order = await page.evaluate(() => [...document.querySelectorAll('main > section[id]')].map((s) => s.id));
    expect(order.indexOf('tablets')).toBe(order.indexOf('features') + 1);
    expect(order.indexOf('pricing')).toBe(order.indexOf('tablets') + 1);
    await expect(band.getByRole('heading', { level: 2 })).toHaveText('On a bigger screen, two views side by side.');
    // A Galaxy Z Fold held upright keeps one pane, so the claim is "held in landscape" (lucento-android WW-5); a flip
    // phone opened sideways keeps the phone layout, so it names foldables that open like a book.
    await expect(band.locator('.lede')).toContainText('a foldable that opens like a book, in landscape');
    await expect(band.locator('.lede')).not.toContainText('unfolded phone');
    // The budget year is Pro, so the tablet's caption says so (principle 14).
    await expect(band.locator('figcaption')).toHaveText(['Tablet, held in landscape (the budget year is Pro)', 'Foldable, unfolded in landscape', 'Folded: the phone app']);
    // Three described captures. The foldable's second half and the focus treatment's sharp copies repeat a described
    // file and stay silent.
    const alts = await band.locator('img').evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).alt));
    expect(alts.filter(Boolean)).toHaveLength(3);
    await expect(band.locator('picture:not(.ls-sharp):not(.shot-sharp) > img')).toHaveCount(4);
    await expect(band.locator('.device .statusbar')).toHaveCount(1);
    // Folded only while below the screen; open once it arrives.
    const fold = band.locator('[data-unfold]');
    await expect(fold).toHaveClass(/is-folded/);
    await fold.scrollIntoViewIfNeeded();
    await expect(fold).not.toHaveClass(/is-folded/);
    await expect.poll(() => fold.locator('.ls-half-r').evaluate((el) => getComputedStyle(el).transform), { timeout: 4000 }).toBe('none');
    // Each half shows its own half of one capture: the image is twice the half's width, and the right half's image
    // starts one half-width to the left, so "View wallet" fills the right half (critic r1: it was blank).
    for (const side of ['l', 'r']) {
      const [half, img] = await fold.locator(`.ls-half-${side}`).evaluate((el) => [el.getBoundingClientRect().toJSON(), el.querySelector('img')!.getBoundingClientRect().toJSON()]);
      expect(img.width, side).toBeCloseTo(2 * half.width, 0);
      expect(img.x, side).toBeCloseTo(side === 'l' ? half.x : half.x - half.width, 0);
    }
    for (const img of await band.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('tablets and foldables: without JavaScript, or with reduced motion, the foldable is simply open', async ({ browser }) => {
    for (const options of [{ javaScriptEnabled: false }, { reducedMotion: 'reduce' as const }]) {
      const context = await browser.newContext({ ...options, viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await page.goto('/');
      const half = page.locator('#tablets .ls-half-r');
      await expect(page.locator('#tablets [data-unfold]')).not.toHaveClass(/is-folded/);
      expect(await half.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
      await context.close();
    }
  });

  test('tablets and foldables: like every phone screen, none is flat and whole, and no file is larger than needed', async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const band = page.locator('#tablets');
    // Principle 13 (owner, 2026-11-27): the whole screen soft, one region per pane sharp. It's a lighter focus than the
    // dialogs' (1.5 px against 3 px), so the layout reads.
    for (const scope of ['.ls-tablet', '.ls-half-l', '.ls-half-r', '.ls-phone']) {
      const base = band.locator(`${scope} :is(.ls-shot, .shot) > picture:first-child img`);
      expect(await base.evaluate((el) => getComputedStyle(el).filter), scope).toContain('blur(1.5px)');
    }
    // What makes the layout legible stays sharp (owner, 27 Nov): the navigation, each pane's header, and one story region
    // per pane. Each foldable half draws only the regions that reach into it.
    const regions = (scope: string) =>
      band.locator(scope).evaluateAll((els) =>
        els.map((el) => Object.fromEntries(['x', 'y', 'w', 'h'].map((k) => [k, Number.parseFloat((el as HTMLElement).style.getPropertyValue(`--${k}`))]))),
      );
    for (const [scope, count] of [['.ls-tablet', 5], ['.ls-half-l', 3], ['.ls-half-r', 4]] as const) {
      const sharp = band.locator(`${scope} .ls-sharp`);
      await expect(sharp, scope).toHaveCount(count);
      for (const copy of await sharp.all()) {
        expect(await copy.evaluate((el) => getComputedStyle(el).clipPath), scope).toContain('inset(');
        await expect(copy.locator('img')).toHaveAttribute('alt', '');
      }
    }
    for (const scope of ['.ls-tablet', '.ls-fold']) {
      const r = await regions(`${scope} .ls-sharp`);
      expect(r.some((b) => b.x < 0.01 && b.h > 0.9), `${scope}: the rail`).toBe(true);
      expect(new Set(r.filter((b) => b.y <= 0.03 && b.h < 0.2).map((b) => b.x)).size, `${scope}: both headers`).toBe(2);
    }
    await expect(band.locator('.ls-phone .device')).toHaveClass(/is-focus/);
    const phone = await regions('.ls-phone .shot-sharp');
    expect(phone.some((b) => b.y <= 0.03), 'the phone: its header').toBe(true);
    expect(phone.some((b) => b.y >= 0.85 && b.w > 0.9), 'the phone: its dock').toBe(true);
    // Files stop at about twice the largest width each device is shown at: tablet 600 px, foldable 420, phone 160 (560
    // files, the dialogs' cap).
    const largest = (scope: string) =>
      band.locator(`${scope} source, ${scope} img`).evaluateAll((els) =>
        Math.max(...els.flatMap((el) => (el.getAttribute('srcset') ?? '').split(',').map((part) => Number.parseInt(part.trim().split(/\s+/)[1] ?? '', 10) || 0))),
      );
    expect(await largest('.ls-tablet')).toBe(1200);
    expect(await largest('.ls-fold')).toBe(840);
    expect(await largest('.ls-phone')).toBe(560);
    expect((await request.get('/screens/l-fold-wallets-1000.webp')).status()).toBe(404);
  });

  test('the FAQ opens, and its structured data matches it', async ({ page }) => {
    await page.goto('/');
    const first = page.locator('.faq details').first();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('p')).toBeVisible();
    const total = faq.reduce((n, g) => n + g.items.length, 0);
    await expect(page.locator('.faq details')).toHaveCount(total);
    const data = await page.locator('script[type="application/ld+json"]').allTextContents();
    const parsed = data.map((d) => JSON.parse(d));
    const faqPage = parsed.find((d) => d['@type'] === 'FAQPage');
    expect(faqPage.mainEntity).toHaveLength(total);
    expect(parsed.find((d) => d['@type'] === 'SoftwareApplication')?.name).toBe('Lucento');
  });

  test('no sideways scrolling on small phones, even with text at 200%', async ({ page }) => {
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/');
      for (const size of ['100%', '200%']) {
        await page.evaluate((value) => {
          document.documentElement.style.fontSize = value;
        }, size);
        await page.evaluate(() => document.fonts.ready);
        expect(await overflow(page), `${width}px, text ${size}`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('nothing spills out of its section, card or dialog', async ({ page }) => {
    for (const [width, height] of [[360, 760], [768, 1000], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await scrollThrough(page);
      expect(await spills(page), `${width}px`).toEqual([]);
    }
    // Dialogs on a phone
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto('/');
    for (const id of ['about-multicurrency', 'about-shared', 'about-intelligence', 'about-goals', 'about-offline', 'compare']) {
      await page.evaluate((d) => (document.getElementById(d) as HTMLDialogElement).showModal(), id);
      await page.waitForTimeout(300);
      expect(await spills(page), `${id} at 360px`).toEqual([]);
      await page.keyboard.press('Escape');
    }
  });

  test('the first Tab reaches the skip link, which moves to the content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('without JavaScript the page still reads, and themes still switch', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.sp-centre img')).toBeVisible();
    await page.locator('#themes label.look', { hasText: 'Aurora' }).click();
    expect(await visibleVariant(page)).toEqual(['aurora-light']);
    expect(await overflow(page)).toBeLessThanOrEqual(1);
    // A card's details are a link: without the dialog script it shows the details in place.
    await page.locator('#wallets .fcard-link').click();
    await expect(page.locator('#about-wallets')).toBeVisible();
    await context.close();
  });

  test('reduced motion: nothing on the page animates', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.mouse.wheel(0, 3000);
    // Try the composer too: its steps must not animate either.
    await page.locator('#record .fcard-link').click();
    await page.locator('[data-type-demo]').getByRole('button', { name: 'Send it' }).click();
    await page.waitForTimeout(400);
    const moving = await page.evaluate(() => {
      const main = document.querySelector('main');
      return document.getAnimations().filter((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        return target instanceof Element && !!main?.contains(target);
      }).length;
    });
    expect(moving).toBe(0);
  });

  test('desktop load barely shifts the hero', async ({ page }) => {
    await page.addInitScript(() => {
      const record = window as Window & { __cls?: number };
      record.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
          if (!shift.hadRecentInput) record.__cls = (record.__cls ?? 0) + shift.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const cls = await page.evaluate(() => (window as Window & { __cls?: number }).__cls ?? 0);
    expect(cls).toBeLessThan(0.05);
  });
});

test('nothing on the site promises no ads (owner, 2026-11-08: ads may come to Free)', async ({ page }) => {
  for (const path of ['/', '/privacy', '/terms']) {
    await page.goto(path);
    const text = (await page.locator('body').textContent()) ?? '';
    expect(text, path).not.toMatch(/no ads|ad-free|never shows ads|without ads/i);
  }
});

test('privacy, terms, deletion and confirmation pages respond', async ({ page }) => {
  for (const path of ['/privacy', '/terms', '/delete-account', '/auth/confirmed']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBeLessThan(400);
  }
});

test('privacy and terms hold the text of both apps, each at its own address', async ({ page }) => {
  for (const [path, android, iphone] of [
    ['/privacy', 'Google Play handles the payment.', 'Apple handles the payment.'],
    ['/terms', 'sold through Google Play', 'sold through Apple’s App Store'],
  ]) {
    await page.goto(path);
    await expect(page.getByText(android)).toHaveCount(1);
    await expect(page.getByText(iphone)).toHaveCount(1);
    const ids = await page.locator('article [id]').evaluateAll((all) => all.map((element) => element.id));
    expect(new Set(ids).size, path).toBe(ids.length);
    await page.getByRole('link', { name: 'iPhone, iPad and Apple Watch' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'iPhone, iPad and Apple Watch' })).toBeInViewport();
  }
});

test('old addresses lead to their new places', async ({ page }) => {
  for (const old of ['/how-to', '/demo']) {
    await page.goto(old);
    await expect(page).toHaveURL(/\/$/);
  }
  await page.goto('/pricing');
  await expect(page).toHaveURL(/\/#pricing$/);
});

test('an unknown address answers 404 with a way home', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  expect(await page.locator('a[href="/"]').count()).toBeGreaterThan(0);
});

test('the deletion page works without the app: steps, an email request, and what is kept', async ({ page }) => {
  await page.goto('/delete-account');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Delete your Lucento account');
  await expect(page.getByRole('link', { name: 'Email a deletion request' })).toHaveAttribute('href', /^mailto:lucentoapp@gmail\.com/);
  await expect(page.getByRole('heading', { name: 'What is kept, and for how long' })).toBeVisible();
  for (const phone of ['On Android', 'On iPhone']) await expect(page.getByRole('heading', { level: 3, name: phone })).toBeVisible();
  await expect(page.getByText('Delete my account…')).toBeVisible();
  await expect(page.getByText('App Store purchases and subscriptions.')).toBeVisible();
});
