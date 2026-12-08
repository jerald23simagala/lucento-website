import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dec, divide, multiply, pow, round, toScaledHalfUp } from './decimal.ts';
import { loanPlan, monthlyInstallment, monthlyInterest, parseMonths, parseRate } from './loan.ts';
import { parseAmount, unambiguous } from './amount-input.ts';
import { parsePercent, splitByPercent } from './budget-split.ts';

interface Vector {
  principal: string;
  months: number;
  rateBps: number;
  digits: number;
  payment: string;
  interest: string;
}
// Computed by Java's BigDecimal exactly as the app does (scripts/loan-vectors/LoanVectors.java).
const vectors: Vector[] = JSON.parse(readFileSync(new URL('./loan.vectors.json', import.meta.url), 'utf8'));

test('the monthly payment matches the app digit for digit (400 Java BigDecimal vectors)', () => {
  assert.equal(vectors.length, 400);
  for (const v of vectors) {
    const label = `${v.principal} over ${v.months} at ${v.rateBps} bps, ${v.digits} digits`;
    assert.equal(monthlyInstallment(BigInt(v.principal), v.months, v.rateBps, v.digits), BigInt(v.payment), label);
    assert.equal(monthlyInterest(BigInt(v.principal), v.rateBps), BigInt(v.interest), label);
  }
});

test('a familiar case: ₱120,000 at 24% a year over 24 months is ₱6,344.53 a month', () => {
  assert.equal(monthlyInstallment(12_000_000n, 24, 2_400, 2), 634_453n);
});

test('no interest: principal ÷ months, rounded up so the payments never fall short', () => {
  assert.equal(monthlyInstallment(100_000n, 3, 0, 2), 33_334n);
  assert.equal(monthlyInstallment(90_000n, 3, 0, 2), 30_000n);
  assert.equal(monthlyInstallment(0n, 3, 1_000, 2), null);
  assert.equal(monthlyInstallment(100n, 0, 1_000, 2), null);
});

test('the schedule clears the loan exactly, and its totals add up', () => {
  for (const [p, n, bps] of [[30_000_000n, 36, 1_200], [12_000_000n, 24, 2_400], [100_000n, 7, 0], [987_654_321n, 360, 675]] as const) {
    const plan = loanPlan(p, n, bps, 2)!;
    assert.equal(plan.rows.at(-1)!.balance, 0n);
    assert.equal(plan.rows.reduce((s, r) => s + r.principal, 0n), p);
    assert.equal(plan.totalPaid, p + plan.totalInterest);
    assert.equal(plan.rows.reduce((s, r) => s + r.payment, 0n), plan.totalPaid);
    for (const row of plan.rows.slice(0, -1)) assert.equal(row.payment, plan.payment);
    assert.ok(plan.rows.length <= n);
  }
  // ₱300,000 at 12% over 36 months: ₱9,964.29 a month, ₱58,714.58 of interest, and a final ₱9,964.43 that clears
  // it (worked out separately in Python with the same half-up month interest).
  const plan = loanPlan(30_000_000n, 36, 1_200, 2)!;
  assert.equal(plan.payment, 996_429n);
  assert.equal(plan.rows[0].interest, 300_000n);
  assert.equal(plan.totalInterest, 5_871_458n);
  assert.equal(plan.rows.at(-1)!.payment, 996_443n);
});

test('a no-interest loan whose rounded-up payments finish early stops at zero', () => {
  const plan = loanPlan(100n, 60, 0, 2)!; // ₱1.00 over 60 months: ₱0.02 a month, paid off in month 50
  assert.equal(plan.rows.length, 50);
  assert.equal(plan.totalPaid, 100n);
});

