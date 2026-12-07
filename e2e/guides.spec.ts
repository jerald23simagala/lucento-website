import { expect, test, type Page } from '@playwright/test';
import { guides, related, tools } from '../src/data/guides';

// The feature guides and free tools (owner, 2026-12-06). Figures come from the calculators' own code, which matches
// the app digit for digit (src/lib/loan.test.ts); here we check the pages wire it up and read well.
const pages = [...guides, ...tools];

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

test.describe('guides and tools', () => {
  test('every page has its own title, description, one headline, breadcrumb and questions', async ({ page }) => {
    const titles = new Set<string>();
    for (const link of pages) {
      const errors = collectErrors(page);
      await page.goto(link.href);
      const title = await page.title();
      expect(title, link.href).toMatch(/ \| Lucento$/);
      expect(title.length, `${link.href} title length`).toBeLessThanOrEqual(64);
      titles.add(title);
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      expect(description?.length ?? 0, `${link.href} description`).toBeGreaterThan(100);
      expect(description?.length ?? 0, `${link.href} description`).toBeLessThanOrEqual(170);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Lucento' })).toHaveAttribute('href', '/');

      const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((d) => JSON.parse(d));
      const crumbs = data.find((d) => d['@type'] === 'BreadcrumbList');
      expect(crumbs.itemListElement.at(-1).item).toMatch(new RegExp(`${link.href}$`));
      const faqPage = data.find((d) => d['@type'] === 'FAQPage');
      await expect(page.locator('.faq details')).toHaveCount(faqPage.mainEntity.length);
      expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(5);

      // "Keep reading" links its three closest pages (critic r2 P3-10); the footer lists them all and marks this one.
      const closest = related[link.href];
      expect(closest, link.href).toHaveLength(3);
      await expect(page.locator('.more-links a'), link.href).toHaveCount(3);
      for (const href of closest) await expect(page.locator(`.more-links a[href="${href}"]`), `${link.href} → ${href}`).toHaveCount(1);
      for (const any of pages) await expect(page.locator(`.site-footer a[href="${any.href}"]`)).toHaveCount(1);
      await expect(page.locator(`.site-footer a[href="${link.href}"]`)).toHaveAttribute('aria-current', 'page');
      // Never a "no ads" promise (PRODUCT.md), and signed amounts use U+2212.
      const text = (await page.locator('main').innerText()).toLowerCase();
      expect(text, link.href).not.toMatch(/no ads|ad-free|ads-free/);
      expect(text, link.href).not.toMatch(/-₱\d/);
      expect(text, link.href).not.toMatch(/two things reach the network/);
      expect(errors, link.href).toEqual([]);
    }
    expect(titles.size).toBe(pages.length);
    // Every page is someone's closest, so none is reachable only from the footer.
    const linked = new Set(Object.values(related).flat());
    for (const link of pages) expect(linked.has(link.href), link.href).toBe(true);
    expect(Object.keys(related).sort()).toEqual(pages.map((p) => p.href).sort());
  });

  test('the homepage dialogs link to their guides, and every link resolves', async ({ page, request }) => {
    await page.goto('/');
    const hrefs = await page.locator('.detail-links a').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.sort()).toEqual(['/bill-tracker/', '/budget-calculator/', '/loan-calculator/', '/loan-tracker/', '/multi-currency-budget-app/', '/offline-budget-app/', '/shared-budget-app/'].sort());
    for (const link of pages) expect((await request.get(link.href)).status(), link.href).toBe(200);
    // Scanning lives in the typing replica's "other ways in", which links its guide.
    await expect(page.locator('#about-record a[href="/receipt-scanner/"]')).toHaveCount(1);
  });

  test('every phone on a guide carries a treatment, never flat and whole', async ({ page }) => {
    for (const link of pages) {
      await page.goto(link.href);
      for (const phone of await page.locator('main .device').all()) {
        await expect(phone, link.href).toHaveClass(/is-(window|focus|angle|lift)/);
      }
    }
  });

  test('no sideways scrolling on small phones, even with text at 200%', async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 740 });
      for (const link of pages) {
        await page.goto(link.href);
        for (const size of ['100%', '200%']) {
          await page.evaluate((value) => {
            document.documentElement.style.fontSize = value;
          }, size);
          await page.evaluate(() => document.fonts.ready);
          expect(await overflow(page), `${link.href} at ${width}px, text ${size}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test('the loan calculator works out the payment, interest and schedule as you type', async ({ page }) => {
    await page.goto('/loan-calculator/');
    const result = page.locator('.calc-result');
    // The build-time example, shown before anything is typed.
    await expect(result.locator('[data-out="payment"]')).toHaveText('₱9,964.29');
    await expect(result.locator('[data-out="interest"]')).toHaveText('₱58,714.58');
    await expect(result.locator('[data-out="count"]')).toHaveText('36, the last ₱9,964.43');
    await expect(page.locator('[data-rows] tr')).toHaveCount(36);
    await expect(page.locator('[data-out="each"]')).toHaveText('Every payment is ₱9,964.29; the last is ₱9,964.43.');
    // Nothing is announced until the person changes something.
    await page.waitForTimeout(1000);
    await expect(result.locator('[data-status]')).toHaveText('');

    // ₱120,000 at 24% a year over 2 years: the app suggests ₱6,344.53 (Java BigDecimal vector).
    await page.getByLabel('Amount borrowed').fill('120,000');
    await page.getByLabel('Interest rate a year').fill('24');
    await page.getByLabel('Term', { exact: true }).fill('2');
    await page.getByLabel('Term in').selectOption('years');
    await expect(result.locator('[data-out="payment"]')).toHaveText('₱6,344.53');
    await expect(page.locator('[data-rows] tr')).toHaveCount(24);
    await expect(page.locator('[data-rows] tr').last().locator('td').last()).toHaveText('₱0.00');

    // No interest: the amount ÷ months, rounded up.
    await page.getByLabel('Interest rate a year').fill('0');
    await expect(result.locator('[data-out="payment"]')).toHaveText('₱5,000.00');
    await expect(result.locator('[data-out="interest"]')).toHaveText('₱0.00');

    // Yen have no decimals.
    await page.getByLabel('Currency').selectOption('JPY');
    await page.getByLabel('Amount borrowed').fill('1,000,000');
    await page.getByLabel('Interest rate a year').fill('3');
    await page.getByLabel('Term', { exact: true }).fill('10');
    await expect(result.locator('[data-out="payment"]')).toHaveText('¥9,656');

    // Mistakes are named at the field, and the old figures read as out of date.
    await page.getByLabel('Interest rate a year').fill('101');
    await expect(page.locator('#loan-rate-error')).toHaveText('The rate goes up to 100% a year.');
    await expect(page.getByLabel('Interest rate a year')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-loan-calc]')).toHaveClass(/is-stale/);
    await expect(result.locator('[data-out="error"]')).toBeVisible();
    await expect(result.locator('[data-out="payment"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(result.locator('[data-status]')).toHaveText('The rate goes up to 100% a year.');
    // The schedule is out of date too: struck, out of reach for screen readers and the keyboard, and it says so.
    const schedule = page.locator('details.schedule');
    await expect(schedule).toHaveClass(/is-stale/);
    expect(await schedule.locator('.table-scroll').evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    await expect(page.locator('[data-out="each"]')).toHaveText('These rows are out of date. Fix what’s marked above to update them.');
    await page.getByLabel('Interest rate a year').fill('3');
    await expect(page.locator('#loan-rate-error')).toBeHidden();
    await expect(page.locator('[data-loan-calc]')).not.toHaveClass(/is-stale/);
    await expect(result.locator('[data-out="payment"]')).not.toHaveAttribute('aria-hidden', 'true');
    await expect(schedule).not.toHaveClass(/is-stale/);
    expect(await schedule.locator('.table-scroll').evaluate((el) => (el as HTMLElement).inert)).toBe(false);
    await expect(page.locator('[data-out="each"]')).toHaveText(/^Every payment is ¥9,656/);

    // A minus is named, never dropped; letters ask for digits.
    await page.getByLabel('Amount borrowed').fill('-120,000');
    await expect(page.locator('#loan-amount-error')).toHaveText('Enter the amount without a minus sign.');
    await page.getByLabel('Amount borrowed').fill('abc');
    await expect(page.locator('#loan-amount-error')).toHaveText('Use digits only, in whole numbers, like 150,000.');
    await page.getByLabel('Amount borrowed').fill('5000.5');
    await expect(page.locator('#loan-amount-error')).toHaveText('JPY has no decimals. Use whole numbers, like 150,000.');

    // The app's reading rules (critic r2 P1-2): a comma that can't group is the decimal mark, two readings are asked
    // about, and another currency's code is named instead of dropped.
    await page.getByLabel('Currency').selectOption('EUR');
    await page.getByLabel('Amount borrowed').fill('1500,50');
    await page.getByLabel('Term', { exact: true }).fill('1');
    await page.getByLabel('Interest rate a year').fill('0');
    await expect(result.locator('[data-out="total"]')).toHaveText('€1,500.50');
    await page.getByLabel('Currency').selectOption('PHP');
    await page.getByLabel('Amount borrowed').fill('1.000');
    await expect(page.locator('#loan-amount-error')).toHaveText('This could be ₱1.00 or ₱1,000.00. Type “1” or “1000” to say which.');
    await page.getByLabel('Currency').selectOption('USD');
    await page.getByLabel('Amount borrowed').fill('PHP 1,000');
    await expect(page.locator('#loan-amount-error')).toHaveText('This is in USD. Enter the amount without another currency’s sign or code.');
  });

  test('the schedule is open on wide screens and waits for a tap on phones', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/loan-calculator/');
    await expect(page.locator('details.schedule')).toHaveAttribute('open', '');
    await expect(page.locator('[data-rows] tr').first()).toBeVisible();
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/loan-calculator/');
    await expect(page.locator('details.schedule')).not.toHaveAttribute('open', '');
  });

  test('on a phone the calculator starts on the first screen, and its result rides along until the card shows', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const [path, field] of [['/loan-calculator/', '#loan-amount'], ['/budget-calculator/', '#split-pay']]) {
      await page.goto(path);
      const box = await page.locator(field).boundingBox();
      expect(box!.y + box!.height, `${path} first field`).toBeLessThanOrEqual(780);
      const peek = page.locator('[data-peek]');
      await expect(peek, path).toBeVisible();
      await expect(peek, path).toHaveClass(/is-shown/);
      await page.locator('.calc-result').scrollIntoViewIfNeeded();
      await expect(peek, path).not.toHaveClass(/is-shown/);
      await expect(peek, path).toBeHidden();
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/loan-calculator/');
    await expect(page.locator('[data-peek]')).toBeHidden();
  });

  // WCAG 2.2 SC 2.4.11 (critic r2 P1-1, gate 1): tabbing through the form never leaves the focused field, ring
  // included, under the result bar, in a short window (phone landscape, or a phone with its keyboard open).
  test('the result bar never covers the field being typed in', async ({ page }) => {
    const shownWith = new Set<string>();
    for (const [width, height] of [[393, 430], [740, 360]]) {
      await page.setViewportSize({ width, height });
      for (const [path, first, count] of [['/loan-calculator/', '#loan-currency', 5], ['/budget-calculator/', '#split-currency', 5]] as const) {
        for (const size of ['100%', '200%']) {
          await page.goto(path);
          await page.evaluate((value) => {
            document.documentElement.style.fontSize = value;
          }, size);
          await page.locator(first).focus();
          for (let i = 0; i < count; i++) {
            if (i > 0) await page.keyboard.press('Tab');
            // Once the scroll to the field settles, nothing of it, ring included (4 px), is under the bar.
            await expect
              .poll(
                () =>
                  page.evaluate(() => {
                    const field = document.activeElement as HTMLElement;
                    const peek = document.querySelector<HTMLElement>('[data-peek]')!;
                    if (!peek.classList.contains('is-shown')) return null;
                    const box = field.getBoundingClientRect();
                    const bar = peek.getBoundingClientRect();
                    return box.bottom + 4 > bar.top ? `${field.id}: bottom ${Math.round(box.bottom)} > bar ${Math.round(bar.top)}` : null;
                  }),
                { message: `${path} ${width}×${height} text ${size}, Tab ${i}`, timeout: 3000 },
              )
              .toBeNull();
            if (await page.locator('[data-peek].is-shown').count()) shownWith.add(`${path} ${size}`);
          }
        }
      }
    }
    // The bar did ride along at normal text size on both pages, so the check above wasn't empty.
    expect([...shownWith].sort()).toEqual(expect.arrayContaining(['/budget-calculator/ 100%', '/loan-calculator/ 100%']));
  });

  test('the result bar steps aside where it would take more than 30% of the window', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 430 });
    await page.goto('/loan-calculator/');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    await page.locator('#loan-amount').focus();
    await page.waitForTimeout(600);
    await expect(page.locator('[data-peek]')).not.toHaveClass(/is-shown/);
    await expect(page.locator('[data-peek]')).toBeHidden();
  });

  test('the budget calculator splits the pay and always adds up', async ({ page }) => {
    await page.goto('/budget-calculator/');
    const out = (name: string) => page.locator(`.calc-result [data-out="${name}"]`);
    await expect(out('needs')).toHaveText('₱12,500.00');
    await expect(out('wants')).toHaveText('₱7,500.00');
    await expect(out('savings')).toHaveText('₱5,000.00');

    await page.getByLabel('Take-home pay a month').fill('33,333.33');
    await page.getByLabel('Needs').fill('60');
    await page.getByLabel('Wants').fill('25');
    await expect(page.locator('[data-out="sum"]')).toHaveText('Make these add up to 100% (now 105%).');
    await expect(page.locator('[data-split-calc]')).toHaveClass(/is-stale/);
    // A wrong total is every field's problem.
    for (const name of ['Needs', 'Wants', 'Savings and debt']) await expect(page.getByLabel(name)).toHaveAttribute('aria-invalid', 'true');
    await page.getByLabel('Savings and debt').fill('15');
    await expect(page.locator('[data-out="sum"]')).toHaveText('Adds up to 100%.');
    // 60/25/15 of ₱33,333.33 leaves two centavos after rounding down: the two largest remainders (savings, then needs)
    // take one each, so the three add up to the pay exactly.
    await expect(out('needs')).toHaveText('₱20,000.00');
    await expect(out('wants')).toHaveText('₱8,333.33');
    await expect(out('savings')).toHaveText('₱5,000.00');
    for (const name of ['Needs', 'Wants', 'Savings and debt']) await expect(page.getByLabel(name)).toHaveAttribute('aria-invalid', 'false');
  });

  test('without JavaScript the calculators show their example and say why they don’t change', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto('/loan-calculator/');
    await expect(page.locator('.calc-nojs')).toBeVisible();
    await expect(page.locator('[data-out="payment"]')).toHaveText('₱9,964.29');
    await page.goto('/budget-calculator/');
    await expect(page.locator('.calc-nojs')).toBeVisible();
    await expect(page.locator('[data-out="needs"]')).toHaveText('₱12,500.00');
    await page.goto('/shared-budget-app/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await context.close();
  });
});
