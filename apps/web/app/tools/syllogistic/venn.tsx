import { useId } from "react";

/**
 * A two- or three-circle Venn diagram. Regions are bitmasks over the circles
 * in drawing order: bit 0 the left circle, bit 1 the right, bit 2 the bottom.
 * Shaded regions are empty; an × in a region says something is there, and an
 * × on a line says something is in one of the two regions it separates.
 */

interface Circle {
  x: number;
  y: number;
  r: number;
  /** Where the term's name goes. */
  lx: number;
  ly: number;
  anchor: "start" | "middle" | "end";
}

const W = 340;
const H3 = 300;
const H2 = 230;

const THREE: Circle[] = [
  { x: 132, y: 118, r: 74, lx: 60, ly: 36, anchor: "end" },
  { x: 208, y: 118, r: 74, lx: 280, ly: 36, anchor: "start" },
  { x: 170, y: 184, r: 74, lx: 170, ly: 286, anchor: "middle" },
];

const TWO: Circle[] = [
  { x: 132, y: 118, r: 80, lx: 64, ly: 28, anchor: "end" },
  { x: 208, y: 118, r: 80, lx: 276, ly: 28, anchor: "start" },
];

function inside(c: Circle, x: number, y: number): boolean {
  return Math.hypot(x - c.x, y - c.y) < c.r;
}

function regionAt(circles: Circle[], x: number, y: number): number {
  return circles.reduce((r, c, i) => (inside(c, x, y) ? r | (1 << i) : r), 0);
}

/** The point of a region furthest from every circle's edge. */
function centreOf(circles: Circle[], region: number, height: number): [number, number] {
  let best: [number, number] = [20, 20];
  let bestD = -1;
  for (let x = 8; x < W - 8; x += 3) {
    for (let y = 8; y < height - 8; y += 3) {
      if (regionAt(circles, x, y) !== region) continue;
      let d = Math.min(...circles.map((c) => Math.abs(Math.hypot(x - c.x, y - c.y) - c.r)));
      if (region === 0) d = Math.min(d, x, y, W - x, height - y);
      if (d > bestD) {
        bestD = d;
        best = [x, y];
      }
    }
  }
  return best;
}

/** A point on the circle that separates regions a and b, as far as possible from the other edges. */
function lineBetween(circles: Circle[], a: number, b: number): [number, number] {
  const k = Math.log2(a ^ b);
  const c = circles[k] as Circle;
  let best: [number, number] = [c.x, c.y - c.r];
  let bestD = -1;
  for (let deg = 0; deg < 360; deg += 1) {
    const x = c.x + c.r * Math.cos((deg * Math.PI) / 180);
    const y = c.y + c.r * Math.sin((deg * Math.PI) / 180);
    const others = circles.filter((_, i) => i !== k);
    const ok = circles.every((o, i) => i === k || inside(o, x, y) === ((a >> i) % 2 === 1));
    if (!ok) continue;
    const d = Math.min(...others.map((o) => Math.abs(Math.hypot(x - o.x, y - o.y) - o.r)));
    if (d > bestD) {
      bestD = d;
      best = [x, y];
    }
  }
  return best;
}

const cache = new Map<string, [number, number]>();
function cached(key: string, f: () => [number, number]): [number, number] {
  let v = cache.get(key);
  if (!v) {
    v = f();
    cache.set(key, v);
  }
  return v;
}

export interface VennProps {
  /** Term names in drawing order (two or three). */
  labels: string[];
  shaded: number[];
  /** Each × stands for one region, or two adjacent ones (drawn on the line between them). */
  marks: number[][];
  /** Spoken description. */
  description: string;
  testId?: string;
}

export function Venn({ labels, shaded, marks, description, testId }: VennProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const circles = labels.length === 3 ? THREE : TWO;
  const height = labels.length === 3 ? H3 : H2;
  const regions = Array.from({ length: 2 ** circles.length }, (_, r) => r);
  const n = circles.length;

  function region(r: number) {
    // Nest clips (inside a circle) and masks (outside it): their effects intersect.
    let node = <rect x={0} y={0} width={W} height={height} className="fill-foreground/20" />;
    circles.forEach((_, i) => {
      node = (r >> i) % 2 === 1 ? <g clipPath={`url(#${uid}c${i})`}>{node}</g> : <g mask={`url(#${uid}m${i})`}>{node}</g>;
    });
    return <g key={r} data-region={r}>{node}</g>;
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="h-auto w-full max-w-[22rem]"
      role="img"
      aria-label={description}
      data-testid={testId}
    >
      <defs>
        {circles.map((c, i) => (
          <clipPath key={`c${i}`} id={`${uid}c${i}`}>
            <circle cx={c.x} cy={c.y} r={c.r} />
          </clipPath>
        ))}
        {circles.map((c, i) => (
          <mask key={`m${i}`} id={`${uid}m${i}`}>
            <rect x={0} y={0} width={W} height={height} fill="white" />
            <circle cx={c.x} cy={c.y} r={c.r} fill="black" />
          </mask>
        ))}
      </defs>
      <rect x={1} y={1} width={W - 2} height={height - 2} rx={6} className="fill-card stroke-border" />
      {regions.filter((r) => shaded.includes(r)).map(region)}
      {circles.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r={c.r} className="fill-none stroke-foreground" strokeWidth={1.5} />
      ))}
      {circles.map((c, i) => (
        <text key={i} x={c.lx} y={c.ly} textAnchor={c.anchor} className="fill-foreground font-sans text-[15px]">
          {labels[i]}
        </text>
      ))}
      {marks.map((m, i) => {
        const [a, b] = m as [number, number | undefined];
        const [x, y] =
          b === undefined
            ? cached(`${n}:${a}`, () => centreOf(circles, a, height))
            : cached(`${n}:${a}-${b}`, () => lineBetween(circles, a, b));
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-primary font-sans text-[22px] font-bold"
            data-mark={m.join("-")}
          >
            ×
          </text>
        );
      })}
    </svg>
  );
}

/** "Greeks that are men but not mortal", for a region over terms in drawing order. */
export function regionName(labels: string[], r: number): string {
  const ins = labels.filter((_, i) => (r >> i) % 2 === 1);
  const outs = labels.filter((_, i) => (r >> i) % 2 === 0);
  if (ins.length === 0) return `things that are none of ${labels.join(", ")}`;
  const [first, ...rest] = ins;
  const parts = [first as string];
  if (rest.length) parts.push(`that are ${rest.join(" and ")}`);
  if (outs.length) parts.push(`${rest.length ? "but" : "that are"} not ${outs.join(" or ")}`);
  return parts.join(" ");
}

export function describeVenn(labels: string[], shaded: number[], marks: number[][]): string {
  const parts = [`Venn diagram of ${labels.join(", ")}.`];
  if (shaded.length) parts.push(`Empty: ${shaded.map((r) => regionName(labels, r)).join("; ")}.`);
  for (const m of marks) parts.push(`Something is ${m.map((r) => `among ${regionName(labels, r)}`).join(" or ")}.`);
  return parts.join(" ");
}
