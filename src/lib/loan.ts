/**
 * The loan calculator's maths, the same as the app's (lucento-android `DebtMath.monthlyInstallment` and
 * `DebtMath.monthlyInterest`, docs/CALCULATIONS.md "Debt terms"): integer minor units, a yearly rate in basis points,
 * decimals only through ./decimal.ts. Never floating point.
 */
import { add, dec, divide, multiply, ONE, pow, subtract, toScaledHalfUp } from './decimal.ts';

/** The app's limits (lucento-android `DebtTerms`): 0–100 % a year, 1–600 months. */
export const MAX_RATE_BPS = 10_000;
export const MAX_TERM_MONTHS = 600;

/**
 * The level monthly payment that repays `principalMinor` over `months` at `rateBps` a year: the standard annuity
 * P·r·(1+r)^n / ((1+r)^n − 1) with r = yearly ÷ 12, at 34 significant digits, rounded half-up to the minor unit.
 * Without interest it is principal ÷ months rounded up, so the payments never fall short. Null when the principal
 * isn't positive or the term is under a month — the app's `monthlyInstallment`, line for line.
 */
export function monthlyInstallment(principalMinor: bigint, months: number, rateBps: number, fractionDigits: number): bigint | null {
  if (principalMinor <= 0n || !Number.isInteger(months) || months < 1) return null;
  if (rateBps === 0) {
    const n = BigInt(months);
    return (principalMinor + n - 1n) / n;
  }
  const mc = 34;
  const p = dec(principalMinor, -fractionDigits);
  const r = divide(dec(rateBps), dec(120_000), mc);
  const growth = pow(add(ONE, r), months, mc);
  const payment = divide(multiply(multiply(p, r, mc), growth, mc), subtract(growth, ONE), mc);
  return toScaledHalfUp(payment, fractionDigits);
}

/** One month's interest on what is owed, half up (the app's `monthlyInterest`): owed × yearly ÷ 12. */
export function monthlyInterest(owedMinor: bigint, rateBps: number): bigint {
  if (owedMinor <= 0n) return 0n;
  const x = owedMinor * BigInt(rateBps);
  return (x * 2n + 120_000n) / 240_000n;
}

export interface ScheduleRow {
  month: number;
  payment: bigint;
  interest: bigint;
  principal: bigint;
  /** What is still owed after this payment. */
  balance: bigint;
}

export interface LoanPlan {
  payment: bigint;
  rows: ScheduleRow[];
  totalPaid: bigint;
  totalInterest: bigint;
}

/**
 * The month-by-month picture of paying `payment` each month: each month's interest is that month's estimate on what
 * is owed, the rest of the payment comes off the balance, and the final payment is whatever clears it. An estimate:
 * lenders count days and round in their own ways, so the statement is always the authority (as in the app, where the
 * interest in a payment is typed from the statement).
 */
export function loanPlan(principalMinor: bigint, months: number, rateBps: number, fractionDigits: number): LoanPlan | null {
  const payment = monthlyInstallment(principalMinor, months, rateBps, fractionDigits);
  if (payment === null) return null;
  const rows: ScheduleRow[] = [];
  let balance = principalMinor;
  let totalPaid = 0n;
  let totalInterest = 0n;
  for (let month = 1; month <= months && balance > 0n; month++) {
    const interest = monthlyInterest(balance, rateBps);
    const last = month === months || payment - interest >= balance;
    const pay = last ? balance + interest : payment;
    const principal = pay - interest;
    balance -= principal;
    totalPaid += pay;
    totalInterest += interest;
    rows.push({ month, payment: pay, interest, principal, balance });
  }
  return { payment, rows, totalPaid, totalInterest };
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; reason: 'empty' | 'invalid' | 'range' | 'negative' };

/** A yearly rate as typed ("12", "12.5", "7,25", "3.5%") in basis points, exactly as the app's `DebtMath.parseRate`. */
export function parseRate(text: string): ParseResult<number> {
  const clean = text.trim().replace(/%$/, '').trim().replace(/,/g, '.');
  if (clean === '') return { ok: false, reason: 'empty' };
  if (!/^\d{1,3}(\.\d{0,2})?$/.test(clean)) return { ok: false, reason: 'invalid' };
  const [whole, fraction = ''] = clean.replace(/\.$/, '').split('.');
  const bps = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return bps > MAX_RATE_BPS ? { ok: false, reason: 'range' } : { ok: true, value: bps };
}

/** A term in whole months, 1–600 (the app's limit). */
export function parseMonths(text: string, unit: 'months' | 'years'): ParseResult<number> {
  const clean = text.trim();
  if (clean === '') return { ok: false, reason: 'empty' };
  if (!/^\d{1,3}$/.test(clean)) return { ok: false, reason: 'invalid' };
  const months = Number(clean) * (unit === 'years' ? 12 : 1);
  return months >= 1 && months <= MAX_TERM_MONTHS ? { ok: true, value: months } : { ok: false, reason: 'range' };
}
