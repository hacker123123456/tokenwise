// One USD = 10^13 units. Six decimal places per million plus a guard digit
// for the exact one-fifth commitment scenario. Never multiply volumes as floats.
export const dollar = BigInt("10000000000000");
export const zero = BigInt(0);
const million = BigInt(1000000);

function scaled(value: number): bigint {
  if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) {
    throw new RangeError("Invalid non-negative decimal");
  }
  const [whole, fraction = ""] = String(value).split(".");
  if (fraction.length > 6 || whole.includes("e") || fraction.includes("e")) {
    throw new RangeError("Up to six decimal places supported");
  }
  return BigInt(whole) * million + BigInt(fraction.padEnd(6, "0"));
}

export function validRate(value: unknown): value is number {
  if (typeof value !== "number") return false;
  try { scaled(value); return true; } catch { return false; }
}

export function charge(tokens: bigint, perMillion: number): bigint {
  if (tokens < zero) throw new RangeError("Negative token count");
  return tokens * scaled(perMillion) * BigInt(10);
}

// Percentages supplied by the form have up to six decimal places.
export function portion(count: bigint, percent: number) {
  if (percent > 100) throw new RangeError("Percentage exceeds 100");
  return count * scaled(percent) / (million * BigInt(100));
}

export function usd(units: bigint): string {
  const magnitude = units < zero ? -units : units;
  const fraction = String(magnitude % dollar).padStart(13, "0").replace(/0+$/, "");
  return (units < zero ? "-" : "") + String(magnitude / dollar) + (fraction ? "." + fraction : "");
}

export function totals(baseline: bigint, optimized: bigint) {
  const savings = baseline - optimized;
  const year = BigInt(12);
  return {
    baseline, optimized, savings,
    annualBaseline: baseline * year, annualOptimized: optimized * year, annualSavings: savings * year,
    percent: baseline === zero ? 0 : Number(savings * BigInt(100) * million / baseline) / 1e6,
  };
}
