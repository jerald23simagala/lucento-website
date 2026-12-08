/**
 * Browser behaviour the two calculators share: the phones' one-line result, and the words for an amount that can't be
 * read yet. Nothing here sends anything anywhere.
 */
import { digitsOf, unambiguous, type AmountResult } from './amount-input.ts';
import { formatMinor } from './money.ts';

/**
 * The phones' one-line result (`.calc-peek`, fixed to the bottom of the screen by CSS below 48em): shown while the form
 * is on screen and the result card isn't. While it shows, the page's scroll-padding keeps scrolled-to fields above it,
 * and a focused field under it is moved up just enough to be seen whole, focus ring included (WCAG 2.2 SC 2.4.11;
 * critic round 2, P1-1). It steps aside where it would take more than 30% of the window (large text in a short
 * window, or a keyboard taking half the screen): there it would crowd out the field being typed in.
 */
export function ridingResult(form: HTMLElement, result: HTMLElement, peek: HTMLElement): void {
  const seen = { form: false, result: false };
  const page = document.documentElement;
  const sync = () => {
    const show =
      seen.form && !seen.result && getComputedStyle(peek).position === 'fixed' && peek.offsetHeight <= window.innerHeight * 0.3;
    peek.classList.toggle('is-shown', show);
    page.style.scrollPaddingBottom = show ? `${peek.offsetHeight + 12}px` : '';
  };
  const clear = () => {
    const field = document.activeElement;
    if (!(field instanceof HTMLElement) || !form.contains(field) || !peek.classList.contains('is-shown')) return;
    const overlap = field.getBoundingClientRect().bottom + 12 - peek.getBoundingClientRect().top;
    if (overlap > 0) window.scrollBy({ top: overlap, behavior: 'instant' });
  };
  peek.hidden = false;
  new IntersectionObserver(([entry]) => {
    seen.form = entry.isIntersecting;
    sync();
  }).observe(form);
  new IntersectionObserver(
    ([entry]) => {
      seen.result = entry.isIntersecting;
      sync();
    },
    { threshold: 0.35 },
  ).observe(result);
  new ResizeObserver(sync).observe(peek);
  window.addEventListener('resize', sync);
  // A field focused from off screen is scrolled to before the form is in view, so before the bar shows: check again
  // once a scroll that follows a focus settles (scroll events, not scrollend, which older Safari lacks).
  let focusedAt = -Infinity;
  let settle = 0;
  form.addEventListener('focusin', () => {
    focusedAt = performance.now();
    requestAnimationFrame(clear);
  });
  window.addEventListener(
    'scroll',
    () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        if (performance.now() - focusedAt < 1500) clear();
      }, 120);
    },
    { passive: true },
  );
}

/**
 * What to say about an amount that can't be read yet, in the app's words where it has them (MoneyParser.clarification),
 * or null when it reads. [example] is a whole amount in the page's own format ("150,000").
 */
export function amountMessage(result: AmountResult, code: string, empty: string, example: string): string | null {
  if (result.ok) return null;
  const digits = digitsOf(code);
  const withDecimals = digits === 0 ? example : `${example}.${'5'.padEnd(digits, '0')}`;
  switch (result.reason) {
    case 'empty':
      return empty;
    case 'negative':
      return 'Enter the amount without a minus sign.';
    case 'range':
      return 'Enter an amount above zero, up to 100 billion.';
    case 'foreign':
      return `This is in ${code}. Enter the amount without another currency’s sign or code.`;
    case 'precision':
      return digits === 0 ? `${code} has no decimals. Use whole numbers, like ${example}.` : `${code} has up to ${digits} decimals, like ${withDecimals}.`;
    case 'ambiguous': {
      const [a, b] = result.options;
      const show = (minor: bigint) => formatMinor(Number(minor), { currency: code });
      return `This could be ${show(a)} or ${show(b)}. Type “${unambiguous(a, digits)}” or “${unambiguous(b, digits)}” to say which.`;
    }
    default:
      return digits === 0 ? `Use digits only, in whole numbers, like ${example}.` : `Use digits only, with up to ${digits} decimals, like ${withDecimals}.`;
  }
}