test('decimal: HALF_UP rounding to significant digits, with the carry', () => {
  assert.deepEqual(round(dec(12_345n), 3), dec(123n, 2));
  assert.deepEqual(round(dec(12_355n), 3), dec(124n, 2));
  assert.deepEqual(round(dec(99_950n), 3), dec(100n, 3));
  assert.deepEqual(round(dec(-12_350n), 3), dec(-124n, 2));
  assert.equal(toScaledHalfUp(divide(dec(2), dec(3), 34), 2), 67n);
  assert.equal(toScaledHalfUp(multiply(dec(15n, -1), dec(1), 34), 0), 2n);
  assert.equal(toScaledHalfUp(pow(dec(102n, -2), 24, 34), 6), 1_608_437n);
});

test('rates parse exactly as the app reads them', () => {
  assert.deepEqual(parseRate('12'), { ok: true, value: 1_200 });
  assert.deepEqual(parseRate('12.5'), { ok: true, value: 1_250 });
  assert.deepEqual(parseRate('7,25 %'), { ok: true, value: 725 });
  assert.deepEqual(parseRate('3.5%'), { ok: true, value: 350 });
  assert.deepEqual(parseRate('0'), { ok: true, value: 0 });
  assert.deepEqual(parseRate('12.'), { ok: true, value: 1_200 });
  assert.deepEqual(parseRate('100'), { ok: true, value: 10_000 });
  assert.deepEqual(parseRate('100.01'), { ok: false, reason: 'range' });
  assert.deepEqual(parseRate('1.234'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseRate('abc'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseRate(' '), { ok: false, reason: 'empty' });
});

test('terms are whole months from 1 to 600, typed in months or years', () => {
  assert.deepEqual(parseMonths('36', 'months'), { ok: true, value: 36 });
  assert.deepEqual(parseMonths('5', 'years'), { ok: true, value: 60 });
  assert.deepEqual(parseMonths('50', 'years'), { ok: true, value: 600 });
  assert.deepEqual(parseMonths('51', 'years'), { ok: false, reason: 'range' });
  assert.deepEqual(parseMonths('0', 'months'), { ok: false, reason: 'range' });
  assert.deepEqual(parseMonths('2.5', 'years'), { ok: false, reason: 'invalid' });
});

test('amounts are read exactly into minor units', () => {
  assert.deepEqual(parseAmount('₱120,000', 2), { ok: true, value: 12_000_000n });
  assert.deepEqual(parseAmount('1 250.5', 2), { ok: true, value: 125_050n });
  assert.deepEqual(parseAmount('PHP 300000.00', 2), { ok: true, value: 30_000_000n });
  assert.deepEqual(parseAmount('0.10', 2), { ok: true, value: 10n });
  assert.deepEqual(parseAmount('5000', 0), { ok: true, value: 5_000n });
  assert.deepEqual(parseAmount('5000.00', 0), { ok: true, value: 5_000n });
  assert.deepEqual(parseAmount('12.345', 3), { ok: true, value: 12_345n });
  // Too many decimals for the currency is named as such, and never re-read as a thousands separator.
  assert.deepEqual(parseAmount('5000.5', 0, 'JPY'), { ok: false, reason: 'precision' });
  assert.deepEqual(parseAmount('1.234', 2), { ok: false, reason: 'precision' });
  assert.deepEqual(parseAmount('1.2.3', 2), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseAmount('0', 2), { ok: false, reason: 'range' });
  assert.deepEqual(parseAmount('100000000001', 2), { ok: false, reason: 'range' });
  assert.deepEqual(parseAmount('', 2), { ok: false, reason: 'empty' });
  // A currency sign or a known code is skipped; anything else is named, and a minus is never dropped (critic r1 P2-6).
  assert.deepEqual(parseAmount('php 1,000', 2), { ok: true, value: 100_000n });
  assert.deepEqual(parseAmount('P120,000', 2), { ok: true, value: 12_000_000n });
  assert.deepEqual(parseAmount('US$ 50', 2, 'USD'), { ok: true, value: 5_000n });
  assert.deepEqual(parseAmount('¥9,000', 0, 'JPY'), { ok: true, value: 9_000n });
  assert.deepEqual(parseAmount('-120,000', 2), { ok: false, reason: 'negative' });
  assert.deepEqual(parseAmount('−120,000', 2), { ok: false, reason: 'negative' });
  assert.deepEqual(parseAmount('abc', 2), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseAmount('abc120', 2), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseAmount('₱', 2), { ok: false, reason: 'empty' });
  assert.deepEqual(parseAmount('PHP', 2), { ok: false, reason: 'empty' });
});

test('amounts follow the app’s MoneyParser: never multiplied by a dropped separator (critic r2 P1-2)', () => {
  // A comma that can't be a thousands separator is the decimal mark.
  assert.deepEqual(parseAmount('1500,50', 2, 'EUR'), { ok: true, value: 150_050n });
  assert.deepEqual(parseAmount('300000,50', 2, 'PHP'), { ok: true, value: 30_000_050n });
  assert.deepEqual(parseAmount('1.234,56', 2, 'EUR'), { ok: true, value: 123_456n });
  assert.deepEqual(parseAmount('1 234,56', 2, 'EUR'), { ok: true, value: 123_456n });
  // Valid groups, Western and Indian.
  assert.deepEqual(parseAmount('1,000', 2), { ok: true, value: 100_000n });
  assert.deepEqual(parseAmount('12,34,567.50', 2, 'INR'), { ok: true, value: 123_456_750n });
  assert.deepEqual(parseAmount('1,00,0', 2), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseAmount('0,500', 2), { ok: false, reason: 'precision' }); // as the app: no group after a 0
  // Two reasonable readings: asked, smallest first, never guessed.
  assert.deepEqual(parseAmount('1.000', 2), { ok: false, reason: 'ambiguous', options: [100n, 100_000n] });
  assert.deepEqual(parseAmount('1,500', 3, 'KWD'), { ok: false, reason: 'ambiguous', options: [1_500n, 1_500_000n] });
  // Another currency's code or sign is named, not dropped.
  assert.deepEqual(parseAmount('PHP 1,000', 2, 'USD'), { ok: false, reason: 'foreign' });
  assert.deepEqual(parseAmount('€50', 2, 'USD'), { ok: false, reason: 'foreign' });
  assert.deepEqual(parseAmount('50 EUR', 2, 'EUR'), { ok: true, value: 5_000n });
  assert.deepEqual(unambiguous(100_000n, 2), '1000');
  assert.deepEqual(unambiguous(100n, 2), '1');
  assert.deepEqual(unambiguous(150_050n, 2), '1500.50');
});

test('the 50/30/20 split always adds up to the pay exactly', () => {
  assert.deepEqual(splitByPercent(2_500_000n, [50, 30, 20]), [1_250_000n, 750_000n, 500_000n]);
  // ₱0.07 can't split evenly: the largest remainders take the leftover units, earlier parts first on a tie.
  assert.deepEqual(splitByPercent(7n, [50, 30, 20]), [4n, 2n, 1n]);
  assert.deepEqual(splitByPercent(1n, [34, 33, 33]), [1n, 0n, 0n]);
  assert.deepEqual(splitByPercent(100n, [100, 0, 0]), [100n, 0n, 0n]);
  for (const total of [1n, 2n, 3n, 99n, 101n, 3_333_333n, 987_654_321n]) {
    for (const p of [[50, 30, 20], [34, 33, 33], [60, 25, 15], [1, 1, 98]]) {
      assert.equal(splitByPercent(total, p).reduce((a, b) => a + b, 0n), total, `${total} by ${p}`);
    }
  }
  assert.throws(() => splitByPercent(100n, [50, 30, 10]));
  assert.throws(() => splitByPercent(100n, [50.5, 29.5, 20]));
  assert.equal(parsePercent('50%'), 50);
  assert.equal(parsePercent('101'), null);
  assert.equal(parsePercent('12.5'), null);
});
