/**
 * Exports: a standalone SVG file and LaTeX for Josh Parsons's `begriff`
 * package (\BGassert, \BGcontent, \BGnot, \BGquant, \BGconditional, \BGterm).
 */
import type { Frege, Judgement, Letter } from "./model";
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

function texLetter(l: Letter): string {
  return l.bound ? `\\mathfrak{${l.name}}` : l.name;
}

function texContent(node: Extract<Frege, { k: "atom" | "ident" }>): string {
  if (node.k === "ident") return `(${texLetter(node.l)} \\equiv ${texLetter(node.r)})`;
  if (node.args.length === 0) return texLetter(node.pred);
  return `${texLetter(node.pred)}(${node.args.map(texLetter).join(", ")})`;
}

function texNode(node: Frege): string {
  switch (node.k) {
    case "atom":
    case "ident":
      return `\\BGterm{${texContent(node)}}`;
    case "not":
      return `\\BGnot ${texNode(node.body)}`;
    case "all":
      return `\\BGquant{\\mathfrak{${node.v}}} ${texNode(node.body)}`;
    case "cond":
      return `\\BGconditional{${texNode(node.sub)}}{${texNode(node.sup)}}`;
  }
}

/**
 * LaTeX for the begriff package, in maths mode. \BGconditional takes the
 * antecedent (subcomponent) first. Gothic letters need \mathfrak from amssymb.
 */
export function toBegriff(j: Judgement, modern?: string): string {
  const lines = ["% \\usepackage{amssymb}", "% \\usepackage{begriff}"];
  if (modern) lines.push(`% ${modern}`);
  lines.push(`\\[ ${j.asserted ? "\\BGassert" : "\\BGcontent"} ${texNode(j.content)} \\]`);
  return lines.join("\n");
}
