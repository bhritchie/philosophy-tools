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
 * A content can itself hold diagrams: a value-range ἐ(…) or, in Grundgesetze,
 * a sentence in brackets standing for its truth-value.
 */
import { type Frege, type Judgement, type Letter, type Profile, type Term, breathing, display } from "./model";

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
  /** Identity of content is bracketed in 1879: (c ≡ d). */
  bracketIdentity: boolean;
}

/** The 1879 style: thin content strokes and a heavier, taller judgement stroke. */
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
  bracketIdentity: true,
};

/** The 1893 style: lighter strokes, a shorter judgement stroke, and identity without brackets. */
export const STYLE_1893: Style = {
  ...STYLE_1879,
  stroke: 1,
  judgementStroke: 1.6,
  judgementHalf: 9,
  segment: 14,
  concavitySegment: 26,
  concavityDepth: 6,
  negationLength: 7,
  rowGap: 10,
  bracketIdentity: false,
};

export const STYLES: Record<Profile, Style> = { "1879": STYLE_1879, "1893": STYLE_1893 };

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

function atomText(pred: Letter, args: Letter[]): string {
  if (args.length === 0) return display(pred);
  return `${display(pred)}(${args.map((a) => display(a)).join(", ")})`;
}

/**
 * A width estimate, tuned to Gentium Plus italic. Text inside a bracketed
 * identity sets where the closing bracket goes, so the estimate errs only
 * slightly on the wide side.
 */
export function estimateWidth(text: string, size: number): number {
  return Array.from(text.normalize("NFC")).reduce((w, ch) => {
    const code = ch.codePointAt(0) ?? 0;
    let em: number;
    if (/\p{M}/u.test(ch)) em = 0;
    else if (code >= 0x1d504) em = 0.6;
    else if (/[ΦΨ≡=]/u.test(ch)) em = 0.56;
    else if (/[()]/u.test(ch)) em = 0.3;
    else if (/[,\s]/u.test(ch)) em = 0.24;
    else if (/\p{Lu}/u.test(ch)) em = 0.58;
    else em = 0.42;
    return w + em * size;
  }, 0);
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Strokes and texts laid out on an axis at y = 0, starting at x = 0. */
interface Fragment {
  strokes: Stroke[];
  texts: Text[];
  width: number;
  up: number;
  down: number;
}

function shift(f: Fragment, dx: number, dy: number): Fragment {
  return {
    ...f,
    strokes: f.strokes.map((s) =>
      s.kind === "line"
        ? { ...s, x1: round(s.x1 + dx), x2: round(s.x2 + dx), y1: round(s.y1 + dy), y2: round(s.y2 + dy) }
        : { ...s, d: shiftPath(s.d, dx, dy) },
    ),
    texts: f.texts.map((t) => ({ ...t, x: round(t.x + dx), y: round(t.y + dy) })),
  };
}

/** Paths here use only absolute M, H, C and Q commands. */
export function shiftPath(d: string, dx: number, dy: number): string {
  return d.replace(/([MHCQ])([^MHCQ]*)/g, (_, cmd: string, args: string) => {
    const nums = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    const moved = cmd === "H" ? nums.map((n) => round(n + dx)) : nums.map((n, i) => round(n + (i % 2 === 0 ? dx : dy)));
    return `${cmd}${moved.join(" ")}`;
  });
}

/** Every point of a path (H points reuse the last y). */
function pathPoints(d: string): [number, number][] {
  const points: [number, number][] = [];
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MHCQ])([^MHCQ]*)/g)) {
    const nums = (args as string).trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === "H") for (const x of nums) points.push([x, y]);
    else
      for (let i = 0; i + 1 < nums.length; i += 2) {
        y = nums[i + 1] as number;
        points.push([nums[i] as number, y]);
      }
  }
  return points;
}

class Builder {
  private readonly inlines = new Map<string, Fragment>();
  constructor(private readonly s: Style) {}

