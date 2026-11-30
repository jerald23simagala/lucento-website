// @ts-check
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, passthroughImageService } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { injectScriptPolicy } from './scripts/csp.mjs';

// The production domain is not decided yet. Set SITE_URL to enable canonical
// URLs and the sitemap; until then neither is emitted rather than pointing at a guess.
// LUCENTO_SITE_URL is the name set on Vercel; SITE_URL still works.
const site = process.env.SITE_URL || process.env.LUCENTO_SITE_URL || undefined;

/** Pages kept out of the sitemap (they carry noindex). */
const unlisted = (/** @type {string} */ path) => path.startsWith('/auth/') || /^\/join\/?$/.test(path);

/** Astro writes page HTML itself, so defer the stylesheets after the build. */
/**
 * @param {string} html
 * @returns {string}
 */
function deferStylesheetLinks(html) {
  return html.replace(/<noscript>[\s\S]*?<\/noscript>|<link rel="stylesheet" href="([^"]+)"(?![^>]*\bmedia=)[^>]*>/g, (/** @type {string} */ match, /** @type {string | undefined} */ href) => {
    if (typeof href !== 'string' || href.length === 0) return match;
    return `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="${href}"></noscript>`;
  });
}

/**
 * @param {string} dir
 */
function rewriteHtmlTree(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      rewriteHtmlTree(path);
      continue;
    }
    if (!name.endsWith('.html')) continue;
    const html = readFileSync(path, 'utf8');
    // Then each page's script policy, hashing the final HTML (deferral adds onload handlers; scripts/csp.mjs).
    const next = injectScriptPolicy(deferStylesheetLinks(html));
    if (next !== html) writeFileSync(path, next);
  }
}

function deferBuiltStyles() {
  return {
    name: 'defer-built-styles',
    hooks: {
      /**
       * @param {{ dir: URL }} params
       */
      'astro:build:done': ({ dir }) => {
        const built = fileURLToPath(dir);
        rewriteHtmlTree(built);
        for (const extra of ['dist/client', '.vercel/output/static']) {
          try {
            rewriteHtmlTree(extra);
          } catch {
            /* that output is absent in this build */
          }
        }
      },
    },
  };
}

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  // One-page site (2026-11-08): pricing lives on the homepage.
  redirects: {
    '/pricing': { status: 308, destination: '/#pricing' },
    // The interactive demo was retired (owner, 2026-11-08); its old addresses lead home.
    '/how-to': { status: 308, destination: '/' },
    '/demo': { status: 308, destination: '/' },
    // Browsers still ask for /favicon.ico; the SVG icon is the only one.
    '/favicon.ico': { status: 308, destination: '/favicon.svg' },
  },
  // The sitemap lists only pages meant for search. /auth/ pages (the email-confirmed landing) and /join (where a Lucento
  // Shared invitation lands) carry noindex, and a noindex page in the sitemap is a mixed signal Search Console reports
  // as "Submitted URL marked noindex".
  integrations: [...(site ? [sitemap({ filter: (page) => !unlisted(new URL(page).pathname) })] : []), deferBuiltStyles()],
  // Pages stay static; only on-demand routes (src/pages/api/interpret.ts, prerender = false) become Vercel Functions.
  adapter: vercel(),
  // The site uses no astro:assets images. The pass-through service keeps Astro's on-demand optimizer (sharp/libvips,
  // behind /_image) out of the function that also serves the billing and AI endpoints (security audit F-04).
  image: { service: passthroughImageService() },
  build: {
    // Keep the built stylesheets external (the demo's phone styles). SiteLayout inlines the site's own CSS itself.
    inlineStylesheets: 'never',
  },
});
