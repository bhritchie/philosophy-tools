/**
 * Layout of Frege's two-dimensional notation, as a pure function from a
 * judgement to strokes and text in a coordinate space (units are CSS pixels at
 * the default size). Every stroke and text carries the id of the Frege node it
 * draws, so the page can highlight parts and screen readers can walk them.
 *
 * Each node is laid out on an axis: the content stroke it continues. A
 * condition keeps its supercomponent on its own axis and hangs the
 * subcomponent below, joined by the vertical condition stroke. The contents at
 * the ends of the strokes are lined up in one column, as in Frege's books.
 */
import { type Frege, type Judgement, type Letter, display } from "./model";

export interface Style {
  /** Size of content letters. */
  fontSize: number;
  /** Size of the Gothic letter in a concavity. */
  gothicSize: number;
  /** Line width of content, condition and negation strokes. */
  stroke: number;
  /** Line width of the judgement stroke. */
  judgementStroke: number;
  /** Half the height of the judgement stroke. */
  judgementHalf: number;
  /** Horizontal stroke before a condition or negation. */
  segment: number;
  /** Horizontal stroke holding a concavity. */
  concavitySegment: number;
  concavityWidth: number;
  concavityDepth: number;
  negationLength: number;
  /** Vertical gap between a supercomponent and its subcomponent. */
  rowGap: number;
  /** Shortest stroke leading to a content. */
  minLead: number;
  /** Gap between the end of a stroke and its content. */
  textGap: number;
  padding: number;
}

/** The 1879 style: thin content strokes and a heavier judgement stroke. */
export const STYLE_1879: Style = {
  fontSize: 19,
  gothicSize: 16,
  stroke: 1.3,
  judgementStroke: 2.6,
  judgementHalf: 11,
  segment: 16,
  concavitySegment: 28,
  concavityWidth: 14,
  concavityDepth: 7,
  negationLength: 8,
  rowGap: 12,
  minLead: 18,
  textGap: 7,
  padding: 8,
};

export type Stroke =
  | { kind: "line"; id: string; x1: number; y1: number; x2: number; y2: number; width: number }
  | { kind: "path"; id: string; d: string; width: number };

export interface Text {
  id: string;
  x: number;
  y: number;
  text: string;
  size: number;
  /** Content letters are set in italic; a concavity's Gothic letter upright. */
  italic: boolean;
  /** Content starts at x; a concavity's letter is centred on x. */
  anchor: "start" | "middle";
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Diagram {
  width: number;
  height: number;
  strokes: Stroke[];
  texts: Text[];
  /** Bounding box of every node, and of the judgement stroke under the id "j". */
  boxes: Record<string, Box>;
}

/** The id the judgement stroke carries. */
export const JUDGEMENT_ID = "j";

/** The text at the end of a content stroke: a sentence letter, F(a), or (c ≡ d). */
export function contentText(node: Extract<Frege, { k: "atom" | "ident" }>): string {
  if (node.k === "ident") return `(${display(node.l)} ≡ ${display(node.r)})`;
  if (node.args.length === 0) return display(node.pred);
  return `${display(node.pred)}(${node.args.map((a: Letter) => display(a)).join(", ")})`;
}

/** A width estimate. Text width only sets the size of the canvas, so a generous estimate is enough. */
export function estimateWidth(text: string, size: number): number {
  return Array.from(text).reduce((w, ch) => {
    const code = ch.codePointAt(0) ?? 0;
    const wide = code >= 0x1d504 || /[≡ΦΨ(),]/u.test(ch) ? 0.7 : /\s/u.test(ch) ? 0.3 : 0.58;
    return w + wide * size;
  }, 0);
}

interface Extent {
  up: number;
  down: number;
}

function measure(node: Frege, s: Style): Extent {
  switch (node.k) {
    case "atom":
    case "ident":
      return { up: s.fontSize * 0.5, down: s.fontSize * 0.55 };
    case "not": {
      const b = measure(node.body, s);
      return { up: b.up, down: Math.max(b.down, s.negationLength + 2) };
    }
    case "all": {
      const b = measure(node.body, s);
      return { up: Math.max(b.up, s.gothicSize * 0.95), down: Math.max(b.down, s.concavityDepth + 2) };
    }
    case "cond": {
      const sup = measure(node.sup, s);
      const sub = measure(node.sub, s);
      return { up: sup.up, down: sup.down + s.rowGap + sub.up + sub.down };
    }
  }
}

const round = (n: number) => Math.round(n * 100) / 100;

export function layout(judgement: Judgement, s: Style = STYLE_1879): Diagram {
  const strokes: Stroke[] = [];
  const texts: Text[] = [];
  const leaves: { node: Extract<Frege, { k: "atom" | "ident" }>; x: number; y: number }[] = [];

  const line = (id: string, x1: number, y1: number, x2: number, y2: number, width = s.stroke) =>
    strokes.push({ kind: "line", id, x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2), width });

