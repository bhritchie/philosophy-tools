import { type ReactNode, useId, useState } from "react";
import {
  type FiniteSet,
  type Value,
  atom,
  compareByExtension,
  coordinates,
  equals,
  intersection,
  isMember,
  isSubset,
  orderedPair,
  pair,
  parseSet,
  product,
  set,
  show,
  union,
} from "@philosophy-tools/engine-naive-set-theory";
import { cn } from "@philosophy-tools/ui";
import { chapterId, contents } from "./contents";
import { LayeredPair, StepStrips, StepThrough } from "./steps";
import { Figure, PowerSetLattice, SetBox, SetPicture, VennExplorer, VennOf, chip, input, label } from "./parts";

// ------------------------------------------------------------------ Chapter shell

function Chapter({ n, intro, children }: { n: number; intro: ReactNode; children: ReactNode }) {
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
      <div className="mt-4 max-w-prose space-y-3 text-[1.05rem] leading-relaxed">{intro}</div>
      {children}
    </section>
  );
}

const v = (text: string): Value => {
  const r = parseSet(text);
  if (!r.ok) throw new Error(`Bad figure set ${text}: ${r.error}`);
  return r.value;
};
const S = (text: string) => v(text) as FiniteSet;
const a = atom("a");
const b = atom("b");

// ------------------------------------------------------------------ Chapter 1

function BelongingFigure() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <svg viewBox="0 0 240 190" role="img" aria-label="x is a point inside the region A; y is a point outside it" className="h-auto w-full">
        <ellipse cx={110} cy={88} rx={80} ry={62} className="fill-primary/10 stroke-foreground" strokeWidth={1.6} />
        <text x={46} y={40} className="fill-foreground font-serif text-[18px] italic">A</text>
        <circle cx={120} cy={92} r={5} className="fill-primary" />
        <text x={130} y={98} className="fill-foreground font-serif text-[17px] italic">x</text>
        <circle cx={214} cy={140} r={5} className="fill-foreground" />
        <text x={200} y={146} textAnchor="end" className="fill-foreground font-serif text-[17px] italic">y</text>
        <text x={120} y={128} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">x ∈ A</text>
        <text x={214} y={122} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">y ∉ A</text>
      </svg>
      <svg viewBox="0 0 240 190" role="img" aria-label="Region B drawn wholly inside region A: B is included in A" className="h-auto w-full">
        <ellipse cx={120} cy={88} rx={100} ry={70} className="fill-primary/10 stroke-foreground" strokeWidth={1.6} />
        <ellipse cx={138} cy={98} rx={52} ry={36} className="fill-primary/20 stroke-primary" strokeWidth={1.6} />
        <text x={36} y={46} className="fill-foreground font-serif text-[18px] italic">A</text>
        <text x={132} y={104} className="fill-foreground font-serif text-[18px] italic">B</text>
        <text x={120} y={184} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">B ⊂ A</text>
      </svg>
    </div>
  );
}

const SAME_PRESETS: [string, string][] = [
  ["{a, b, c}", "{c, a, b, a}"],
  ["{a}", "{a, a, a}"],
  ["∅", "{∅}"],
  ["{a, {b}}", "{{b}, a}"],
  ["{a, {b}}", "{a, b}"],
];

