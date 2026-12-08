/**
 * Just enough of Java's BigDecimal to give the same answers as the app's money maths, digit for digit: a value is an
 * integer coefficient and a power of ten (c × 10^e), operations round to a number of significant digits HALF_UP the
 * way `MathContext(precision)` does, and `pow` follows `BigDecimal.pow(int, MathContext)` (the X3.274 algorithm: a
 * working precision of precision + digits of n + 1, squaring from the top bit). Never floating point.
 */

export interface Dec {
  /** Coefficient. */
  readonly c: bigint;
  /** Power of ten: the value is c × 10^e. */
  readonly e: number;
}

export const ONE: Dec = { c: 1n, e: 0 };

const abs = (v: bigint) => (v < 0n ? -v : v);
const pow10 = (n: number) => 10n ** BigInt(n);
const digitCount = (v: bigint) => (v === 0n ? 1 : abs(v).toString().length);

export const dec = (c: bigint | number, e = 0): Dec => ({ c: BigInt(c), e });

/** Rounds to `precision` significant digits, half away from zero (RoundingMode.HALF_UP). */
export function round({ c, e }: Dec, precision: number): Dec {
  // A carry (9.99… → 10.0…) can add a digit, so repeat until it fits, as BigDecimal.doRound does.
  for (;;) {
    const drop = digitCount(c) - precision;
    if (drop <= 0) return { c, e };
    const div = pow10(drop);
    let q = c / div; // truncates toward zero
    if (abs(c % div) * 2n >= div) q += c < 0n ? -1n : 1n;
    c = q;
    e += drop;
  }
}

/** Exact sum. */
export function add(a: Dec, b: Dec): Dec {
  const e = Math.min(a.e, b.e);
  return { c: a.c * pow10(a.e - e) + b.c * pow10(b.e - e), e };
}

/** Exact difference. */
export const subtract = (a: Dec, b: Dec): Dec => add(a, { c: -b.c, e: b.e });

/** a × b rounded to `precision` significant digits (BigDecimal.multiply(b, MathContext)). */
export const multiply = (a: Dec, b: Dec, precision: number): Dec => round({ c: a.c * b.c, e: a.e + b.e }, precision);

/** a ÷ b correctly rounded to `precision` significant digits, half up (BigDecimal.divide(b, MathContext)). */
export function divide(a: Dec, b: Dec, precision: number): Dec {
  if (b.c === 0n) throw new RangeError('Division by zero');
  if (a.c === 0n) return { c: 0n, e: 0 };
  // Enough digits that at least two fall past the precision: HALF_UP then depends only on them, since the remainder
  // left by the integer division is under one unit of the last digit kept here.
  const k = Math.max(0, precision + 2 + digitCount(b.c) - digitCount(a.c));
  const q = (a.c * pow10(k)) / b.c;
  return round({ c: q, e: a.e - k - b.e }, precision);
}

/** x^n for n ≥ 0 at `precision` significant digits, exactly as BigDecimal.pow(n, MathContext(precision)) works it out. */
export function pow(x: Dec, n: number, precision: number): Dec {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`Unsupported exponent ${n}`);
  if (n === 0) return ONE;
  const work = precision + String(n).length + 1;
  let acc = ONE;
  let seen = false;
  // Bits 30 … 0 of n, top first: multiply in each set bit, square between bits once the first is seen.
  for (let bit = 30; bit >= 0; bit--) {
    if ((n >> bit) & 1) {
      seen = true;
      acc = multiply(acc, x, work);
    }
    if (bit === 0) break;
    if (seen) acc = multiply(acc, acc, work);
  }
  return round(acc, precision);
}

/** The value at `scale` decimal places, half up (BigDecimal.setScale(scale, HALF_UP)), as that integer: 12.345 at 2 → 1235n. */
export function toScaledHalfUp({ c, e }: Dec, scale: number): bigint {
  const shift = e + scale;
  if (shift >= 0) return c * pow10(shift);
  const div = pow10(-shift);
  let q = c / div;
  if (abs(c % div) * 2n >= div) q += c < 0n ? -1n : 1n;
  return q;
}