  function place(node: Frege, x: number, y: number) {
    switch (node.k) {
      case "atom":
      case "ident":
        leaves.push({ node, x, y });
        return;
      case "not": {
        line(node.id, x, y, x + s.segment, y);
        const mid = x + s.segment / 2;
        line(node.id, mid, y, mid, y + s.negationLength);
        place(node.body, x + s.segment, y);
        return;
      }
      case "all": {
        const mid = x + s.concavitySegment / 2;
        const a = mid - s.concavityWidth / 2;
        const b = mid + s.concavityWidth / 2;
        const d = s.concavityDepth * 1.33;
        strokes.push({
          kind: "path",
          id: node.id,
          d: `M${round(x)} ${round(y)}H${round(a)}C${round(a)} ${round(y + d)} ${round(b)} ${round(y + d)} ${round(b)} ${round(y)}H${round(x + s.concavitySegment)}`,
          width: s.stroke,
        });
        texts.push({ id: node.id, x: round(mid), y: round(y - 3), text: display({ name: node.v, bound: true }), size: s.gothicSize, italic: false, anchor: "middle" });
        place(node.body, x + s.concavitySegment, y);
        return;
      }
      case "cond": {
        const corner = x + s.segment;
        const sup = measure(node.sup, s);
        const sub = measure(node.sub, s);
        const subY = y + sup.down + s.rowGap + sub.up;
        line(node.id, x, y, corner, y);
        line(node.id, corner, y, corner, subY);
        place(node.sup, corner, y);
        place(node.sub, corner, subY);
        return;
      }
    }
  }

  const extent = measure(judgement.content, s);
  const up = Math.max(extent.up, s.judgementHalf);
  const x0 = s.padding + s.judgementStroke / 2;
  const y0 = s.padding + up;
  if (judgement.asserted) line(JUDGEMENT_ID, x0, y0 - s.judgementHalf, x0, y0 + s.judgementHalf, s.judgementStroke);
  place(judgement.content, x0, y0);

  const column = Math.max(...leaves.map((l) => l.x + s.minLead));
  let right = column;
  for (const leaf of leaves) {
    line(leaf.node.id, leaf.x, leaf.y, column, leaf.y);
    const text = contentText(leaf.node);
    const tx = column + s.textGap;
    texts.push({ id: leaf.node.id, x: round(tx), y: round(leaf.y + s.fontSize * 0.32), text, size: s.fontSize, italic: true, anchor: "start" });
    right = Math.max(right, tx + estimateWidth(text, s.fontSize));
  }

  const width = Math.ceil(right + s.padding);
  const height = Math.ceil(y0 + Math.max(extent.down, s.judgementHalf) + s.padding);
  return { width, height, strokes, texts, boxes: boxesOf(strokes, texts, s) };
}

/** Bounding boxes per node id, including everything drawn by the node's descendants. */
function boxesOf(strokes: Stroke[], texts: Text[], s: Style): Record<string, Box> {
  const raw = new Map<string, { x1: number; y1: number; x2: number; y2: number }>();
  const grow = (id: string, x1: number, y1: number, x2: number, y2: number) => {
    // Credit the box to the node and every ancestor ("0.1.0" → "0.1" → "0").
    const parts = id.split(".");
    for (let n = parts.length; n >= 1; n--) {
      const key = parts.slice(0, n).join(".");
      const b = raw.get(key);
      raw.set(key, b ? { x1: Math.min(b.x1, x1), y1: Math.min(b.y1, y1), x2: Math.max(b.x2, x2), y2: Math.max(b.y2, y2) } : { x1, y1, x2, y2 });
    }
  };
  for (const st of strokes) {
    if (st.kind === "line") grow(st.id, Math.min(st.x1, st.x2), Math.min(st.y1, st.y2), Math.max(st.x1, st.x2), Math.max(st.y1, st.y2));
    else {
      const nums = st.d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      const xs = [nums[0] ?? 0, nums[nums.length - 1] ?? 0];
      const y = nums[1] ?? 0;
      grow(st.id, Math.min(...xs), y, Math.max(...xs), y + s.concavityDepth);
    }
  }
  for (const t of texts) {
    const w = estimateWidth(t.text, t.size);
    const left = t.anchor === "start" ? t.x : t.x - w / 2;
    grow(t.id, left, t.y - t.size * 0.8, left + w, t.y + t.size * 0.25);
  }
  const out: Record<string, Box> = {};
  for (const [id, b] of raw) out[id] = { x: round(b.x1), y: round(b.y1), width: round(b.x2 - b.x1), height: round(b.y2 - b.y1) };
  return out;
}