function SameSet() {
  const [left, setLeft] = useState("{a, b, c}");
  const [right, setRight] = useState("{c, a, b, a}");
  const l = parseSet(left);
  const r = parseSet(right);
  const leftId = useId();
  const rightId = useId();
  const asSet = (x: Value): FiniteSet => (x.kind === "set" ? x : set(x));
  let verdict: ReactNode = null;
  if (l.ok && r.ok) {
    if (l.value.kind === "atom" || r.value.kind === "atom") {
      verdict = "Write both sides as sets, in braces, to compare them.";
    } else {
      const result = compareByExtension(asSet(l.value), asSet(r.value));
      verdict = result.equal ? (
        <>
          <strong className="text-success">The same set.</strong> Every member of each is a member of the other; the
          order and the repeats are only in the writing.
        </>
      ) : (
        <>
          <strong className="text-destructive">Different sets.</strong> <span className="font-serif">{show(result.witness)}</span>{" "}
          belongs to the {result.inLeft ? "left" : "right"} set but not to the {result.inLeft ? "right" : "left"}.
        </>
      );
    }
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { id: leftId, text: left, set: setLeft, parsed: l, name: "Left set" },
          { id: rightId, text: right, set: setRight, parsed: r, name: "Right set" },
        ].map((side) => (
          <div key={side.name} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className={label}>{side.name}</span>
              <input
                className={input}
                value={side.text}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!side.parsed.ok}
                onChange={(e) => side.set(e.target.value)}
              />
            </label>
            <div className="flex min-h-14 items-center justify-center">
              {side.parsed.ok ? (
                <SetBox value={side.parsed.value} />
              ) : (
                <span className="font-sans text-[15px] text-destructive">
                  Column {side.parsed.column}: {side.parsed.error}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <p aria-live="polite" className="font-sans text-[1.02rem]" data-testid="same-set-verdict">
        {verdict}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {SAME_PRESETS.map(([x, y]) => (
          <button
            key={`${x}|${y}`}
            type="button"
            className={cn(chip, "font-serif")}
            onClick={() => {
              setLeft(x);
              setRight(y);
            }}
          >
            {x} and {y}
          </button>
        ))}
      </div>
    </div>
  );
}

function MembershipTable() {
  const A = S("{a, {b}}");
  const rows: { claim: string; holds: boolean; why: string }[] = [
    { claim: "a ∈ A", holds: isMember(a, A), why: "a is one of the two things in A." },
    { claim: "{b} ∈ A", holds: isMember(S("{b}"), A), why: "the box holding b is the other." },
    { claim: "b ∈ A", holds: isMember(b, A), why: "b is inside a member of A, not a member itself." },
    { claim: "{a} ⊂ A", holds: isSubset(S("{a}"), A), why: "everything in {a} is in A." },
    { claim: "{a} ∈ A", holds: isMember(S("{a}"), A), why: "no box holding just a is among A’s members." },
    { claim: "{{b}} ⊂ A", holds: isSubset(S("{{b}}"), A), why: "its one member, {b}, is in A." },
  ];
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="flex justify-center">
        <SetPicture value={A} name="A" />
      </div>
      <table className="w-full border-collapse text-[1.02rem]">
        <caption className="sr-only">Membership and inclusion claims about A</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.claim} className="border-b border-border last:border-b-0">
              <th scope="row" className="py-1.5 pr-3 text-left font-normal whitespace-nowrap">
                {row.claim}
              </th>
              <td className={cn("py-1.5 pr-3 font-sans text-[15px] font-semibold", row.holds ? "text-success" : "text-destructive")}>
                {row.holds ? "true" : "false"}
              </td>
              <td className="py-1.5 text-[15px] text-muted-foreground">{row.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Chapter1() {
  return (
    <Chapter
      n={1}
      intro={
        <>
        <p>
          Everything starts with one relation, belonging. A set is fixed entirely by what belongs to it: if two sets
          have exactly the same members, they are one set described twice. Nothing else about a set, not the way
          it was described, nor the order its members were listed in, counts.
        </p>
        <p>
          Belonging (∈) and inclusion (⊂) are easy to blur. The first relates a thing to a set it is in; the second
          relates two sets, when every member of one is a member of the other.
        </p>
        </>
      }
    >
        <Figure number="1.1" title="Belonging and inclusion" caption="On the left, x lies in A and y does not. On the right, the whole of B lies within A. Inclusion is a relation between sets; belonging is a relation between a thing and a set.">
          <BelongingFigure />
        </Figure>
        <Figure
          number="1.2"
          title="Same members, same set"
          caption={
            <>
              Type two sets and compare them. Each pair of braces is drawn as a box, so <span className="italic">a</span>,{" "}
              {"{a}"} and {"{{a}}"} look as different as they are. Listing a member twice, or in another order,
              changes the writing but not the set.
            </>
          }
          wide
        >
          <SameSet />
        </Figure>
        <Figure
          number="1.3"
          title="Belonging is not inclusion"
          caption="A has two members: a, and the set whose only member is b. Read each claim against the boxes."
          wide
        >
          <MembershipTable />
        </Figure>
    </Chapter>
  );
}

// ------------------------------------------------------------------ Chapter 2

const NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);
const CONDITIONS: { id: string; text: string; test: (x: number) => boolean }[] = [
  { id: "even", text: "x is even", test: (x) => x % 2 === 0 },
  { id: "prime", text: "x is prime", test: (x) => x > 1 && NUMBERS.slice(1, x - 1).every((d) => x % d !== 0) },
  { id: "square", text: "x is a square", test: (x) => Number.isInteger(Math.sqrt(x)) },
  { id: "big", text: "x > 7", test: (x) => x > 7 },
  { id: "self", text: "x ≠ x", test: () => false },
];

function Specification() {
  const [id, setId] = useState("prime");
  const condition = CONDITIONS.find((c) => c.id === id) ?? (CONDITIONS[0] as (typeof CONDITIONS)[number]);
  const chosen = NUMBERS.filter(condition.test);
  return (
    <div className="space-y-5">
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className={cn(label, "mb-1.5")}>Condition S(x)</legend>
        {CONDITIONS.map((c) => (
          <label key={c.id} className={cn(chip, "inline-flex cursor-pointer items-center gap-2 font-serif has-checked:border-primary has-checked:bg-muted")}>
            <input type="radio" name="spec-condition" value={c.id} checked={id === c.id} onChange={() => setId(c.id)} className="accent-primary" />
            {c.text}
          </label>
        ))}
      </fieldset>
      <div className="relative rounded-[2rem] border-[1.5px] border-foreground/70 p-5 pt-8">
        <span className="absolute top-2 left-4 font-serif text-[18px] italic">A</span>
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6" aria-label="Members of A">
          {NUMBERS.map((x) => {
            const inB = condition.test(x);
            return (
              <li
                key={x}
                aria-label={`${x}${inB ? ", chosen" : ""}`}
                data-chosen={inB}
                className={cn(
                  "flex h-11 items-center justify-center rounded-full border-[1.5px] text-[1.1rem] transition-colors duration-300",
                  inB ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                )}
              >
                {x}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-[1.08rem]" aria-live="polite" data-testid="specification-result">
        {"{"}x ∈ A : {condition.text}{"}"} = {chosen.length === 0 ? "∅" : `{${chosen.join(", ")}}`}
      </p>
    </div>
  );
}

function RussellFigure() {
  return (
    <svg viewBox="0 0 520 230" role="img" aria-label="A set A with members; B, the members of A that are not members of themselves, is a part of A; B itself cannot be a member of A" className="h-auto w-full">
      <ellipse cx={200} cy={115} rx={180} ry={100} className="fill-primary/[0.06] stroke-foreground" strokeWidth={1.6} />
      <text x={44} y={44} className="fill-foreground font-serif text-[20px] italic">A</text>
      <path d="M 120 70 C 180 40, 290 60, 290 115 C 290 175, 160 190, 120 160 C 85 135, 90 85, 120 70 Z" className="fill-primary/20 stroke-primary" strokeWidth={1.6} strokeDasharray="6 4" />
      <text x={150} y={92} className="fill-primary font-serif text-[18px] italic">B</text>
      {[
        [150, 130],
        [200, 115],
        [240, 150],
        [190, 160],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={5} className="fill-primary" />
      ))}
      {[
        [320, 80],
        [330, 150],
        [70, 120],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={5} className="fill-muted-foreground" />
      ))}
      <circle cx={455} cy={115} r={9} className="fill-card stroke-primary" strokeWidth={2} />
      <text x={455} y={121} textAnchor="middle" className="fill-primary font-serif text-[15px] italic">B</text>
      <path d="M 445 112 L 392 112" className="stroke-destructive" strokeWidth={1.6} markerEnd="" />
      <text x={418} y={102} textAnchor="middle" className="fill-destructive font-sans text-[20px]">✕</text>
      <text x={455} y={150} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">B ∉ A</text>
    </svg>
  );
}

function Chapter2() {
  return (
    <Chapter
      n={2}
      intro={
        <>
        <p>
          Given a set and a condition, you may carve out the part of the set whose members meet the condition. The
          new set is always a part of an old one: the axiom never lets you collect things from nowhere.
        </p>
        <p>
          That restriction is the point. Apply it to the condition “x is not a member of itself” and you learn that
          no set can have everything as a member.
        </p>
        </>
      }
    >
        <Figure
          number="2.1"
          title="Carving out a subset"
          caption="Pick a condition: the members of A that meet it light up, and together they form a new set. The impossible condition x ≠ x picks out nothing, which is one way to meet the empty set."
          wide
        >
          <Specification />
        </Figure>
        <Figure
          number="2.2"
          title="Nothing contains everything"
          caption={
            <>
              Let B be the members of A that are not members of themselves (the dashed region). If B were in A, it would
              belong to itself exactly when it did not. So B lies outside A, and since A was any set at all, there is
              always something missing from it.
            </>
          }
          wide
        >
          <RussellFigure />
        </Figure>
    </Chapter>
  );
}

// ------------------------------------------------------------------ Chapter 3

const PIECES = ["a", "b", "∅", "{∅}", "{a}", "{a, b}"];

function PairBuilder() {
  const [x, setX] = useState("a");
  const [y, setY] = useState("b");
  const p = pair(v(x), v(y));
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="flex flex-col gap-3">
        {[
          { name: "First member", value: x, set: setX },
          { name: "Second member", value: y, set: setY },
        ].map((side) => (
          <label key={side.name} className="flex flex-col gap-1">
            <span className={label}>{side.name}</span>
            <select
              className="min-h-11 rounded-md border border-input bg-card px-3 font-serif text-[1.05rem]"
              value={side.value}
              onChange={(e) => side.set(e.target.value)}
            >
              {PIECES.map((piece) => (
                <option key={piece} value={piece}>
                  {piece}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-col items-center gap-2" data-testid="pair-result">
        <SetPicture value={p} />
        <p aria-live="polite" className="text-center text-[15px] text-muted-foreground">
          {equals(v(x), v(y))
            ? "Both members are the same thing, so the pair is a singleton."
            : `A pair with two members. Swapping them gives the same set.`}
        </p>
      </div>
    </div>
  );
}

function Chapter3() {
  const ladder = ["∅", "{∅}", "{{∅}}", "{∅, {∅}}", "{{{∅}}}"];
  return (
    <Chapter
      n={3}
      intro={
        <>
        <p>
          From any two things there is a set with exactly those two as members. If the two things are one thing, the
          pair has a single member: a singleton.
        </p>
        <p>
          With the empty set and pairing alone, an endless supply of different sets appears, each built only out of
          braces.
        </p>
        </>
      }
    >
        <Figure
          number="3.1"
          title="Sets from nothing"
          caption="Each box is a set. The empty box is ∅; a box holding it is {∅}, which has one member and so is not empty. No two of these are equal."
          wide
        >
          <ul className="flex flex-wrap items-end justify-around gap-6" aria-label="Sets built from the empty set">
            {ladder.map((text) => (
              <li key={text}>
                <SetPicture value={v(text)} />
              </li>
            ))}
          </ul>
        </Figure>
        <Figure
          number="3.2"
          title="Pairing"
          caption="Choose two things and pair them. Order doesn’t matter to a set, and pairing a thing with itself gives its singleton."
          wide
        >
          <PairBuilder />
        </Figure>
    </Chapter>
  );
}

// ------------------------------------------------------------------ Chapter 4

function FamilyFigure() {
  const family = [S("{a, b}"), S("{b, c}"), S("{b, d}")];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <span className="text-[1.1rem]"><span className="italic">𝒞</span> =</span>
        <SetBox value={set(...family)} />
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col items-center gap-2 rounded-md bg-muted p-4">
          <dt className={label}>Union: in at least one</dt>
          <dd>
            <SetPicture value={union(...family)} name="⋃𝒞" />
          </dd>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-md bg-muted p-4">
          <dt className={label}>Intersection: in every one</dt>
          <dd>
            <SetPicture value={intersection(family[0] as FiniteSet, ...family.slice(1))} name="⋂𝒞" />
          </dd>
        </div>
      </dl>
    </div>
  );
}

function Chapter4() {
  return (
    <Chapter
      n={4}
      intro={
        <>
        <p>
          The union of a collection of sets gathers everything that belongs to at least one of them; the intersection
          keeps only what belongs to all of them. For two sets these are the familiar A ∪ B and A ∩ B.
        </p>
        <p>
          The two operations obey laws much like addition and multiplication, and each distributes over the other.
          Diagrams make the laws easy to believe, though a diagram is never a proof.
        </p>
        </>
      }
    >
        <Figure
          number="4.1"
          title="Regions of a Venn diagram"
          caption="Type an expression in A, B and C, or pick one, and the region it names is shaded. Mixing two operations needs brackets, because A ∪ B ∩ C could mean two different sets."
          wide
        >
          <VennExplorer />
        </Figure>
        <aside className="my-10 max-w-prose rounded-md border border-dashed border-primary px-5 py-4 font-sans text-[15px]" aria-label="Mock-up note">
          <p className="small-caps-title text-lg text-primary">Three versions to choose from</p>
          <p className="mt-1">
            Figure 4.2 is drawn three ways below, each showing the two sides as different procedures that end in the
            same region. Only one will stay.
          </p>
        </aside>
        <Figure
          number="4.2A"
          title="Intersection distributes over union, step by step"
          caption="Each side worked out one operation at a time, a small diagram per step. The left takes two steps, the right three, and both finish on the same region."
          wide
        >
          <StepStrips left="A ∩ (B ∪ C)" right="(A ∩ B) ∪ (A ∩ C)" />
        </Figure>
        <Figure
          number="4.2B"
          title="Intersection distributes over union, in layers"
          caption="Each side’s last step, with its two inputs hatched in opposite directions and the result shaded underneath. On the left the result is where the hatchings cross; on the right it is wherever there is any hatching at all."
          wide
        >
          <LayeredPair left="A ∩ (B ∪ C)" right="(A ∩ B) ∪ (A ∩ C)" />
        </Figure>
        <Figure
          number="4.2C"
          title="Intersection distributes over union, played out"
          caption="Step through both sides together, or press Play. Each step hatches its two inputs and then shades what it makes of them. The left side finishes a step early and waits."
          wide
        >
          <StepThrough left="A ∩ (B ∪ C)" right="(A ∩ B) ∪ (A ∩ C)" />
        </Figure>
        <Figure
          number="4.3"
          title="Unions and intersections of a collection"
          caption="𝒞 is a set whose members are sets. Its union reaches inside each member and collects what it finds; its intersection keeps what every member shares. (The intersection of an empty collection is the trouble case: every member of it shares everything.)"
          wide
        >
          <FamilyFigure />
        </Figure>
    </Chapter>
  );
}

// ------------------------------------------------------------------ Chapter 5

function Chapter5() {
  return (
    <Chapter
      n={5}
      intro={
        <>
        <p>
          The difference A − B keeps what is in A but not in B. When every set under discussion lies inside one fixed
          set E, the difference E − A is simply written A′, the complement of A.
        </p>
        <p>
          Complements turn unions into intersections and back again (De Morgan’s laws). And every set has a power
          set: the set of all its subsets.
        </p>
        </>
      }
    >
        <Figure number="5.1" title="Difference and complement" caption="A − B keeps the part of A outside B. A′ is everything in E that is not in A. The symmetric difference A △ B keeps what is in exactly one of the two." wide>
          <div className="grid gap-4 sm:grid-cols-3">
            <VennOf expression="A − B" />
            <VennOf expression="A′" />
            <VennOf expression="A △ B" />
          </div>
        </Figure>
        <Figure
          number="5.2"
          title="De Morgan’s laws"
          caption="Outside the union is the same as outside each; outside the overlap is the same as outside at least one."
          wide
        >
          <div className="grid gap-6">
            <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <VennOf expression="(A ∪ B)′" />
              <span className="text-center text-3xl text-primary" aria-hidden="true">
                =
              </span>
              <VennOf expression="A′ ∩ B′" />
            </div>
            <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <VennOf expression="(A ∩ B)′" />
              <span className="text-center text-3xl text-primary" aria-hidden="true">
                =
              </span>
              <VennOf expression="A′ ∪ B′" />
            </div>
          </div>
        </Figure>
        <Figure
          number="5.3"
          title="The power set"
          caption="Every subset of the set, ordered by inclusion, with ∅ at the bottom and the whole set at the top. Each extra member doubles the count. Pick a subset to light up the subsets beneath it."
          wide
        >
          <PowerSetLattice />
        </Figure>
    </Chapter>
  );
}

// ------------------------------------------------------------------ Chapter 6

function KuratowskiFigure() {
  const cases: { label: string; x: Value; y: Value }[] = [
    { label: "(a, b)", x: a, y: b },
    { label: "(b, a)", x: b, y: a },
    { label: "(a, a)", x: a, y: a },
  ];
  return (
    <ul className="grid gap-6 sm:grid-cols-3">
      {cases.map((c) => (
        <li key={c.label} className="flex flex-col items-center gap-2">
          <span className="text-[1.2rem]">{c.label}</span>
          <SetPicture value={orderedPair(c.x, c.y)} />
        </li>
      ))}
    </ul>
  );
}

function ProductGrid() {
  const A = S("{1, 2, 3}");
  const B = S("{x, y}");
  const grid = product(A, B);
  const [picked, setPicked] = useState<[number, number]>([1, 0]);
  const chosen = grid[picked[0]]?.[picked[1]] as FiniteSet;
  const coords = coordinates(chosen);
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <table className="border-collapse text-[1.05rem]" aria-label="A × B: pick a pair">
        <thead>
          <tr>
            <th scope="col" className="p-1">
              <span className="sr-only">A</span>
            </th>
            {B.members.map((y) => (
              <th key={show(y)} scope="col" className="p-1 font-normal italic">
                {show(y)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {A.members.map((x, i) => (
            <tr key={show(x)}>
              <th scope="row" className="p-1 pr-3 font-normal">
                {show(x)}
              </th>
              {grid[i]?.map((p, j) => {
                const c = coordinates(p);
                const text = c ? `(${show(c[0])}, ${show(c[1])})` : show(p);
                const on = picked[0] === i && picked[1] === j;
                return (
                  <td key={j} className="p-1">
                    <button
                      type="button"
                      aria-pressed={on}
                      className={cn(chip, "min-w-20 font-serif aria-pressed:bg-primary aria-pressed:text-primary-foreground")}
                      onClick={() => setPicked([i, j])}
                    >
                      {text}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col items-center gap-2" aria-live="polite" data-testid="product-pair">
        {coords && (
          <span className="text-[1.15rem]">
            ({show(coords[0])}, {show(coords[1])}) =
          </span>
        )}
        <SetPicture value={chosen} />
      </div>
    </div>
  );
}

function Chapter6() {
  return (
    <Chapter
      n={6}
      intro={
        <>
        <p>
          A set forgets order, but mathematics needs pairs that remember which coordinate comes first. The trick is to
          mark the first coordinate by giving it a singleton of its own: (a, b) is the set {"{{a}, {a, b}}"}.
        </p>
        <p>
          Two such pairs are equal exactly when their first coordinates agree and their second coordinates agree.
          Collect every pair whose first coordinate comes from A and second from B, and you have the Cartesian product
          A{"\u00a0×\u00a0"}B.
        </p>
        </>
      }
    >
        <Figure
          number="6.1"
          title="Pairs that remember order"
          caption="The singleton box marks the first coordinate. Swapping a and b moves the mark, so (a, b) and (b, a) differ; when both coordinates are a, the two boxes collapse into one."
          wide
        >
          <KuratowskiFigure />
        </Figure>
        <Figure
          number="6.2"
          title="A Cartesian product"
          caption="A × B for A = {1, 2, 3} and B = {x, y}: six pairs, one for each cell. Pick a cell to see the pair written out as a set."
          wide
        >
          <ProductGrid />
        </Figure>
    </Chapter>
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
