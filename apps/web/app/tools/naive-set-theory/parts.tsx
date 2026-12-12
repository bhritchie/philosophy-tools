import { type ReactNode, useId, useState } from "react";
import {
  type Value,
  describeRegion,
  hasse,
  parseVenn,
  regions,
  show,
  showVenn,
} from "@philosophy-tools/engine-naive-set-theory";
import { cn } from "@philosophy-tools/ui";

export const label = "font-sans text-sm font-semibold text-muted-foreground";
export const input =
  "min-h-11 w-full rounded-md border border-input bg-card px-3 font-serif text-[1.05rem] aria-[invalid=true]:border-destructive";
export const chip =
  "min-h-11 rounded-md border border-border bg-card px-3 font-sans text-[15px] hover:border-primary aria-pressed:border-primary aria-pressed:bg-muted";

// ------------------------------------------------------------------ Figure

/** A numbered figure: the picture, then an original caption. */
export function Figure({
  id,
  number,
  title,
  caption,
  children,
  wide,
}: {
  id?: string;
  number: string;
  title: string;
  caption: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <figure id={id} className={cn("my-10", !wide && "max-w-2xl")} data-testid={`figure-${number}`}>
      <div className="rounded-md border border-border bg-card p-4 sm:p-6">{children}</div>
      <figcaption className="mt-3 max-w-prose text-[1.02rem] leading-relaxed">
        <span className="small-caps-title text-primary">
          Figure {number}. {title}.
        </span>{" "}
        {caption}
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------ Nested boxes

/**
 * A set drawn as nested boxes: each pair of braces becomes a box, so the
 * difference between a, {a} and {{a}} is visible at a glance. The empty
 * set is an empty box.
 */
export function SetBox({ value, className }: { value: Value; className?: string }) {
  return (
    <span role="img" aria-label={show(value)} className={cn("inline-flex align-middle", className)}>
      <Box value={value} level={0} />
    </span>
  );
}

function Box({ value, level }: { value: Value; level: number }) {
  if (value.kind === "atom") {
    return (
      <span aria-hidden="true" className="px-0.5 text-[1.1rem] italic">
        {value.name}
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex min-h-8 min-w-7 items-center justify-center gap-1.5 rounded-[9px] border-[1.5px] px-1.5 py-1",
        level % 2 === 0 ? "border-primary bg-primary/[0.06]" : "border-primary/70 bg-card",
      )}
    >
      {value.members.map((m, i) => (
        <Box key={i} value={m} level={level + 1} />
      ))}
    </span>
  );
}

/** A set in both forms: braces above, boxes below. */
export function SetPicture({ value, name }: { value: Value; name?: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <SetBox value={value} />
      <span className="text-[1.02rem]">
        {name && <span className="italic">{name}&nbsp;=&nbsp;</span>}
        {show(value)}
      </span>
    </div>
  );
}

// ------------------------------------------------------------------ Venn diagrams

const W = 300;
const H = 220;
const CIRCLES: Record<2 | 3, { cx: number; cy: number; r: number; lx: number; ly: number }[]> = {
  2: [
    { cx: 118, cy: 112, r: 68, lx: 62, ly: 52 },
    { cx: 182, cy: 112, r: 68, lx: 238, ly: 52 },
  ],
  3: [
    { cx: 122, cy: 88, r: 60, lx: 56, ly: 40 },
    { cx: 178, cy: 88, r: 60, lx: 244, ly: 40 },
    { cx: 150, cy: 140, r: 60, lx: 222, ly: 200 },
  ],
};

/**
 * Two or three circles in a universe E, with the given regions shaded.
 * Regions are bitmasks: bit 0 is A, bit 1 is B, bit 2 is C.
 */
/** How a layer of shading is drawn. */
export type Fill = "solid" | "strong" | "hatch" | "hatch2";

export interface VennLayer {
  regions: readonly number[];
  fill: Fill;
  /** Hidden layers stay in the drawing at zero opacity, so they can fade in. */
  visible?: boolean;
}

const FILL_CLASS: Record<Fill, string> = {
  solid: "fill-primary/30",
  strong: "fill-primary/55",
  hatch: "",
  hatch2: "",
};

export function Venn({
  sets,
  shaded,
  layers,
  names = ["A", "B", "C"],
  title,
  description,
  className,
}: {
  sets: 2 | 3;
  shaded?: readonly number[];
  /** Several layers of shading, drawn in order; overrides `shaded`. */
  layers?: readonly VennLayer[];
  names?: readonly string[];
  title: string;
  /** Replaces the generated list of shaded regions in the accessible name. */
  description?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const circles = CIRCLES[sets];
  const drawn: readonly VennLayer[] = layers ?? [{ regions: shaded ?? [], fill: "solid" }];
  const final = drawn.filter((l) => l.visible !== false).at(-1)?.regions ?? [];
  const words =
    description ?? (final.length === 0 ? "nothing" : final.map((r) => describeRegion(r, sets)).join("; "));
  const region = (r: number, fill: Fill) => {
    let shape: ReactNode = (
      <rect
        x={6}
        y={6}
        width={W - 12}
        height={H - 12}
        rx={6}
        className={FILL_CLASS[fill]}
        fill={fill === "hatch" ? `url(#${uid}-h1)` : fill === "hatch2" ? `url(#${uid}-h2)` : undefined}
      />
    );
    circles.forEach((_, k) => {
      shape =
        r & (1 << k) ? (
          <g clipPath={`url(#${uid}-in${k})`}>{shape}</g>
        ) : (
          <g mask={`url(#${uid}-out${k})`}>{shape}</g>
        );
    });
    return (
      <g key={r} data-region={r}>
        {shape}
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${title}. Shaded: ${words}.`}
      className={cn("h-auto w-full max-w-[22rem]", className)}
    >
      <defs>
        {circles.map((c, k) => (
          <clipPath key={`in${k}`} id={`${uid}-in${k}`}>
            <circle cx={c.cx} cy={c.cy} r={c.r} />
          </clipPath>
        ))}
        {circles.map((c, k) => (
          <mask key={`out${k}`} id={`${uid}-out${k}`}>
            <rect x={0} y={0} width={W} height={H} fill="white" />
            <circle cx={c.cx} cy={c.cy} r={c.r} fill="black" />
          </mask>
        ))}
        <pattern id={`${uid}-h1`} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={9} className="stroke-primary" strokeWidth={2.2} />
        </pattern>
        <pattern id={`${uid}-h2`} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(-45)">
          <line x1={0} y1={0} x2={0} y2={9} className="stroke-foreground/55" strokeWidth={2.2} />
        </pattern>
      </defs>
      {drawn.map((layer, i) => (
        <g
          key={i}
          data-layer={layer.fill}
          aria-hidden="true"
          className="transition-opacity duration-500 motion-reduce:transition-none"
          opacity={layer.visible === false ? 0 : 1}
        >
          {layer.regions.map((r) => region(r, layer.fill))}
        </g>
      ))}
      <rect x={6} y={6} width={W - 12} height={H - 12} rx={6} className="fill-none stroke-muted-foreground" strokeWidth={1.2} />
      <text x={16} y={28} className="fill-muted-foreground font-serif text-[15px] italic">
        E
      </text>
      {circles.map((c, k) => (
        <g key={k}>
          <circle cx={c.cx} cy={c.cy} r={c.r} className="fill-none stroke-foreground" strokeWidth={1.6} />
          <text x={c.lx} y={c.ly} textAnchor="middle" className="fill-foreground font-serif text-[18px] italic">
            {names[k]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** A Venn diagram for an expression, with the expression underneath. */
export function VennOf({ expression, title }: { expression: string; title?: string }) {
  const parsed = parseVenn(expression);
  if (!parsed.ok) throw new Error(`Bad figure expression ${expression}: ${parsed.error}`);
  const sets = parsed.sets as 2 | 3;
  const text = showVenn(parsed.expr);
  return (
    <div className="flex flex-col items-center gap-1">
      <Venn sets={sets} shaded={regions(parsed.expr, sets)} title={title ?? text} />
      <span className="text-[1.1rem]">{text}</span>
    </div>
  );
}

const VENN_PRESETS = ["A ∪ B", "A ∩ B", "A − B", "A △ B", "A′", "A ∩ (B ∪ C)", "(A ∩ B) ∪ C", "(A ∪ B ∪ C)′"];
const VENN_SYMBOLS: { s: string; name: string }[] = [
  { s: "∪", name: "union" },
  { s: "∩", name: "intersection" },
  { s: "−", name: "difference" },
  { s: "△", name: "symmetric difference" },
  { s: "′", name: "complement" },
  { s: "(", name: "open bracket" },
  { s: ")", name: "close bracket" },
];

/** Type any expression in A, B, C and see the region it names. */
export function VennExplorer() {
  const [text, setText] = useState("A ∩ (B ∪ C)");
  const [last, setLast] = useState(() => {
    const p = parseVenn("A ∩ (B ∪ C)");
    return p.ok ? p : undefined;
  });
  const parsed = parseVenn(text);
  if (parsed.ok && (!last || showVenn(last.expr) !== showVenn(parsed.expr) || last.sets !== parsed.sets)) {
    setLast(parsed);
  }
  const shown = parsed.ok ? parsed : last;
  const errorId = useId();
  return (
    <div className="grid gap-5 sm:grid-cols-[1fr_1fr] sm:items-center">
      <div className="flex justify-center" data-testid="venn-explorer-diagram">
        {shown && (
          <Venn
            sets={shown.sets as 2 | 3}
            shaded={regions(shown.expr, shown.sets)}
            title={`Venn diagram of ${showVenn(shown.expr)}`}
          />
        )}
      </div>
      <div className="space-y-3">
        <label className="flex flex-col gap-1">
          <span className={label}>Expression in A, B, C</span>
          <input
            className={input}
            value={text}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={!parsed.ok}
            aria-describedby={errorId}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-7 gap-1.5">
          {VENN_SYMBOLS.map(({ s, name }) => (
            <button
              key={s}
              type="button"
              aria-label={`Insert ${name}`}
              className={cn(chip, "px-0 font-serif text-[1.05rem]")}
              onClick={() => setText((t) => t + s)}
            >
              {s}
            </button>
          ))}
        </div>
        <p id={errorId} aria-live="polite" className="min-h-6 font-sans text-[15px]" data-testid="venn-explorer-status">
          {parsed.ok ? (
            <span className="text-muted-foreground">
              Shaded: <span className="font-serif text-foreground">{showVenn(parsed.expr)}</span>
            </span>
          ) : (
            <span className="text-destructive">
              Column {parsed.column}: {parsed.error}
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {VENN_PRESETS.map((p) => (
            <button key={p} type="button" className={cn(chip, "font-serif")} onClick={() => setText(p)}>
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Power sets

const LETTERS = ["a", "b", "c", "d"];

/** The power set of {a, b, …} as a Hasse diagram; pick a subset to see what lies under it. */
export function PowerSetLattice() {
  const [n, setN] = useState(3);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const names = LETTERS.slice(0, n);
  const layout = hasse(names);
  const width = 560;
  const height = n === 0 ? 80 : 90 + n * 70;
  const pos = (m: number) => {
    const node = layout.nodes.find((x) => x.mask === m) as (typeof layout.nodes)[number];
    return { x: 20 + node.x * (width - 40), y: 30 + node.y * (height - 60) };
  };
  const under = (m: number) => picked !== undefined && (m & picked) === m;
  const setName = (members: string[]) => (members.length === 0 ? "∅" : `{${members.join(",")}}`);
  const size = 1 << n;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Members of the set">
        <span className={cn(label, "mr-1")}>Start from</span>
        {[0, 1, 2, 3, 4].map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={n === k}
            className={cn(chip, "font-serif")}
            onClick={() => {
              setN(k);
              setPicked(undefined);
            }}
          >
            {setName(LETTERS.slice(0, k))}
          </button>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="group"
        aria-label={`Hasse diagram of the power set of ${setName(names)}: ${size} subsets`}
        data-testid="power-set-diagram"
      >
        {layout.edges.map((e) => {
          const a = pos(e.from);
          const b = pos(e.to);
          const lit = under(e.from) && under(e.to);
          return (
            <line
              key={`${e.from}-${e.to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={lit ? "stroke-primary" : "stroke-border"}
              strokeWidth={lit ? 2.4 : 1.4}
            />
          );
        })}
        {layout.nodes.map((node) => {
          const p = pos(node.mask);
          const text = setName(node.members);
          const lit = under(node.mask);
          const w = Math.max(34, 14 + text.length * 8.5);
          return (
            <g
              key={node.mask}
              role="button"
              tabIndex={0}
              aria-pressed={picked === node.mask}
              aria-label={`${text}${lit && picked !== node.mask ? ", a subset of the picked set" : ""}`}
              className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-ring [&:focus-visible>rect]:stroke-[3]"
              onClick={() => setPicked(picked === node.mask ? undefined : node.mask)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicked(picked === node.mask ? undefined : node.mask);
                }
              }}
            >
              <rect
                x={p.x - w / 2}
                y={p.y - 15}
                width={w}
                height={30}
                rx={8}
                className={cn(lit ? "fill-primary stroke-primary" : "fill-card stroke-foreground/60")}
                strokeWidth={1.3}
              />
              <text
                x={p.x}
                y={p.y + 5}
                textAnchor="middle"
                className={cn("font-serif text-[15px]", lit ? "fill-primary-foreground" : "fill-foreground")}
              >
                {text}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="font-sans text-[15px] text-muted-foreground" aria-live="polite" data-testid="power-set-count">
        {n} {n === 1 ? "member" : "members"}, {size} {size === 1 ? "subset" : "subsets"}
        {picked !== undefined && `; ${1 << bits(picked)} of them are subsets of the one you picked`}
        .
      </p>
    </div>
  );
}

function bits(x: number): number {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
}
