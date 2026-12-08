/**
 * The budget calculator's split: a monthly take-home pay shared out by whole percentages (50/30/20 to start), in
 * integer minor units. The parts always add up to the pay exactly: each part gets its share rounded down, and the few
 * minor units left over go one each to the parts with the largest remainders (ties: the earlier part first).
 */

export function splitByPercent(totalMinor: bigint, percents: readonly number[]): bigint[] {
  if (totalMinor < 0n) throw new RangeError('The total must not be negative');
  if (percents.some((p) => !Number.isInteger(p) || p < 0 || p > 100)) throw new RangeError('Percentages are whole numbers from 0 to 100');
  if (percents.reduce((a, b) => a + b, 0) !== 100) throw new RangeError('Percentages must add up to 100');
  const shares = percents.map((p) => totalMinor * BigInt(p));
  const parts = shares.map((s) => s / 100n);
  let left = totalMinor - parts.reduce((a, b) => a + b, 0n);
  const order = shares
    .map((s, i) => ({ i, rem: s % 100n }))
    .sort((a, b) => (b.rem > a.rem ? 1 : b.rem < a.rem ? -1 : a.i - b.i));
  for (const { i, rem } of order) {
    if (left === 0n) break;
    if (rem === 0n) continue;
    parts[i] += 1n;
    left -= 1n;
  }
  return parts;
}

/** Whole percentages as typed: "50", "50%". */
export function parsePercent(text: string): number | null {
  const clean = text.trim().replace(/%$/, '').trim();
  return /^\d{1,3}$/.test(clean) && Number(clean) <= 100 ? Number(clean) : null;
}
