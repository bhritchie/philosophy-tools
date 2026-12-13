import type { ReactNode } from "react";
import { COLUMNS, LETTERS, entry, wheelTriples } from "@philosophy-tools/engine-llull";
import { Button, cn } from "@philosophy-tools/ui";
import type { View } from "./share";

const n = LETTERS.length;

/** A point on a circle of radius r about (cx, cy), at the angle of letter position i (B at the top, clockwise). */
function at(i: number, r: number, c = 100): [number, number] {
  const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
  return [c + r * Math.cos(a), c + r * Math.sin(a)];
}

function Step({
  number,
  title,
  picture,
  children,
  view,
  cta,
  onOpen,
}: {
  number: number;
  title: string;
  picture: ReactNode;
  children: ReactNode;
  view: View;
  cta: string;
  onOpen: (view: View) => void;
}) {
  return (
    <section
      aria-labelledby={`llull-step-${number}`}
      className="grid items-center gap-6 border-t border-border py-8 md:grid-cols-[16rem_1fr]"
    >
      <div className="mx-auto w-full max-w-[16rem]">{picture}</div>
      <div className="max-w-prose space-y-3">
        <h3 id={`llull-step-${number}`} className="text-2xl leading-snug">
          <span className="mr-2 font-sans text-base font-semibold text-primary">{number}</span>
          {title}
        </h3>
        {children}
        <Button variant="outline" onClick={() => onOpen(view)}>
          {cta} →
        </Button>
      </div>
    </section>
  );
}

