/**
 * What a Venn diagram of the premises shows, computed from the models where
 * the premises hold: a region is shaded when it is empty in every such model,
 * and a requirement that something exist ("some S are P", or a term assumed
 * non-empty) is marked in whichever of its regions are left unshaded. One
 * region left: an × in it. Two: an × on the line between them. More: a note.
 */
import { type Argument, type Profile, termsOf } from "./model";
import { premiseModels } from "./semantics";

export interface VennMark {
  /** Regions (as bitmasks over `terms`) the × stands for; one or two. */
  regions: number[];
}

export interface VennPicture {
  /** Terms in drawing order: bit 0 is the first circle. */
  terms: string[];
  shaded: number[];
  marks: VennMark[];
  /** Requirements that couldn't be drawn as a single ×, as the terms that must be non-empty. */
  unplaced: string[][];
  /** No model satisfies the premises. */
  inconsistent: boolean;
}

/** Reindex: `order` lists the argument's terms in drawing order. */
export function premisePicture(arg: Argument, profile: Profile, order: string[] = termsOf(arg)): VennPicture {
  const terms = order;
  const regions = 2 ** terms.length;
  const bit = (t: string) => 1 << terms.indexOf(t);
  const ms = [...premiseModels(arg, profile)].map((m) => {
    // Map each model's regions onto drawing order.
    const inhabited = Array.from({ length: regions }, () => false);
    m.inhabited.forEach((on, r) => {
      if (!on) return;
      let mapped = 0;
      m.terms.forEach((t, i) => {
        if ((r >> i) % 2 === 1) mapped |= bit(t);
      });
      inhabited[mapped] = true;
    });
    return inhabited;
  });
  if (ms.length === 0) return { terms, shaded: [], marks: [], unplaced: [], inconsistent: true };
  const shaded = Array.from({ length: regions }, (_, r) => r).filter((r) => ms.every((m) => !m[r]));
  const requirements: { regions: number[]; terms: string[] }[] = [];
  for (const p of arg.premises) {
    const s = bit(p.subject);
    const q = bit(p.predicate);
    if (p.form === "I") requirements.push({ regions: range(regions).filter((r) => (r & s) && (r & q)), terms: [p.subject, p.predicate] });
    if (p.form === "O" && profile !== "medieval") {
      requirements.push({ regions: range(regions).filter((r) => (r & s) && !(r & q)), terms: [p.subject] });
    }
    if (p.form === "A" && profile === "medieval") requirements.push({ regions: range(regions).filter((r) => r & s), terms: [p.subject] });
  }
  if (profile === "nonempty") {
    for (const t of terms) requirements.push({ regions: range(regions).filter((r) => r & bit(t)), terms: [t] });
  }
  const marks: VennMark[] = [];
  const unplaced: string[][] = [];
  for (const req of requirements) {
    const open = req.regions.filter((r) => !shaded.includes(r));
    // Already shown by another mark inside these regions?
    if (marks.some((m) => m.regions.every((r) => open.includes(r)))) continue;
    const [a, b] = open;
    const adjacent = a !== undefined && b !== undefined && Number.isInteger(Math.log2(a ^ b));
    if (open.length === 1 || (open.length === 2 && adjacent)) marks.push({ regions: open });
    else if (open.length >= 2) unplaced.push(req.terms);
  }
  return { terms, shaded, marks, unplaced, inconsistent: false };
}

function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}
