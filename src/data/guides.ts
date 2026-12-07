/**
 * The feature guides and free tools (owner, 2026-12-06: SEO feature pages and calculators while Google reviews the
 * launch build; no ads on the site). Each guide answers one search people make, with the app's real screens and the
 * same facts as the homepage dialogs (lucento-android main, 0.5.22). The footer lists them all; each page's "Keep
 * reading" names the three closest to it (critic round 2: not all eight twice), and every page is in someone's three.
 */

export interface PageLink {
  href: string;
  name: string;
  line: string;
  pro?: boolean;
}

export const guides: PageLink[] = [
  { href: '/offline-budget-app/', name: 'Offline budget app', line: 'No account, no internet, no bank login.' },
  { href: '/receipt-scanner/', name: 'Receipt scanner', line: 'Receipts and statements, read on your phone.' },
  { href: '/bill-tracker/', name: 'Bill tracker', line: 'Every bill lined up before it’s due.' },
  { href: '/loan-tracker/', name: 'Loan tracker', line: 'Every installment, to the last one.' },
  { href: '/multi-currency-budget-app/', name: 'Multi-currency budget app', line: 'Every currency you hold, one total.', pro: true },
  { href: '/shared-budget-app/', name: 'Shared budget app', line: 'One budget, two Android phones.', pro: true },
];

export const tools: PageLink[] = [
  { href: '/loan-calculator/', name: 'Loan calculator', line: 'Monthly payment, interest and every month after.' },
  { href: '/budget-calculator/', name: 'Budget calculator', line: 'Split your take-home pay 50/30/20.' },
];

/** The three pages closest to each page, for its "Keep reading". */
export const related: Record<string, string[]> = {
  '/offline-budget-app/': ['/receipt-scanner/', '/bill-tracker/', '/budget-calculator/'],
  '/receipt-scanner/': ['/offline-budget-app/', '/bill-tracker/', '/budget-calculator/'],
  '/bill-tracker/': ['/loan-tracker/', '/budget-calculator/', '/receipt-scanner/'],
  '/loan-tracker/': ['/loan-calculator/', '/bill-tracker/', '/budget-calculator/'],
  '/multi-currency-budget-app/': ['/offline-budget-app/', '/shared-budget-app/', '/bill-tracker/'],
  '/shared-budget-app/': ['/multi-currency-budget-app/', '/budget-calculator/', '/offline-budget-app/'],
  '/loan-calculator/': ['/loan-tracker/', '/bill-tracker/', '/budget-calculator/'],
  '/budget-calculator/': ['/bill-tracker/', '/loan-calculator/', '/offline-budget-app/'],
};

export interface Faq {
  q: string;
  a: string;
}
