/**
 * Lucento Shared invitations on the web (/join; src/pages/join.astro). The Owner's QR code and shared link carry
 * https://www.lucentoapp.com/join#<code>. The code sits after "#" on purpose: browsers never send that part of an
 * address to any server, so the site never receives it. The page reads it in the browser and, on Android, hands it to
 * the app through an intent that Chrome builds on the phone itself, so no request carries it either.
 *
 * The intent's form is a contract with the app (lucento-android accepts both #<code> and ?code=<code>): don't change it.
 */
import { site } from '../data/site.ts';

/** The host the app's links are declared for (the QR code's address). */
export const APP_LINK_HOST = 'www.lucentoapp.com';

const CODE = /^[A-Za-z0-9_-]{16,64}$/;

/** The invitation code in [hash] (`location.hash`, with or without its "#"), or null when there isn't a valid one. */
export function inviteCode(hash: string): string | null {
  const value = hash.startsWith('#') ? hash.slice(1) : hash;
  return CODE.test(value) ? value : null;
}

/** Whether the browser runs on Android: Client Hints say so (`navigator.userAgentData.platform`) or the user agent does. */
export function isAndroid(userAgent: string, platform?: string | null): boolean {
  return platform === 'Android' || /\bAndroid\b/i.test(userAgent);
}

/**
 * The "Open in Lucento" address for [code]: Chrome on Android turns it into an explicit intent for the app, and opens
 * Google Play instead when Lucento isn't installed. Only a valid code is accepted, so nothing else can reach the intent.
 */
export function openInLucento(code: string): string {
  if (!CODE.test(code)) throw new TypeError('Not an invitation code');
  const fallback = encodeURIComponent(site.playUrl);
  return `intent://${APP_LINK_HOST}/join?code=${code}#Intent;scheme=https;package=${site.packageName};S.browser_fallback_url=${fallback};end`;
}
