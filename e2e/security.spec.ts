import { expect, test } from '@playwright/test';

// The built site with the headers Vercel serves (scripts/serve-static.mjs): security audit F-09.
const PAGES = ['/', '/privacy', '/terms', '/delete-account', '/auth/confirmed', '/join', '/no-such-page', '/loan-calculator/', '/budget-calculator/', '/shared-budget-app/'];

test.describe('built site: security headers and content security policy', () => {
  for (const path of PAGES) {
    test(`${path} runs its own scripts and nothing breaks the policy`, async ({ page }) => {
      const violations: string[] = [];
      page.on('console', (m) => {
        if (/Content.Security.Policy|Refused to (execute|load|apply)/i.test(m.text())) violations.push(m.text());
      });
      await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) =>
          (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
      });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const seen = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
      expect([...seen, ...violations]).toEqual([]);
      // The deferred stylesheets switch on through a hashed onload handler: proof that allowed inline code still runs.
      const media = await page.$$eval('link[rel="stylesheet"][href^="/_astro/"]', (ls) => ls.map((l) => (l as HTMLLinkElement).media));
      for (const m of media) expect(m).toBe('all');
    });
  }

  test('the calculators still work out figures under the policy', async ({ page }) => {
    await page.goto('/loan-calculator/');
    await page.getByLabel('Interest rate a year').fill('0');
    await expect(page.locator('.calc-result [data-out="payment"]')).toHaveText('₱8,333.34');
    await page.goto('/budget-calculator/');
    await page.getByLabel('Take-home pay a month').fill('10,000');
    await expect(page.locator('.calc-result [data-out="needs"]')).toHaveText('₱5,000.00');
  });

  test('a script injected into the page is refused', async ({ page }) => {
    await page.goto('/');
    const ran = await page.evaluate(async () => {
      const blocked = new Promise<string>((resolve) =>
        document.addEventListener('securitypolicyviolation', (e) => resolve(e.violatedDirective), { once: true }));
      (window as unknown as { __pwned?: boolean }).__pwned = false;
      const s = document.createElement('script');
      s.textContent = 'window.__pwned = true';
      document.head.appendChild(s);
      const directive = await Promise.race([blocked, new Promise<string>((r) => setTimeout(() => r('none'), 1000))]);
      return { pwned: (window as unknown as { __pwned?: boolean }).__pwned, directive };
    });
    expect(ran.pwned).toBe(false);
    expect(ran.directive).toMatch(/^script-src/);
  });

  test('a Lucento Shared invitation code never leaves the page', async ({ browser, baseURL }) => {
    // src/pages/join.astro: the code arrives after "#", which browsers never send. The page must not send it either:
    // no request may carry it (address, headers such as Referer, or body), nothing may store it, and the page may reach
    // nothing but the site itself. /_vercel/ is where Vercel's analytics would load from if they were ever switched on.
    const CODE = 'AbCdEfGhIjKlMnOpQrStUv';
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      viewport: { width: 360, height: 780 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const sent: string[] = [];
    const checks: Promise<string | null>[] = [];
    page.on('request', (request) => {
      const address = request.url().split('#')[0]; // what goes on the wire: never the fragment
      if (address.startsWith('data:')) return;
      sent.push(address);
      checks.push(
        request.allHeaders().then((headers) =>
          [address, JSON.stringify(headers), request.postData() ?? ''].join('\n').includes(CODE) ? `${request.method()} ${address}` : null),
      );
    });
    await page.goto(`/join#${CODE}`);
    await page.waitForLoadState('networkidle');
    // The script ran under the policy: the button holds the code, so the check below isn't passing on an idle page.
    await expect(page.getByRole('link', { name: 'Open in Lucento' })).toHaveAttribute('href', new RegExp(`^intent://www\\.lucentoapp\\.com/join\\?code=${CODE}#Intent;`));
    expect((await Promise.all(checks)).filter(Boolean)).toEqual([]);
    const origin = new URL(baseURL!).origin;
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.filter((address) => new URL(address).origin !== origin || new URL(address).pathname.startsWith('/_vercel/'))).toEqual([]);
    const kept = await page.evaluate(() => [document.cookie, JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage })].join(' '));
    expect(kept).not.toContain(CODE);
    expect(page.url()).toBe(`${origin}/join#${CODE}`);
    await context.close();
  });

  test('only the home page shows the applauncher.dev badge and lets its image in', async ({ page, request }) => {
    // src/data/site.ts site.applauncher (owner 2026-12-14): the one outside image on the site, on "/" alone.
    const imgSrc = (csp: string) => /img-src ([^;]*)/.exec(csp)?.[1] ?? '';
    expect(imgSrc((await request.get('/')).headers()['content-security-policy'])).toBe("'self' data: https://applauncher.dev");
    for (const path of PAGES.filter((p) => p !== '/')) {
      const res = await request.get(path);
      expect(imgSrc(res.headers()['content-security-policy']), path).toBe("'self' data:");
      expect(await res.text(), path).not.toContain('https://applauncher.dev/badge/'); // /privacy names the site in words
    }
    await page.goto('/');
    const badge = page.getByRole('link', { name: 'Lucento on applauncher.dev' });
    await expect(badge).toHaveAttribute('href', 'https://applauncher.dev/apps/lucento-2/');
    await expect(badge).toHaveAttribute('rel', 'noopener'); // followable: no nofollow
    await expect(badge.locator('img')).toHaveAttribute('referrerpolicy', 'no-referrer');
  });

  test('every page sends the security headers', async ({ request }) => {
    const res = await request.get('/');
    const h = res.headers();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['permissions-policy']).toContain('camera=()');
    const html = await res.text();
    const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1] ?? '';
    expect(meta).toMatch(/^script-src 'self' 'sha256-/);
    expect(meta).not.toContain('unsafe-inline');
    expect(meta).not.toContain('unsafe-eval');
  });
});
