// Test vectors for src/lib/loan.ts, computed with Java's BigDecimal exactly as the app does it
// (lucento-android app/src/main/java/com/lucento/app/domain/Debt.kt, DebtMath.monthlyInstallment and monthlyInterest).
// Regenerate (JDK 17+, single-file source launch):
//   java scripts/loan-vectors/LoanVectors.java > src/lib/loan.vectors.json
import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.Random;

public class LoanVectors {
    // DebtMath.monthlyInstallment, with Money's minor units and CurrencyRules' digits passed in.
    static long monthlyInstallment(long principalMinor, int months, int rateBps, int digits) {
        BigDecimal p = BigDecimal.valueOf(principalMinor).movePointLeft(digits);
        BigDecimal payment;
        if (rateBps == 0) {
            payment = p.divide(BigDecimal.valueOf(months), digits, RoundingMode.CEILING);
        } else {
            MathContext mc = new MathContext(34);
            BigDecimal r = BigDecimal.valueOf(rateBps).divide(BigDecimal.valueOf(120_000), mc);
            BigDecimal growth = BigDecimal.ONE.add(r).pow(months, mc);
            payment = p.multiply(r, mc).multiply(growth, mc).divide(growth.subtract(BigDecimal.ONE), mc).setScale(digits, RoundingMode.HALF_UP);
        }
        return payment.movePointRight(digits).longValueExact();
    }

    // DebtMath.monthlyInterest.
    static long monthlyInterest(long owedMinor, int rateBps) {
        if (owedMinor <= 0) return 0;
        return BigDecimal.valueOf(owedMinor).multiply(BigDecimal.valueOf(rateBps)).divide(BigDecimal.valueOf(120_000), 0, RoundingMode.HALF_UP).longValueExact();
    }

    public static void main(String[] args) {
        Random random = new Random(20261206L);
        int[] digitChoices = {2, 2, 2, 0, 3};
        StringBuilder out = new StringBuilder("[\n");
        int count = 0;
        // Hand-picked cases first: zero rate, one month, the maximum rate and term, round numbers.
        long[][] fixed = {
            {30_000_000, 36, 1_200, 2}, {12_000_000, 24, 2_400, 2}, {100_000, 60, 0, 2}, {100, 60, 0, 2},
            {1, 1, 1, 2}, {1, 600, 10_000, 2}, {10_000_000_000_000L, 600, 10_000, 2}, {50_000_000, 1, 1_850, 2},
            {5_000_000, 240, 650, 0}, {1_234_567, 13, 999, 3},
        };
        for (long[] f : fixed) {
            out.append(count++ == 0 ? "" : ",\n").append(line(f[0], (int) f[1], (int) f[2], (int) f[3]));
        }
        while (count < 400) {
            int digits = digitChoices[random.nextInt(digitChoices.length)];
            long principal = 1 + (long) Math.floor(Math.pow(10, 1 + random.nextDouble() * 12));
            int months = 1 + random.nextInt(600);
            int rate = random.nextInt(5) == 0 ? 0 : random.nextInt(10_001);
            out.append(",\n").append(line(principal, months, rate, digits));
            count++;
        }
        System.out.println(out.append("\n]"));
    }

    static String line(long principal, int months, int rate, int digits) {
        long payment = monthlyInstallment(principal, months, rate, digits);
        return String.format("  {\"principal\": \"%d\", \"months\": %d, \"rateBps\": %d, \"digits\": %d, \"payment\": \"%d\", \"interest\": \"%d\"}",
            principal, months, rate, digits, payment, monthlyInterest(principal, rate));
    }
}
