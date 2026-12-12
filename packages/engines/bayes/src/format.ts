/** Reading probabilities in and writing them out. */

/**
 * Read a probability typed by a person. Accepts "5%", "0.05", ".05", "1/20",
 * "1 in 20", and plain numbers above 1 up to 100 as percentages ("5" is 5%).
 * Undefined if it isn't a probability.
 */
export function parseProbability(text: string): number | undefined {
  const t = text.trim().replace(/,/g, "").replace(/\s+/g, " ");
  if (t === "") return undefined;
  const num = "(\\d+(?:\\.\\d*)?|\\.\\d+)";
  let m = new RegExp(`^${num} ?%$`).exec(t);
  if (m) return check(Number(m[1]) / 100);
  m = new RegExp(`^${num} ?(?:/|in) ?${num}$`, "i").exec(t);
  if (m) {
    const d = Number(m[2]);
    return d === 0 ? undefined : check(Number(m[1]) / d);
  }
  m = new RegExp(`^${num}$`).exec(t);
  if (m) {
    const n = Number(m[1]);
    return n <= 1 ? n : check(n / 100);
  }
  return undefined;
}

function check(p: number): number | undefined {
  return Number.isFinite(p) && p >= 0 && p <= 1 ? p : undefined;
}

function trim(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/**
 * A probability as a percentage, rounded for reading but never shown as 0% or
 * 100% unless it is exactly that: 0.0917 → "9.2%", 0.000004 → "<0.001%".
 */
export function formatPercent(p: number): string {
  if (p <= 0) return "0%";
  if (p >= 1) return "100%";
  const pct = p * 100;
  if (pct < 0.001) return "<0.001%";
  if (pct > 99.999) return ">99.999%";
  if (pct < 1) return `${trim(pct.toPrecision(2))}%`;
  if (pct > 99) {
    const rest = Number((100 - pct).toPrecision(2));
    return `${trim((100 - rest).toFixed(4))}%`;
  }
  return `${trim(pct.toFixed(1))}%`;
}

/** A positive number for reading: 2 significant figures below 10, one decimal below 100, whole above. */
export function formatNumber(x: number): string {
  if (x === Number.POSITIVE_INFINITY) return "∞";
  if (x >= 100) return Math.round(x).toLocaleString("en-US");
  if (x >= 10) return trim(x.toFixed(1));
  return trim(x.toPrecision(2));
}

/** Odds as a ratio: 0.0101 → "1 : 99", 3 → "3 : 1", Infinity → "1 : 0". */
export function formatOdds(o: number): string {
  if (o === Number.POSITIVE_INFINITY) return "1 : 0";
  if (o === 0) return "0 : 1";
  if (o < 1) return `1 : ${formatNumber(1 / o)}`;
  return `${formatNumber(o)} : 1`;
}

/** Decibans with a sign: 10 → "+10 dB", −3.01 → "−3 dB". */
export function formatDecibans(db: number): string {
  if (db === Number.POSITIVE_INFINITY) return "+∞ dB";
  if (db === Number.NEGATIVE_INFINITY) return "−∞ dB";
  const r = Math.abs(db) < 10 ? Math.round(db * 10) / 10 : Math.round(db);
  if (r === 0) return "0 dB";
  return `${r > 0 ? "+" : "−"}${Math.abs(r)} dB`;
}

export interface Frequencies {
  population: number;
  /** How many have H. */
  h: number;
  /** How many have H and show the evidence. */
  hAndE: number;
  /** How many have ¬H. */
  notH: number;
  /** How many have ¬H and show the evidence. */
  notHAndE: number;
  /** True if some count was rounded. */
  approximate: boolean;
}

const EXACT_POPULATIONS = [100, 1000, 10_000];

function isWhole(x: number): boolean {
  return Math.abs(x - Math.round(x)) < 1e-6;
}

/**
 * The same update as counts of people ("natural frequencies"). Picks the
 * smallest of 100, 1,000 or 10,000 that makes every count whole; otherwise
 * the smallest population (from 1,000) where the H group shows the evidence
 * at least once, with counts rounded.
 */
export function naturalFrequencies(prior: number, ifH: number, ifNotH: number): Frequencies {
  const counts = (n: number) => ({
    h: n * prior,
    hAndE: n * prior * ifH,
    notH: n * (1 - prior),
    notHAndE: n * (1 - prior) * ifNotH,
  });
  for (const population of EXACT_POPULATIONS) {
    const c = counts(population);
    if (isWhole(c.h) && isWhole(c.hAndE) && isWhole(c.notHAndE)) {
      return { population, ...round(c), approximate: false };
    }
  }
  let population = 1000;
  while (population < 1e9 && Math.round(counts(population).hAndE) < 1 && prior * ifH > 0) population *= 10;
  return { population, ...round(counts(population)), approximate: true };
}

function round(c: { h: number; hAndE: number; notH: number; notHAndE: number }) {
  const h = Math.round(c.h);
  return { h, hAndE: Math.round(c.hAndE), notH: Math.round(c.h + c.notH) - h, notHAndE: Math.round(c.notHAndE) };
}
