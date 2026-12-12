import type { ReactNode } from "react";
import {
  type FiniteSet,
  type Value,
  hasse,
  orderedPair,
  parseSet,
  regions,
  parseVenn,
  show,
  showVenn,
} from "@philosophy-tools/engine-naive-set-theory";
import { cn } from "@philosophy-tools/ui";
import { chapterId, contents } from "./contents";
import { ProductGrid, RussellFigure } from "./figures";
import { SetBox, Venn } from "./parts";
import { StepStrips } from "./steps";

/*
 * The chapters as a series of points: a short statement on the left, a
 * picture on the right (stacked on phones), in the order the book takes
 * them, then a few lines "In short". Every word here is original.
 */

// ------------------------------------------------------------------ Shell

interface Point {
  /** The idea, in a few words: shown in bold. */
  term: ReactNode;
  /** One or two sentences, or a formula. */
  text?: ReactNode;
  art?: ReactNode;
  /** The picture needs the full width, under the text. */
  wide?: boolean;
}

function Chapter({ n, points, summary }: { n: number; points: Point[]; summary: ReactNode[] }) {
  const entry = contents[n - 1];
  return (
    <section
      id={chapterId(n)}
      aria-labelledby={`${chapterId(n)}-title`}
      data-chapter={n}
      className="scroll-mt-24 border-t border-border pt-10 first:border-t-0 first:pt-0 lg:scroll-mt-8"
    >
      <p className="small-caps-title text-lg text-primary">Chapter {n}</p>
      <h2 id={`${chapterId(n)}-title`} className="text-3xl leading-tight font-bold">
        {entry?.title}
      </h2>
      <ol className="mt-6 divide-y divide-border" data-testid={`points-${n}`}>
        {points.map((p, i) => (
          <li
            key={i}
            className={cn("grid gap-4 py-6", !p.wide && p.art && "md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center md:gap-8")}
          >
            <div className="flex gap-3">
              <span className="pt-0.5 font-sans text-sm text-muted-foreground tabular-nums" aria-hidden="true">
                {n}.{i + 1}
              </span>
              <div className="space-y-1 text-[1.05rem] leading-relaxed">
                <p className="font-bold">{p.term}</p>
                {p.text && <div>{p.text}</div>}
              </div>
            </div>
            {p.art && <div className="flex justify-center rounded-md border border-border bg-card p-4">{p.art}</div>}
          </li>
        ))}
      </ol>
      <aside
        aria-label={`Chapter ${n} in short`}
        className="mt-4 rounded-md border-l-4 border-primary bg-muted px-5 py-4"
        data-testid={`summary-${n}`}
      >
        <p className="small-caps-title text-lg text-primary">In short</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[1.02rem] marker:text-primary">
          {summary.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </aside>
    </section>
  );
}

// ------------------------------------------------------------------ Small pictures

const v = (text: string): Value => {
  const r = parseSet(text);
  if (!r.ok) throw new Error(`Bad figure set ${text}: ${r.error}`);
  return r.value;
};

/** Math in running text: the serif, never broken across lines. */
function M({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** Sets as boxes in a row, with a caption under each. */
function Boxes({ items, between }: { items: { set: string; label?: string }[]; between?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-4">
          {i > 0 && between && <span className="text-2xl text-primary">{between}</span>}
          <div className="flex flex-col items-center gap-1.5">
            <SetBox value={v(item.set)} />
            <span className="text-[0.98rem]">{item.label ?? show(v(item.set))}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function VennSmall({ expression }: { expression: string }) {
  const parsed = parseVenn(expression);
  if (!parsed.ok) throw new Error(`Bad figure expression ${expression}`);
  const sets = parsed.sets as 2 | 3;
  return (
    <div className="flex flex-col items-center gap-1">
      <Venn sets={sets} shaded={regions(parsed.expr, sets)} title={showVenn(parsed.expr)} className="max-w-[13rem]" />
      <span className="text-[1.05rem]">{showVenn(parsed.expr)}</span>
    </div>
  );
}

/** Two or three named regions, one inside the next. */
function Nested({ names, label }: { names: string[]; label: string }) {
  const sizes = [
    { rx: 110, ry: 72 },
    { rx: 74, ry: 48 },
    { rx: 40, ry: 26 },
  ];
  return (
    <svg viewBox="0 12 260 166" role="img" aria-label={label} className="h-auto w-full max-w-[14rem]">
      {names.map((name, i) => {
        const s = sizes[i] as { rx: number; ry: number };
        const cx = 130 + i * 14;
        return (
          <g key={name}>
            <ellipse cx={cx} cy={92 + i * 6} rx={s.rx} ry={s.ry} className={cn("stroke-foreground", i === names.length - 1 ? "fill-primary/25" : "fill-primary/10")} strokeWidth={1.5} />
            <text x={cx - s.rx * 0.66} y={92 + i * 6 - s.ry * 0.4} className="fill-foreground font-serif text-[17px] italic">
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Belonging() {
  return (
    <svg viewBox="0 0 260 160" role="img" aria-label="x is a point inside A; y is a point outside A" className="h-auto w-full max-w-[16rem]">
      <ellipse cx={110} cy={80} rx={85} ry={60} className="fill-primary/10 stroke-foreground" strokeWidth={1.5} />
      <text x={40} y={36} className="fill-foreground font-serif text-[17px] italic">A</text>
      <circle cx={118} cy={78} r={5} className="fill-primary" />
      <text x={128} y={84} className="fill-foreground font-serif text-[16px] italic">x</text>
      <text x={110} y={114} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">x ∈ A</text>
      <circle cx={225} cy={70} r={5} className="fill-foreground" />
      <text x={235} y={76} className="fill-foreground font-serif text-[16px] italic">y</text>
      <text x={225} y={104} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">y ∉ A</text>
    </svg>
  );
}

function Disjoint() {
  return (
    <svg viewBox="0 0 300 172" role="img" aria-label="Two circles A and B that do not overlap" className="h-auto w-full max-w-[16rem]">
      <rect x={6} y={6} width={288} height={140} rx={6} className="fill-none stroke-muted-foreground" strokeWidth={1.2} />
      <circle cx={95} cy={78} r={50} className="fill-primary/15 stroke-foreground" strokeWidth={1.5} />
      <circle cx={210} cy={78} r={50} className="fill-primary/15 stroke-foreground" strokeWidth={1.5} />
      <text x={52} y={36} className="fill-foreground font-serif text-[17px] italic">A</text>
      <text x={248} y={36} className="fill-foreground font-serif text-[17px] italic">B</text>
      <text x={150} y={168} textAnchor="middle" className="fill-foreground font-serif text-[16px]">A ∩ B = ∅</text>
    </svg>
  );
}

/** Numbers 1–12 with the ones meeting a condition filled in. */
function Specified() {
  const nums = Array.from({ length: 12 }, (_, i) => i + 1);
  return (
    <div className="w-full max-w-[18rem] space-y-2">
      <ul className="grid grid-cols-6 gap-1.5" aria-label="1 to 12, with the even numbers picked out">
        {nums.map((x) => (
          <li
            key={x}
            className={cn(
              "flex h-9 items-center justify-center rounded-full border text-[0.98rem]",
              x % 2 === 0 ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
            )}
          >
            {x}
          </li>
        ))}
      </ul>
      <p className="text-center text-[0.98rem]">{"{x ∈ A : x is even}"}</p>
    </div>
  );
}

function PowerSetMini() {
  const names = ["a", "b", "c"];
  const { nodes, edges } = hasse(names);
  const W = 300;
  const H = 210;
  const at = (m: number) => {
    const n = nodes.find((x) => x.mask === m) as (typeof nodes)[number];
    return { x: 20 + n.x * (W - 40), y: 22 + n.y * (H - 44) };
  };
  const label = (ms: string[]) => (ms.length ? `{${ms.join(",")}}` : "∅");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The eight subsets of {a, b, c}, ordered by inclusion" className="h-auto w-full max-w-[18rem]">
      {edges.map((e) => {
        const p = at(e.from);
        const q = at(e.to);
        return <line key={`${e.from}-${e.to}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="stroke-border" strokeWidth={1.3} />;
      })}
      {nodes.map((n) => {
        const p = at(n.mask);
        const t = label(n.members);
        const w = Math.max(28, 10 + t.length * 7.5);
        return (
          <g key={n.mask}>
            <rect x={p.x - w / 2} y={p.y - 12} width={w} height={24} rx={7} className="fill-card stroke-foreground/60" strokeWidth={1.2} />
            <text x={p.x} y={p.y + 5} textAnchor="middle" className="fill-foreground font-serif text-[13px]">
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Pair({ a, b }: { a: string; b: string }) {
  const p = orderedPair(v(a), v(b)) as FiniteSet;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[1.05rem]">
        ({a}, {b})
      </span>
      <SetBox value={p} />
      <span className="text-[0.98rem]">{show(p)}</span>
    </div>
  );
}

// ------------------------------------------------------------------ Chapters

function Chapter1() {
  return (
    <Chapter
      n={1}
      points={[
        {
          term: "A set has members",
          text: "A collection taken as one thing. Here, three letters make one set.",
          art: <Boxes items={[{ set: "{a, b, c}", label: "A = {a, b, c}" }]} />,
        },
        {
          term: <>Belonging: <M>x ∈ A</M></>,
          text: <>x is a member (an element) of A; y is not.</>,
          art: <Belonging />,
        },
        {
          term: "Sets can be members too",
          text: "A set may have sets among its members. Each pair of braces is drawn as a box.",
          art: <Boxes items={[{ set: "{a, {b, c}}" }]} />,
        },
        {
          term: "Extension: same members, same set",
          text: "Order and repetition belong to the writing, not to the set.",
          art: <Boxes items={[{ set: "{a, b, c}" }, { set: "{c, a, b, a}", label: "{c, a, b, a}" }]} between="=" />,
        },
        {
          term: <>Inclusion: <M>B ⊂ A</M></>,
          text: "Every member of B is a member of A. B is a subset of A.",
          art: <Nested names={["A", "B"]} label="B drawn inside A" />,
        },
        {
          term: "Inclusion chains",
          text: (
            <>
              <M>A ⊂ A</M>; if <M>A ⊂ B</M> and <M>B ⊂ C</M> then <M>A ⊂ C</M>; and if <M>A ⊂ B</M> and{" "}
              <M>B ⊂ A</M> then <M>A = B</M>.
            </>
          ),
          art: <Nested names={["C", "B", "A"]} label="A inside B inside C" />,
        },
        {
          term: "Belonging is not inclusion",
          text: (
            <>
              <M>a ∈ {"{a}"}</M> but not <M>a ⊂ {"{a}"}</M>; <M>{"{a}"} ⊂ {"{a}"}</M> but not{" "}
              <M>{"{a}"} ∈ {"{a}"}</M>.
            </>
          ),
          art: <Boxes items={[{ set: "a" }, { set: "{a}" }, { set: "{{a}}" }]} between="≠" />,
        },
      ]}
      summary={[
        "A set is fixed by its members, and by nothing else.",
        "∈ relates a thing to a set; ⊂ relates two sets.",
        "A ⊂ B and B ⊂ A together give A = B.",
      ]}
    />
  );
}

function Chapter2() {
  return (
    <Chapter
      n={2}
      points={[
        {
          term: "Conditions",
          text: <>A sentence about x, such as “x is even”, true of some things and false of others.</>,
        },
        {
          term: "Specification",
          text: <>From a set A and a condition, form the set of members of A that meet it.</>,
          art: <Specified />,
        },
        {
          term: "Always a part of an old set",
          text: <>The new set is a subset of A. Specification never gathers from nowhere.</>,
          art: <Nested names={["A", "S"]} label="The specified set S inside A" />,
        },
        {
          term: "Nothing contains everything",
          text: (
            <>
              Specify from A the things that are not members of themselves. That set cannot be in A, so A misses
              something.
            </>
          ),
          art: <RussellFigure />,
        },
        {
          term: "The empty set",
          text: <>A condition nothing meets, such as x ≠ x, specifies a set with no members: ∅.</>,
          art: <Boxes items={[{ set: "∅", label: "∅" }]} />,
        },
      ]}
      summary={[
        "{x ∈ A : S(x)} is always a subset of A.",
        "There is no set of everything.",
        "There is an empty set ∅, and by extension only one.",
      ]}
    />
  );
}

function Chapter3() {
  return (
    <Chapter
      n={3}
      points={[
        {
          term: "Pairing",
          text: "Any two things are the members of some set.",
          art: <Boxes items={[{ set: "{a, b}" }]} />,
        },
        {
          term: "Order doesn’t matter",
          art: <Boxes items={[{ set: "{a, b}", label: "{a, b}" }, { set: "{b, a}", label: "{b, a}" }]} between="=" />,
        },
        {
          term: "Singletons",
          text: "Pair a thing with itself and you get a set with one member.",
          art: <Boxes items={[{ set: "{a, a}", label: "{a, a}" }, { set: "{a}" }]} between="=" />,
        },
        {
          term: "Empty is not one-membered",
          text: <>∅ has no members; {"{∅}"} has one.</>,
          art: <Boxes items={[{ set: "∅" }, { set: "{∅}" }]} between="≠" />,
        },
        {
          term: "Sets from nothing",
          text: "Pairing and ∅ alone give endlessly many different sets.",
          art: <Boxes items={[{ set: "∅" }, { set: "{∅}" }, { set: "{{∅}}" }, { set: "{∅, {∅}}" }]} />,
        },
      ]}
      summary={["{a, b} exists for any a and b.", "{a, a} = {a}.", "∅, {∅}, {{∅}} are all different."]}
    />
  );
}

function Chapter4() {
  return (
    <Chapter
      n={4}
      points={[
        {
          term: "Union of a collection",
          text: "Everything that belongs to at least one member of the collection.",
          art: (
            <div className="flex flex-col items-center gap-3">
              <Boxes items={[{ set: "{{a, b}, {b, c}, {b, d}}", label: "𝒞" }]} />
              <Boxes items={[{ set: "{a, b, c, d}", label: "⋃𝒞 = {a, b, c, d}" }]} />
            </div>
          ),
        },
        { term: <>Two sets: <M>A ∪ B</M></>, art: <VennSmall expression="A ∪ B" /> },
        {
          term: "Laws of union",
          text: (
            <>
              <M>A ∪ ∅ = A</M>, <M>A ∪ B = B ∪ A</M>, <M>A ∪ (B ∪ C) = (A ∪ B) ∪ C</M>, <M>A ∪ A = A</M>.
            </>
          ),
        },
        {
          term: <>Inclusion through union</>,
          text: <><M>A ⊂ B</M> exactly when <M>A ∪ B = B</M>.</>,
          art: <Nested names={["B", "A"]} label="A inside B, so A ∪ B is B" />,
        },
        { term: <>Intersection: <M>A ∩ B</M></>, text: "What A and B share.", art: <VennSmall expression="A ∩ B" /> },
        {
          term: "Disjoint sets",
          text: "Sets that share nothing.",
          art: <Disjoint />,
        },
        {
          term: "Each distributes over the other",
          text: <M>A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)</M>,
          art: <StepStrips left="A ∩ (B ∪ C)" right="(A ∩ B) ∪ (A ∩ C)" />,
          wide: true,
        },
        {
          term: "Intersection of a collection",
          text: "What every member of a non-empty collection shares. The empty collection has none.",
          art: (
            <div className="flex flex-col items-center gap-3">
              <Boxes items={[{ set: "{{a, b}, {b, c}, {b, d}}", label: "𝒞" }]} />
              <Boxes items={[{ set: "{b}", label: "⋂𝒞 = {b}" }]} />
            </div>
          ),
        },
      ]}
      summary={[
        "∪ collects, ∩ keeps what is shared.",
        "Both are commutative and associative, and each distributes over the other.",
        "A ⊂ B iff A ∪ B = B iff A ∩ B = A.",
      ]}
    />
  );
}

function Chapter5() {
  return (
    <Chapter
      n={5}
      points={[
        { term: <>Difference: <M>A − B</M></>, text: "What is in A but not in B.", art: <VennSmall expression="A − B" /> },
        {
          term: <>Complement: <M>A′</M></>,
          text: "Inside a fixed set E, everything not in A.",
          art: <VennSmall expression="A′" />,
        },
        {
          term: "Complement laws",
          text: (
            <>
              <M>(A′)′ = A</M>, <M>∅′ = E</M>, <M>E′ = ∅</M>, <M>A ∩ A′ = ∅</M>, <M>A ∪ A′ = E</M>.
            </>
          ),
        },
        {
          term: "De Morgan’s laws",
          text: (
            <>
              <M>(A ∪ B)′ = A′ ∩ B′</M> and <M>(A ∩ B)′ = A′ ∪ B′</M>.
            </>
          ),
          art: <StepStrips left="(A ∪ B)′" right="A′ ∩ B′" />,
          wide: true,
        },
        {
          term: <>Symmetric difference: <M>A △ B</M></>,
          text: "What is in exactly one of the two.",
          art: <VennSmall expression="A △ B" />,
        },
        {
          term: "Power set",
          text: <>The set of all subsets. A set of n members has 2ⁿ subsets.</>,
          art: <PowerSetMini />,
        },
      ]}
      summary={[
        "A − B removes B from A; A′ is E − A.",
        "Complement swaps ∪ and ∩.",
        "𝒫(A) collects every subset of A, ∅ and A included.",
      ]}
    />
  );
}

function Chapter6() {
  return (
    <Chapter
      n={6}
      points={[
        {
          term: "Pairs that remember order",
          text: "We need (a, b) and (b, a) to differ, but sets forget order.",
        },
        {
          term: "Mark the first coordinate",
          text: <>Give it a singleton of its own: <M>(a, b) = {"{{a}, {a, b}}"}</M>.</>,
          art: (
            <div className="flex flex-wrap justify-center gap-6">
              <Pair a="a" b="b" />
              <Pair a="b" b="a" />
            </div>
          ),
        },
        { term: "Equal coordinates", text: "The two boxes collapse into one.", art: <Pair a="a" b="a" /> },
        {
          term: "Equality of pairs",
          text: <><M>(a, b) = (x, y)</M> exactly when <M>a = x</M> and <M>b = y</M>.</>,
        },
        {
          term: <>Cartesian product: <M>A × B</M></>,
          text: <>Every pair with first coordinate in A and second in B. Pick a cell.</>,
          art: <ProductGrid />,
          wide: true,
        },
      ]}
      summary={[
        "(a, b) = {{a}, {a, b}}.",
        "Pairs are equal exactly when their coordinates are.",
        "A × B is the set of all such pairs.",
      ]}
    />
  );
}

export const CHAPTERS: Record<number, () => ReactNode> = {
  1: Chapter1,
  2: Chapter2,
  3: Chapter3,
  4: Chapter4,
  5: Chapter5,
  6: Chapter6,
};
