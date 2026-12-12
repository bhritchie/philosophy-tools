/**
 * Exports: a standalone SVG file, and LaTeX for two packages:
 *
 * - Josh Parsons's `begriff` (\BGassert, \BGcontent, \BGnot, \BGquant,
 *   \BGconditional{antecedent}{consequent}, \BGterm), for 1879.
 * - Marcus Rossberg's `grundgesetze` (\GGjudge, \GGcontent, \GGnot, \GGquant,
 *   \GGconditional{antecedent}{consequent}, \GGterm, \GGbracket), for 1893.
 *
 * Neither package has a value-range sign; the smooth breathing is
 * approximated with \acute over the vowel.
 */
import type { Frege, Judgement, Letter, Term } from "./model";
import type { Diagram } from "./layout";

/** Fonts for diagram text. The maths fonts supply the Gothic letters that Gentium Plus lacks. */
export const DIAGRAM_FONTS = `"Gentium Plus", "STIX Two Math", "Cambria Math", "Noto Sans Math", "Times New Roman", serif`;

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface SvgOptions {
  /** Stroke and text colour. Defaults to black, for files. */
  color?: string;
  /** Background fill; none by default. */
  background?: string;
  title?: string;
  description?: string;
  /** Scale factor for width and height (the view box is unchanged). */
  scale?: number;
}

export function toSvg(d: Diagram, o: SvgOptions = {}): string {
  const color = o.color ?? "#000";
  const scale = o.scale ?? 1;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(d.width * scale)}" height="${Math.ceil(d.height * scale)}" viewBox="0 0 ${d.width} ${d.height}" role="img">`,
  ];
  if (o.title) parts.push(`<title>${escapeXml(o.title)}</title>`);
  if (o.description) parts.push(`<desc>${escapeXml(o.description)}</desc>`);
  if (o.background) parts.push(`<rect width="100%" height="100%" fill="${o.background}"/>`);
  parts.push(`<g fill="none" stroke="${color}" stroke-linecap="square">`);
  for (const s of d.strokes) {
    if (s.kind === "line") parts.push(`<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke-width="${s.width}"/>`);
    else parts.push(`<path d="${s.d}" stroke-width="${s.width}" stroke-linecap="butt"/>`);
  }
  parts.push(`</g>`, `<g fill="${color}" font-family="${escapeXml(DIAGRAM_FONTS)}">`);
  for (const t of d.texts) {
    const style = t.italic ? ` font-style="italic"` : "";
    const anchor = t.anchor === "middle" ? ` text-anchor="middle"` : "";
    parts.push(`<text x="${t.x}" y="${t.y}" font-size="${t.size}"${style}${anchor}>${escapeXml(t.text)}</text>`);
  }
  parts.push(`</g>`, `</svg>`);
  return parts.join("\n");
}

const GREEK_TEX: Record<string, string> = {
  ε: "\\varepsilon",
  α: "\\alpha",
  η: "\\eta",
  ι: "\\iota",
  ο: "o",
  υ: "\\upsilon",
  ω: "\\omega",
};

function texLetter(l: Letter): string {
  if (l.greek) return GREEK_TEX[l.greek] ?? l.greek;
  return l.bound ? `\\mathfrak{${l.name}}` : l.name;
}

type Package = "begriff" | "grundgesetze";

const MACROS: Record<Package, { judge: string; content: string; not: string; quant: string; cond: string; term: string; bracket: (s: string) => string }> = {
  begriff: {
    judge: "\\BGassert",
    content: "\\BGcontent",
    not: "\\BGnot",
    quant: "\\BGquant",
    cond: "\\BGconditional",
    term: "\\BGterm",
    bracket: (s) => `\\BGbracket{${s}}`,
  },
  grundgesetze: {
    judge: "\\GGjudge",
    content: "\\GGcontent",
    not: "\\GGnot",
    quant: "\\GGquant",
    cond: "\\GGconditional",
    term: "\\GGterm",
    bracket: (s) => `\\GGbracket{${s}}`,
  },
};

function texAtom(pred: Letter, args: Letter[]): string {
  if (args.length === 0) return texLetter(pred);
  return `${texLetter(pred)}(${args.map(texLetter).join(", ")})`;
}

function texNode(node: Frege, pkg: Package): string {
  const m = MACROS[pkg];
  const term = (t: Term): string => {
    if (t.k === "letter") return texLetter(t.letter);
    const body = t.body.k === "atom" ? texAtom(t.body.pred, t.body.args) : m.bracket(texNode(t.body, pkg));
    return t.k === "vr" ? `\\acute{${GREEK_TEX[t.vowel] ?? t.vowel}}${body}` : body;
  };
  switch (node.k) {
    case "atom":
      return `${m.term}{${texAtom(node.pred, node.args)}}`;
    case "ident": {
      const sign = node.sign === "≡" ? "\\equiv" : "=";
      const inner = `${term(node.l)} ${sign} ${term(node.r)}`;
      // Sides holding diagrams are bracketed in place, as in the grundgesetze manual's examples.
      const plain = [node.l, node.r].every((t) => t.k === "letter" || t.body.k === "atom");
      if (!plain) return inner;
      return `${m.term}{${node.sign === "≡" ? `(${inner})` : inner}}`;
    }
    case "not":
      return `${m.not} ${texNode(node.body, pkg)}`;
    case "all":
      return `${m.quant}{\\mathfrak{${node.v}}} ${texNode(node.body, pkg)}`;
    case "cond":
      return `${m.cond}{${texNode(node.sub, pkg)}}{${texNode(node.sup, pkg)}}`;
  }
}

function texJudgement(j: Judgement, pkg: Package, modern?: string): string {
  const m = MACROS[pkg];
  const lines = ["% \\usepackage{amssymb}", `% \\usepackage{${pkg}}`];
  if (modern) lines.push(`% ${modern}`);
  lines.push(`\\[ ${j.asserted ? m.judge : m.content} ${texNode(j.content, pkg)} \\]`);
  return lines.join("\n");
}

/**
 * LaTeX for the begriff package, in maths mode. \BGconditional takes the
 * antecedent (subcomponent) first. Gothic letters need \mathfrak from amssymb.
 */
export function toBegriff(j: Judgement, modern?: string): string {
  return texJudgement(j, "begriff", modern);
}

/** LaTeX for the grundgesetze package, in maths mode. */
export function toGrundgesetze(j: Judgement, modern?: string): string {
  return texJudgement(j, "grundgesetze", modern);
}