/** Step 1: the nine letters, each standing for an idea. */
function LettersPicture() {
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label="The nine letters B to K, each naming a principle">
      {LETTERS.map((l, i) => {
        const x = 20 + (i % 3) * 80;
        const y = 24 + Math.floor(i / 3) * 66;
        return (
          <g key={l}>
            <circle cx={x + 0} cy={y} r={18} className={i === 0 ? "fill-primary" : "fill-card stroke-border"} strokeWidth={1.5} />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className={cn("font-serif text-[18px]", i === 0 ? "fill-primary-foreground" : "fill-foreground")}
            >
              {l}
            </text>
            <text x={x} y={y + 30} textAnchor="middle" className="fill-muted-foreground font-sans text-[11px]">
              {entry(l).absolute.english}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Step 2: one letter read six ways. */
function MeaningsPicture() {
  const b = entry("B");
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label="The letter B and its six meanings">
      <circle cx={40} cy={100} r={24} className="fill-primary" />
      <text x={40} y={100} textAnchor="middle" dominantBaseline="central" className="fill-primary-foreground font-serif text-[24px]">
        B
      </text>
      {COLUMNS.map((c, i) => {
        const y = 22 + i * 31;
        return (
          <g key={c.id}>
            <path d={`M 64 100 C 90 100, 90 ${y}, 108 ${y}`} className="fill-none stroke-border" strokeWidth={1.5} />
            <text x={114} y={y} dominantBaseline="central" className="fill-foreground font-sans text-[13px]">
              {b[c.id].english}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Step 3: a circle of letters with every pair joined, one pair picked out. */
function PairsPicture() {
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label="Nine letters in a circle, each joined to every other; the line from B to C is highlighted">
      {LETTERS.flatMap((_, i) =>
        LETTERS.slice(i + 1).map((__, j) => {
          const [x1, y1] = at(i, 78);
          const [x2, y2] = at(i + 1 + j, 78);
          const on = i === 0 && j === 0;
          return (
            <line
              key={`${i}-${j}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className={on ? "stroke-primary" : "stroke-border"}
              strokeWidth={on ? 3 : 1}
            />
          );
        }),
      )}
      {LETTERS.map((l, i) => {
        const [x, y] = at(i, 78);
        const on = i < 2;
        return (
          <g key={l}>
            <circle cx={x} cy={y} r={13} className={on ? "fill-primary" : "fill-card stroke-border"} strokeWidth={1.5} />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className={cn("font-serif text-[14px]", on ? "fill-primary-foreground" : "fill-foreground")}
            >
              {l}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Step 4: the three rings of the fourth figure, turned to line up B, C, D. */
function WheelPicture() {
  const triples = wheelTriples(LETTERS, { middle: 1, inner: 2 });
  const rings = [84, 62, 40];
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label="Three rings of letters turned so that B, C and D line up">
      {rings.map((r, k) => (
        <circle key={r} cx={100} cy={100} r={r + 11} className={k === 0 ? "fill-muted stroke-border" : "fill-card stroke-border"} strokeWidth={1.5} />
      ))}
      <circle cx={100} cy={100} r={29} className="fill-background stroke-border" strokeWidth={1.5} />
      <path d="M 88 8 L 112 8 L 104 70 L 96 70 Z" className="fill-primary/15 stroke-primary" strokeWidth={1.5} />
      {triples.map((t, i) =>
        t.map((l, k) => {
          const [x, y] = at(i, rings[k] as number);
          return (
            <text
              key={`${i}-${k}`}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className={cn("font-serif text-[14px]", i === 0 ? "fill-primary font-bold" : "fill-foreground")}
            >
              {l}
            </text>
          );
        }),
      )}
    </svg>
  );
}

/** Step 5: a column of the table, letters with T placed among them. */
function TablePicture() {
  const rows = ["BCD", "BCTB", "BCTC", "BCTD", "BDTB", "…", "TBCD"];
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label="A column of the table: BCD, BCTB, BCTC, BCTD and so on to TBCD">
      <rect x={60} y={6} width={80} height={188} rx={4} className="fill-card stroke-border" strokeWidth={1.5} />
      {rows.map((r, i) => (
        <text
          key={r}
          x={100}
          y={24 + i * 26}
          textAnchor="middle"
          dominantBaseline="central"
          className={cn("font-serif text-[16px] tracking-wider", r === "BCTD" ? "fill-primary font-bold" : "fill-foreground")}
        >
          {r}
        </text>
      ))}
    </svg>
  );
}

interface Reading {
  title: string;
  href?: string;
  detail: string;
}

const READING: Reading[] = [
  {
    title: "Ernesto Priani, “Ramon Llull”, Stanford Encyclopedia of Philosophy (revised 2025)",
    href: "https://plato.stanford.edu/entries/llull/",
    detail: "The best short introduction to Llull’s life, the Art and its phases. The alphabet in this tool follows its table.",
  },
  {
    title: "Anthony Bonner, The Art and Logic of Ramon Llull: A User’s Guide (Brill, 2007)",
    detail: "How the Art was actually used to build arguments, not just how its machinery works.",
  },
  {
    title: "Anthony Bonner (ed. and trans.), Selected Works of Ramon Llull, 2 vols. (Princeton, 1985)",
    detail: "English translations of the Ars demonstrativa and the Ars brevis, with introductions.",
  },
  {
    title: "R. D. F. Pring-Mill, “Lull, Ramon”, Dictionary of Scientific Biography",
    href: "https://mathshistory.st-andrews.ac.uk/DSB/Llull.pdf",
    detail: "A compact scholarly account, good on how the Art shrank from sixteen letters to nine and on its paper wheels.",
  },
  {
    title: "Frances A. Yates, “The Art of Ramon Lull: An Approach to it through Lull’s Theory of the Elements”",
    href: "https://www.ub.edu/llulldb/docs/Yates%20Art.pdf",
    detail: "A classic essay connecting the Art to medieval cosmology, with a clear description of the figures.",
  },
  {
    title: "Llull DB, Centre de Documentació Ramon Llull, University of Barcelona",
    href: "https://www.ub.edu/llulldb/presentacio",
    detail: "A database of Llull’s works, manuscripts and the scholarship on them (free, with registration).",
  },
  {
    title: "Martin Gardner, Logic Machines and Diagrams (McGraw-Hill, 1958), chapter 1",
    detail: "A lively popular account of Llull’s wheels as an early dream of mechanical reasoning.",
  },
  {
    title: "G. W. Leibniz, Dissertatio de arte combinatoria (1666)",
    detail: "Leibniz’s youthful work on combinations, which takes Llull as a starting point and criticises his choice of concepts.",
  },
];

export function Intro({ onOpen }: { onOpen: (view: View) => void }) {
  return (
    <div>
      <div className="max-w-prose space-y-4 text-lg">
        <p>
          In the 1270s, on the island of Majorca, Ramon Llull (c. 1232–1316) set out to build a method that could
          settle any question by combining a few basic ideas in every possible way. He called it his <em>Art</em>,
          and spent the rest of his life refining it. Its best-known form is the short <em>Ars brevis</em> of 1308,
          which this tool brings to life.
        </p>
        <p>
          Llull wanted arguments that Christians, Muslims and Jews could all accept, so he started from ideas all
          three faiths shared, such as that God is good, great and wise. The Art then works almost mechanically: give
          each idea a letter, draw figures that pair and group the letters, and read each combination back as a
          proposition or a question to be answered.
        </p>
      </div>

      <h2 className="small-caps-title mt-10 mb-2 text-2xl">How the Art works, in five steps</h2>

      <Step
        number={1}
        title="Nine letters stand for nine ideas"
        picture={<LettersPicture />}
        view="alphabet"
        cta="See the alphabet"
        onOpen={onOpen}
      >
        <p>
          The Art uses nine letters, B to K. At their most basic they name nine attributes of God, which Llull calls
          “dignities” or absolute principles: goodness, greatness, duration, power, wisdom, will, virtue, truth and
          glory.
        </p>
      </Step>

      <Step
        number={2}
        title="Each letter has six meanings"
        picture={<MeaningsPicture />}
        view="alphabet"
        cta="See all six columns"
        onOpen={onOpen}
      >
        <p>
          The same letter also names a relation, a question, a kind of being, a virtue and a vice. B is goodness, but
          also difference, the question “whether?”, God, justice and avarice. So one string of letters can be read six
          ways, and a single combination yields many propositions and questions.
        </p>
      </Step>

      <Step
        number={3}
        title="Figures join the letters in pairs"
        picture={<PairsPicture />}
        view="first"
        cta="Open the first figure"
        onOpen={onOpen}
      >
        <p>
          The first figure puts the nine letters in a circle and joins each to every other. Each line is a proposition
          that can be read both ways: the line from B to C says that goodness is great and greatness is good. The
          second figure groups the relations in triangles, and the third lays out all 36 pairs in a table.
        </p>
      </Step>

      <Step
        number={4}
        title="Paper wheels make triples"
        picture={<WheelPicture />}
        view="wheel"
        cta="Turn the wheels"
        onOpen={onOpen}
      >
        <p>
          The fourth figure is a volvelle: three paper discs of letters pinned at the centre. Turning the inner two
          lines up triples of letters, such as B, C and D. A reader could work through every combination of three
          ideas simply by turning the wheels.
        </p>
      </Step>

      <Step
        number={5}
        title="A table lists every combination"
        picture={<TablePicture />}
        view="table"
        cta="Open the table"
        onOpen={onOpen}
      >
        <p>
          Finally, Llull writes out what the wheels produce: 84 columns, one for each set of three letters, with 20
          “chambers” in each. A letter T marks how to read them: letters before T are absolute principles, letters
          after it are relations. BCTD, for example, reads “goodness and greatness, with contrariety”.
        </p>
      </Step>

      <section aria-labelledby="llull-why" className="border-t border-border py-8">
        <h2 id="llull-why" className="small-caps-title mb-3 text-2xl">
          Why it still interests philosophers
        </h2>
        <div className="max-w-prose space-y-3">
          <p>
            Llull’s Art is one of the first attempts to make reasoning systematic by combining symbols. Two centuries
            and more later it fascinated Renaissance thinkers, and in 1666 the young Leibniz took it as a starting
            point for his own art of combinations, while criticising Llull’s choice of basic ideas as arbitrary.
          </p>
          <p>
            Popular histories, Martin Gardner’s among them, tell a story that runs from Llull’s wheels to logic
            machines and computers. Historians treat that line of descent with caution, but the wheels remain a
            striking picture of the hope that thinking could be done by turning a dial.
          </p>
        </div>
      </section>

      <section aria-labelledby="llull-reading" className="border-t border-border py-8">
        <h2 id="llull-reading" className="small-caps-title mb-4 text-2xl">
          Further reading
        </h2>
        <ul className="max-w-prose space-y-4" data-testid="llull-reading">
          {READING.map((r) => (
            <li key={r.title}>
              <p className="font-semibold">
                {r.href ? (
                  <a className="prose-link" href={r.href}>
                    {r.title}
                  </a>
                ) : (
                  r.title
                )}
              </p>
              <p className="text-[15px] text-muted-foreground">{r.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
