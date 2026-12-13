import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";
import {
  ALPHABET,
  COLUMNS,
  LETTERS,
  type Letter,
  TRIANGLES,
  binomial,
  chamberName,
  chambers,
  columnOf,
  columns,
  describeChamber,
  entry,
  halfSquare,
  readChamber,
  readChord,
  readLetters,
  wheelTriples,
} from "@philosophy-tools/engine-llull";
import { Button, cn } from "@philosophy-tools/ui";

const n = LETTERS.length;
const STEP = 360 / n;
const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";

/** A point on a circle of radius r about (200, 200), at the angle of letter position i (B at the top, clockwise). */
function at(i: number, r: number): [number, number] {
  const a = ((-90 + i * STEP) * Math.PI) / 180;
  return [200 + r * Math.cos(a), 200 + r * Math.sin(a)];
}

function mod(a: number): number {
  return ((a % n) + n) % n;
}

/** "Why this number": a short note on a count, folded away. */
export function WhyCount({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mt-6 max-w-prose rounded-md border border-border bg-card px-4 py-3">
      <summary className="cursor-pointer font-sans text-[15px] font-semibold">{title}</summary>
      <div className="mt-2 space-y-2 text-[15px]">{children}</div>
    </details>
  );
}

function Panel({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-4" data-testid={testId}>
      {children}
    </div>
  );
}