  /** A run of text and nested diagrams at the end of a content stroke. */
  inline(node: Extract<Frege, { k: "atom" | "ident" }>): Fragment {
    const cached = this.inlines.get(node.id);
    if (cached) return cached;
    const s = this.s;
    const strokes: Stroke[] = [];
    const texts: Text[] = [];
    let x = 0;
    let up = s.fontSize * 0.5;
    let down = s.fontSize * 0.55;
    let open: Text | undefined;
    const text = (t: string, id: string) => {
      // Consecutive text of the same node is one run.
      if (open && open.id === id) open.text += t;
      else {
        open = { id, x: round(x), y: round(s.fontSize * 0.32), text: t, size: s.fontSize, italic: true, anchor: "start" };
        texts.push(open);
      }
      x += estimateWidth(t, s.fontSize);
    };
    const bracket = (open: boolean, id: string, top: number, bottom: number) => {
      // A tall bracket drawn as a curve, so it can enclose a diagram of any height.
      const w = 6;
      const [a, b] = open ? [x + w, x - 1] : [x + 1, x + w + 2];
      strokes.push({
        kind: "path",
        id,
        d: `M${round(a)} ${round(top)}Q${round(b)} ${round((top + bottom) / 2)} ${round(a)} ${round(bottom)}`,
        width: s.stroke,
      });
      x += w + 3;
    };
    const nested = (body: Frege, id: string) => {
      open = undefined;
      const f = this.content(body);
      const top = -f.up - 3;
      const bottom = f.down + 3;
      bracket(true, id, top, bottom);
      const placed = shift(f, x, 0);
      strokes.push(...placed.strokes);
      texts.push(...placed.texts);
      x += f.width + 2;
      bracket(false, id, top, bottom);
      open = undefined;
      up = Math.max(up, -top);
      down = Math.max(down, bottom);
    };
    /** In Grundgesetze a lone sentence letter names its truth-value only behind a horizontal: (—a). */
    const horizontal = (body: Extract<Frege, { k: "atom" }>, id: string) => {
      open = undefined;
      const top = -s.fontSize * 0.5 - 3;
      const bottom = s.fontSize * 0.55 + 3;
      bracket(true, id, top, bottom);
      strokes.push({ kind: "line", id, x1: round(x), y1: 0, x2: round(x + s.segment), y2: 0, width: s.stroke });
      x += s.segment + 2;
      text(atomText(body.pred, body.args), id);
      open = undefined;
      x += 1;
      bracket(false, id, top, bottom);
      open = undefined;
      up = Math.max(up, -top);
      down = Math.max(down, bottom);
    };
    const term = (t: Term) => {
      if (t.k === "letter") return text(display(t.letter), node.id);
      if (t.k === "vr") text(breathing(t.vowel), node.id);
      if (t.body.k === "atom") {
        if (t.k === "truth" && !s.bracketIdentity) return horizontal(t.body, node.id);
        return text(atomText(t.body.pred, t.body.args), node.id);
      }
      nested(t.body, node.id);
    };
    if (node.k === "atom") text(atomText(node.pred, node.args), node.id);
    else {
      if (s.bracketIdentity) text("(", node.id);
      term(node.l);
      if (node.l.k === "truth" || node.r.k === "truth") {
        // Between brackets, fixed gaps look even where an estimated space would not.
        open = undefined;
        x += 5;
        text(node.sign, node.id);
        open = undefined;
        x += 5;
      } else text(` ${node.sign} `, node.id);
      term(node.r);
      if (s.bracketIdentity) text(")", node.id);
    }
    const f = { strokes, texts, width: x, up, down };
    this.inlines.set(node.id, f);
    return f;
  }

  measure(node: Frege): { up: number; down: number } {
    const s = this.s;
    switch (node.k) {
      case "atom":
      case "ident": {
        const f = this.inline(node);
        return { up: f.up, down: f.down };
      }
      case "not": {
        const b = this.measure(node.body);
        return { up: b.up, down: Math.max(b.down, s.negationLength + 2) };
      }
      case "all": {
        const b = this.measure(node.body);
        return { up: Math.max(b.up, s.gothicSize * 0.95), down: Math.max(b.down, s.concavityDepth + 2) };
      }
      case "cond": {
        const sup = this.measure(node.sup);
        const sub = this.measure(node.sub);
        return { up: sup.up, down: sup.down + s.rowGap + sub.up + sub.down };
      }
    }
  }

  /** A node's diagram from its first stroke to the ends of its contents. */
  content(root: Frege): Fragment {
    const s = this.s;
    const strokes: Stroke[] = [];
    const texts: Text[] = [];
    const leaves: { node: Extract<Frege, { k: "atom" | "ident" }>; x: number; y: number }[] = [];
    const line = (id: string, x1: number, y1: number, x2: number, y2: number) =>
      strokes.push({ kind: "line", id, x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2), width: s.stroke });

    const place = (node: Frege, x: number, y: number) => {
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
          const sup = this.measure(node.sup);
          const sub = this.measure(node.sub);
          const subY = y + sup.down + s.rowGap + sub.up;
          line(node.id, x, y, corner, y);
          line(node.id, corner, y, corner, subY);
          place(node.sup, corner, y);
          place(node.sub, corner, subY);
          return;
        }
      }
    };

    place(root, 0, 0);
    const column = Math.max(...leaves.map((l) => l.x + s.minLead));
    let right = column;
    for (const leaf of leaves) {
      line(leaf.node.id, leaf.x, leaf.y, column, leaf.y);
      const f = shift(this.inline(leaf.node), column + s.textGap, leaf.y);
      strokes.push(...f.strokes);
      texts.push(...f.texts);
      right = Math.max(right, column + s.textGap + f.width);
    }
    const m = this.measure(root);
    return { strokes, texts, width: right, up: m.up, down: m.down };
  }
}

export function layout(judgement: Judgement, s: Style = STYLE_1879): Diagram {
  const f = new Builder(s).content(judgement.content);
  const up = Math.max(f.up, s.judgementHalf);
  const x0 = s.padding + s.judgementStroke / 2;
  const y0 = s.padding + up;
  const placed = shift(f, x0, y0);
  const strokes: Stroke[] = [];
  if (judgement.asserted) {
    strokes.push({ kind: "line", id: JUDGEMENT_ID, x1: round(x0), y1: round(y0 - s.judgementHalf), x2: round(x0), y2: round(y0 + s.judgementHalf), width: s.judgementStroke });
  }
  strokes.push(...placed.strokes);
  const width = Math.ceil(x0 + f.width + s.padding);
  const height = Math.ceil(y0 + Math.max(f.down, s.judgementHalf) + s.padding);
  return { width, height, strokes, texts: placed.texts, boxes: boxesOf(strokes, placed.texts) };
}

/** Bounding boxes per node id, including everything drawn by the node's descendants. */
function boxesOf(strokes: Stroke[], texts: Text[]): Record<string, Box> {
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
      const pts = pathPoints(st.d);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      grow(st.id, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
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