/** The six meanings of some letters, as a small table. */
function Meanings({ letters }: { letters: readonly Letter[] }) {
  return (
    <table className="mt-3 w-full font-sans text-[15px]">
      <tbody>
        {COLUMNS.map((c) => (
          <tr key={c.id} className="border-t border-border">
            <th scope="row" className="py-1.5 pr-3 text-left align-top font-semibold text-muted-foreground">
              {c.name}
            </th>
            <td className="py-1.5">{readLetters(letters, c.id)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------------------------------------------------------------------
// The alphabet

export function AlphabetView() {
  return (
    <div>
      <div className="max-w-prose space-y-3">
        <p>
          Ramon Llull (c. 1232–1316) built his Art on nine letters, B to K. Each letter stands for one idea in each
          of six lists, so a combination of letters can be read six ways. Llull meant the Art as a general method of
          finding and proving truths, and above all as a way of arguing for Christian doctrine with Muslims and Jews
          from premises they shared. The figures in the other tabs pair and group the letters; this table says what
          they mean.
        </p>
      </div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse font-sans text-[15px]" data-testid="llull-alphabet">
          <caption className="small-caps-title mb-2 text-left text-lg">The alphabet of the Ars brevis</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-2 pr-3 text-left">
                Letter
              </th>
              {COLUMNS.map((c) => (
                <th key={c.id} scope="col" className="py-2 pr-3 text-left">
                  {c.name}
                  <span className="block font-serif text-sm font-normal text-muted-foreground italic">{c.latin}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALPHABET.map((e) => (
              <tr key={e.letter} className="border-b border-border">
                <th scope="row" className="py-2 pr-3 text-left font-serif text-xl text-primary">
                  {e.letter}
                </th>
                {COLUMNS.map((c) => (
                  <td key={c.id} className="py-2 pr-3 align-top">
                    {e[c.id].english}
                    <span className="block font-serif text-sm text-muted-foreground italic">{e[c.id].latin}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-prose text-sm text-muted-foreground">
        English after Priani’s table in the{" "}
        <a className="prose-link" href="https://plato.stanford.edu/entries/llull/">
          Stanford Encyclopedia of Philosophy
        </a>
        . The Latin forms have not yet been checked against the critical edition.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Letter nodes shared by the circular figures

function LetterNode({
  x,
  y,
  letter,
  active,
  label: aria,
  onPick,
}: {
  x: number;
  y: number;
  letter: string;
  active: boolean;
  label: string;
  onPick: () => void;
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={aria}
      aria-pressed={active}
      className="cursor-pointer focus-visible:outline-none [&:focus-visible>circle]:stroke-ring [&:focus-visible>circle]:stroke-[3]"
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick();
        }
      }}
    >
      <circle
        cx={x}
        cy={y}
        r={21}
        className={active ? "fill-primary stroke-primary" : "fill-card stroke-border"}
        strokeWidth={1.5}
      />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        className={cn("font-serif text-[20px]", active ? "fill-primary-foreground" : "fill-foreground")}
      >
        {letter}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The first figure

export function FirstFigure({
  pair,
  onPair,
}: {
  pair: [Letter, Letter] | undefined;
  onPair: (pair: [Letter, Letter] | undefined) => void;
}) {
  const [focus, setFocus] = useState<Letter>(pair?.[0] ?? "B");
  const pick = (l: Letter) => {
    if (l === focus && !pair) return;
    if (pair || l === focus) {
      setFocus(l);
      onPair(undefined);
      return;
    }
    const sorted = [focus, l].sort((a, b) => LETTERS.indexOf(a) - LETTERS.indexOf(b)) as [Letter, Letter];
    onPair(sorted);
  };
  const lit = (a: Letter, b: Letter) =>
    pair ? (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a) : a === focus || b === focus;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,26rem)_1fr]">
      <svg viewBox="0 0 400 400" className="w-full max-w-[26rem]" role="group" aria-label="The first figure">
        <circle cx={200} cy={200} r={150} className="fill-none stroke-border" strokeWidth={1} />
        {LETTERS.flatMap((a, i) =>
          LETTERS.slice(i + 1).map((b, j) => {
            const [x1, y1] = at(i, 150);
            const [x2, y2] = at(i + 1 + j, 150);
            const on = lit(a, b);
            return (
              <line
                key={a + b}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={on ? "stroke-primary" : "stroke-border"}
                strokeWidth={on ? 2 : 1}
              />
            );
          }),
        )}
        {LETTERS.map((l, i) => {
          const [x, y] = at(i, 150);
          return (
            <LetterNode
              key={l}
              x={x}
              y={y}
              letter={l}
              active={pair ? pair.includes(l) : l === focus}
              label={`${l}: ${entry(l).absolute.english}`}
              onPick={() => pick(l)}
            />
          );
        })}
      </svg>
      <div className="max-w-prose space-y-4">
        <p>
          The first figure joins each of the nine absolute principles to every other. Llull reads each line both
          ways, since the principles are “convertible”: in God, goodness is great and greatness is good.
        </p>
        <p className="font-sans text-[15px] text-muted-foreground">
          Choose a letter, then a second letter to read the line between them.
        </p>
        <Panel testId="llull-first-reading">
          {pair ? (
            <>
              <p className={label}>
                {pair[0]}
                {pair[1]}
              </p>
              <p className="mt-1 text-lg">{readChord(pair[0], pair[1])}</p>
              <Button variant="outline" className="mt-3" onClick={() => onPair(undefined)}>
                Back to {focus}
              </Button>
            </>
          ) : (
            <>
              <p className={label}>
                {focus}: {entry(focus).absolute.english}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {LETTERS.filter((l) => l !== focus).map((l) => (
                  <li key={l}>
                    <Button variant="outline" className="min-h-9 px-3" onClick={() => pick(l)}>
                      {[focus, l].sort((a, b) => LETTERS.indexOf(a) - LETTERS.indexOf(b)).join("")}
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        <WhyCount title="Why 36 lines?">
          <p>
            Each of the 9 letters is joined to the 8 others, which counts every line twice, once from each end. So
            there are 9 × 8 ÷ 2 = 36 lines: the number of ways to choose 2 letters from 9.
          </p>
        </WhyCount>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The second figure

export function SecondFigure() {
  const [shown, setShown] = useState(0);
  const triangle = TRIANGLES[shown] ?? TRIANGLES[0];
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,26rem)_1fr]">
      <div>
        <svg viewBox="0 0 400 360" className="w-full max-w-[26rem]" role="img" aria-label={`Triangle: ${triangle?.name}`}>
          {triangle && (
            <>
              <polygon points="200,40 50,300 350,300" className="fill-muted stroke-primary" strokeWidth={2} />
              {triangle.letters.map((l, i) => {
                const [x, y] = [
                  [200, 40],
                  [50, 300],
                  [350, 300],
                ][i] as [number, number];
                return (
                  <g key={l}>
                    <circle cx={x} cy={y} r={22} className="fill-primary" />
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-primary-foreground font-serif text-[20px]"
                    >
                      {l}
                    </text>
                    <text
                      x={x}
                      y={i === 0 ? y - 32 : y + 40}
                      textAnchor="middle"
                      className="fill-foreground font-sans text-[17px]"
                    >
                      {entry(l).relative.english}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
        <div role="radiogroup" aria-label="Triangle" className="mt-2 flex flex-wrap gap-2">
          {TRIANGLES.map((t, i) => (
            <Button
              key={t.name}
              role="radio"
              aria-checked={i === shown}
              variant={i === shown ? "primary" : "outline"}
              className="min-h-9 px-3"
              onClick={() => setShown(i)}
            >
              {t.letters.join(" ")}
            </Button>
          ))}
        </div>
      </div>
      <div className="max-w-prose space-y-4">
        <p>
          The second figure, called T, holds the nine relative principles in three triangles. They are the
          relations by which the absolute principles are compared: how things differ or agree, where they stand in
          a process, and how they compare in size.
        </p>
        <Panel testId="llull-second-reading">
          <p className={label}>{triangle?.letters.join(" ")}</p>
          <p className="mt-1 text-lg">{triangle?.name}</p>
        </Panel>
        <p className="text-sm text-muted-foreground">
          In the manuscripts the three triangles are drawn inside one circle, each in its own colour. Here they are
          shown one at a time.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The third figure

export function ThirdFigure({
  pair,
  onPair,
}: {
  pair: [Letter, Letter] | undefined;
  onPair: (pair: [Letter, Letter]) => void;
}) {
  const square = halfSquare(LETTERS);
  const shown = pair ?? (["B", "C"] as [Letter, Letter]);
  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <div className="overflow-x-auto">
        <div
          role="grid"
          aria-label="The third figure"
          className="grid w-max grid-flow-col gap-1"
          style={{ gridTemplateRows: `repeat(${n - 1}, minmax(0, 1fr))` }}
        >
          {square.flatMap((col, c) => [
            ...col.map(([a, b], r) => {
              const on = shown[0] === a && shown[1] === b;
              return (
                <button
                  key={a + b}
                  type="button"
                  role="gridcell"
                  aria-selected={on}
                  aria-label={`${a}${b}: ${entry(a).absolute.english} and ${entry(b).absolute.english}`}
                  style={{ gridColumn: c + 1, gridRow: r + 1 + c }}
                  className={cn(
                    "h-11 w-12 rounded-sm border font-serif text-lg",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
                  )}
                  onClick={() => onPair([a, b])}
                >
                  {a}
                  {b}
                </button>
              );
            }),
          ])}
        </div>
      </div>
      <div className="max-w-prose space-y-4">
        <p>
          The third figure lists every pair of different letters in its own compartment. Each pair can be read in
          any of the six columns of the alphabet, so one compartment holds many propositions and questions.
        </p>
        <Panel testId="llull-third-reading">
          <p className={label}>
            {shown[0]}
            {shown[1]}
          </p>
          <Meanings letters={shown} />
        </Panel>
        <WhyCount title="Why 36 compartments?">
          <p>
            The first column holds B paired with each later letter (8 pairs), the next C with each later letter (7),
            and so on down to IK. That is 8 + 7 + 6 + 5 + 4 + 3 + 2 + 1 = 36, the number of ways to choose 2 letters
            from 9, the same as the lines of the first figure.
          </p>
        </WhyCount>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The fourth figure

type Ring = "middle" | "inner";
const RINGS: Record<Ring | "outer", { r: number; inner: number; name: string }> = {
  outer: { r: 172, inner: 128, name: "Outer ring" },
  middle: { r: 128, inner: 86, name: "Middle ring" },
  inner: { r: 86, inner: 44, name: "Inner ring" },
};

function ringBand(r: number, inner: number): string {
  return `M ${200 - r} 200 A ${r} ${r} 0 1 0 ${200 + r} 200 A ${r} ${r} 0 1 0 ${200 - r} 200 Z M ${200 - inner} 200 A ${inner} ${inner} 0 1 1 ${200 + inner} 200 A ${inner} ${inner} 0 1 1 ${200 - inner} 200 Z`;
}

function wedge(i: number): string {
  const [x1, y1] = at(i - 0.5, 172);
  const [x2, y2] = at(i + 0.5, 172);
  const [x3, y3] = at(i + 0.5, 44);
  const [x4, y4] = at(i - 0.5, 44);
  return `M ${x1} ${y1} A 172 172 0 0 1 ${x2} ${y2} L ${x3} ${y3} A 44 44 0 0 0 ${x4} ${y4} Z`;
}

function angleOf(e: PointerEvent<SVGElement>, svg: SVGSVGElement): number {
  const box = svg.getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width) * 400 - 200;
  const y = ((e.clientY - box.top) / box.height) * 400 - 200;
  return (Math.atan2(y, x) * 180) / Math.PI;
}

export function FourthFigure({
  middle,
  inner,
  pos,
  onChange,
  onOpenColumn,
}: {
  middle: number;
  inner: number;
  pos: number;
  onChange: (next: { middle: number; inner: number; pos: number }) => void;
  onOpenColumn: (column: [Letter, Letter, Letter]) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ ring: Ring; start: number; from: number } | undefined>(undefined);
  const triples = wheelTriples(LETTERS, { middle, inner });
  const triple = triples[pos] ?? triples[0];
  const column = triple ? columnOf(LETTERS, triple) : undefined;
  const offsets = { middle, inner };

  const turn = (ring: Ring, by: number) =>
    onChange({ middle, inner, pos, [ring]: mod(offsets[ring] + by) } as { middle: number; inner: number; pos: number });

  const ringKeys = (ring: Ring) => (e: KeyboardEvent) => {
    const by = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (by === 0) return;
    e.preventDefault();
    turn(ring, by);
  };

  const ringLetters = (ring: Ring | "outer") => {
    const { r, inner: ri } = RINGS[ring];
    const mid = (r + ri) / 2;
    return LETTERS.map((_, i) => {
      const letter = ring === "outer" ? LETTERS[i] : LETTERS[mod(i + offsets[ring])];
      const [x, y] = at(i, mid);
      return (
        <text
          key={i}
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          className={cn("pointer-events-none font-serif text-[22px]", i === pos ? "fill-primary font-bold" : "fill-foreground")}
        >
          {letter}
        </text>
      );
    });
  };

  const ringGroup = (ring: Ring) => {
    const { r, inner: ri, name } = RINGS[ring];
    const under = LETTERS[mod(offsets[ring])];
    return (
      <g
        role="slider"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={offsets[ring]}
        aria-valuetext={`${under} under B`}
        className="cursor-grab touch-none focus-visible:outline-none [&:focus-visible>path]:stroke-ring [&:focus-visible>path]:stroke-[3]"
        onKeyDown={ringKeys(ring)}
        onPointerDown={(e) => {
          if (!svg.current) return;
          (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
          drag.current = { ring, start: angleOf(e, svg.current), from: offsets[ring] };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.ring !== ring || !svg.current) return;
          const delta = angleOf(e, svg.current) - d.start;
          const wrapped = ((delta + 540) % 360) - 180;
          // Dragging clockwise carries the ring's letters clockwise, which brings earlier letters under each outer one.
          const next = mod(d.from - Math.round(wrapped / STEP));
          if (next !== offsets[ring]) onChange({ middle, inner, pos, [ring]: next } as { middle: number; inner: number; pos: number });
        }}
        onPointerUp={() => {
          drag.current = undefined;
        }}
      >
        <path d={ringBand(r, ri)} fillRule="evenodd" className="fill-card stroke-border" strokeWidth={1.5} />
      </g>
    );
  };

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,28rem)_1fr]">
      <div>
        <svg ref={svg} viewBox="0 0 400 400" className="w-full max-w-[28rem] select-none" data-testid="llull-wheel">
          <path d={ringBand(172, 128)} fillRule="evenodd" className="fill-muted stroke-border" strokeWidth={1.5} />
          {ringGroup("middle")}
          {ringGroup("inner")}
          <path d={wedge(pos)} className="pointer-events-none fill-primary/10 stroke-primary" strokeWidth={2} />
          {LETTERS.map((_, i) => {
            const [x1, y1] = at(i - 0.5, 172);
            const [x2, y2] = at(i - 0.5, 44);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="pointer-events-none stroke-border" />;
          })}
          {ringLetters("middle")}
          {ringLetters("inner")}
          {LETTERS.map((l, i) => {
            const [x, y] = at(i, 150);
            return (
              <g
                key={l}
                role="button"
                tabIndex={-1}
                aria-label={`Read position ${l}`}
                className="cursor-pointer"
                onClick={() => onChange({ middle, inner, pos: i })}
              >
                <circle cx={x} cy={y} r={20} className="fill-transparent" />
              </g>
            );
          })}
          {ringLetters("outer")}
          <circle cx={200} cy={200} r={44} className="fill-background stroke-border" strokeWidth={1.5} />
        </svg>
        <div className="mt-3 grid gap-2 font-sans text-[15px] sm:grid-cols-2">
          {(["middle", "inner"] as Ring[]).map((ring) => (
            <div key={ring} className="flex items-center gap-2">
              <span className="w-24 font-semibold">{RINGS[ring].name}</span>
              <Button variant="outline" className="min-h-9 px-3" aria-label={`Turn the ${ring} ring back`} onClick={() => turn(ring, -1)}>
                ⟲
              </Button>
              <Button variant="outline" className="min-h-9 px-3" aria-label={`Turn the ${ring} ring on`} onClick={() => turn(ring, 1)}>
                ⟳
              </Button>
            </div>
          ))}
        </div>
      </div>
      <div className="max-w-prose space-y-4">
        <p>
          The fourth figure is a volvelle: three rings of the same nine letters, cut from paper and pinned through
          the centre. The outer ring stays still and the two inner rings turn, so every setting lines up nine
          triples of letters, read from the outside in.
        </p>
        <p className="font-sans text-[15px] text-muted-foreground">
          Drag a ring, or focus it and use the arrow keys. Choose a triple below, or a letter of the outer ring, to
          read it.
        </p>
        <div role="radiogroup" aria-label="Triples at this setting" className="flex flex-wrap gap-2" data-testid="llull-triples">
          {triples.map((t, i) => (
            <Button
              key={i}
              role="radio"
              aria-checked={i === pos}
              variant={i === pos ? "primary" : "outline"}
              className="min-h-9 px-3 font-serif text-base tracking-wider"
              onClick={() => onChange({ middle, inner, pos: i })}
            >
              {t.join("")}
            </Button>
          ))}
        </div>
        <Panel testId="llull-wheel-reading">
          <p className={label} aria-live="polite">
            {triple?.join(" ")}
          </p>
          {triple && <Meanings letters={triple} />}
          <div className="mt-3">
            {column ? (
              <Button variant="outline" onClick={() => onOpenColumn(column)}>
                Open column {column.join("")} in the table
              </Button>
            ) : (
              <p className="text-[15px] text-muted-foreground">
                This triple repeats a letter, so it has no column of its own in the table, which uses three different
                letters.
              </p>
            )}
          </div>
        </Panel>
        <WhyCount title="Why 81 settings and 84 columns?">
          <p>
            Each inner ring can stand in 9 positions, so the wheel has 9 × 9 = 81 settings. Each setting lines up 9
            triples, 729 in all: every ordered choice of three letters, repeats included, appears exactly once.
          </p>
          <p>
            Llull’s table keeps only triples of three different letters and ignores their order. There are 9 × 8 × 7
            ÷ 6 = {binomial(9, 3)} of those, the number of ways to choose 3 letters from 9, and each is a column of
            the table.
          </p>
        </WhyCount>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The table

const ALL_COLUMNS = columns(LETTERS);

export function TableView({
  column,
  chamber,
  onColumn,
  onChamber,
}: {
  column: [Letter, Letter, Letter];
  chamber: string | undefined;
  onColumn: (column: [Letter, Letter, Letter]) => void;
  onChamber: (chamber: string) => void;
}) {
  const index = ALL_COLUMNS.findIndex((c) => c.join("") === column.join(""));
  const cs = chambers(LETTERS, column);
  const shown = cs.find((c) => chamberName(c) === chamber) ?? cs[0];
  const reading = shown ? readChamber(shown) : undefined;
  const go = (by: number) => onColumn(ALL_COLUMNS[(index + by + ALL_COLUMNS.length) % ALL_COLUMNS.length] ?? column);
  return (
    <div className="space-y-6">
      <p className="max-w-prose">
        Llull’s table works through every set of three letters the fourth figure can bring together. Each set heads
        a column, and each column has 20 “chambers”: the three letters with the marker T placed among them. Letters
        before T are read as absolute principles, letters after it as relative principles.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className={label}>Column</span>
          <select
            className={select}
            value={column.join("")}
            onChange={(e) => {
              const next = ALL_COLUMNS.find((c) => c.join("") === e.target.value);
              if (next) onColumn(next);
            }}
          >
            {ALL_COLUMNS.map((c, i) => (
              <option key={c.join("")} value={c.join("")}>
                {i + 1}. {c.join("")}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={() => go(-1)} aria-label="Previous column">
          ←
        </Button>
        <Button variant="outline" onClick={() => go(1)} aria-label="Next column">
          →
        </Button>
        <span className="pb-3 font-sans text-[15px] text-muted-foreground">
          Column {index + 1} of {ALL_COLUMNS.length}
        </span>
      </div>
      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <ol
          aria-label={`Chambers of column ${column.join("")}`}
          className="grid w-max grid-cols-2 gap-1 sm:grid-cols-4 md:grid-cols-1"
          data-testid="llull-chambers"
        >
          {cs.map((c) => {
            const name = chamberName(c);
            const on = shown !== undefined && name === chamberName(shown);
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${name}: ${describeChamber(c)}`}
                  className={cn(
                    "min-h-9 w-24 rounded-sm border px-2 font-serif text-lg tracking-wider",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
                  )}
                  onClick={() => onChamber(name)}
                >
                  {name}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="max-w-prose space-y-4">
          {shown && reading && (
            <Panel testId="llull-chamber-reading">
              <p className={label}>{chamberName(shown)}</p>
              <p className="mt-1 text-lg">{describeChamber(shown)}</p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-sans text-[15px]">
                <dt className="font-semibold text-muted-foreground">Before T, absolute</dt>
                <dd>{reading.absolute.length ? reading.absolute.join(", ") : "none"}</dd>
                <dt className="font-semibold text-muted-foreground">After T, relative</dt>
                <dd>{reading.relative.length ? reading.relative.join(", ") : "none"}</dd>
              </dl>
            </Panel>
          )}
          <WhyCount title="Why 20 chambers?">
            <p>
              A chamber puts some of the column’s three letters before T and some after it. Before T there can be
              all three letters (1 way), two (3 ways) with one of the three after (3 ways), one (3 ways) with two
              after (3 ways), or none, with all three after (1 way).
            </p>
            <p>
              That makes 1 + 9 + 9 + 1 = 20 chambers, and 84 × 20 = 1,680 in the whole table. The first column, BCD,
              matches the one printed in the Art chamber for chamber.
            </p>
          </WhyCount>
          <p className="text-sm text-muted-foreground">
            The Ars brevis prints only the first seven columns and says they stand for all 84, which the longer Ars
            generalis ultima writes out. The order of columns here is alphabetical.
          </p>
        </div>
      </div>
    </div>
  );
}
