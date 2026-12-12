import { type KeyboardEvent, useEffect, useRef } from "react";
import {
  type Profile,
  DIAGRAM_FONTS,
  type Diagram as DiagramData,
  JUDGEMENT_ID,
  REWRITES,
  type Reading,
  type Rewrite,
  type StructureItem,
  printSegments,
  within,
} from "@philosophy-tools/engine-begriffsschrift";
import { cn } from "@philosophy-tools/ui";

/** The diagram drawn at this multiple of its layout size on screen. */
const SCREEN_SCALE = 1.3;

/**
 * The diagram as an ARIA tree. Each node of Frege's tree is a treeitem that
 * holds the strokes and text it draws; arrow keys move through the nodes in
 * reading order, and focus or hover highlights a node and everything under it.
 */
export function Diagram({
  diagram,
  items,
  description,
  highlight,
  onHighlight,
  selected,
  onSelect,
  onCommand,
  focusToken = 0,
  interactive = true,
  testId = "bs-diagram",
  treeId,
}: {
  diagram: DiagramData;
  items: StructureItem[];
  description: string;
  highlight: string | undefined;
  onHighlight: (id: string | undefined) => void;
  /** The selected node, for the editor. Defaults to the first. */
  selected?: string;
  onSelect?: (id: string) => void;
  /** Keys other than navigation; return true if handled. */
  onCommand?: (e: KeyboardEvent<SVGSVGElement>) => boolean;
  /** Changing this moves keyboard focus to the selected node (after an edit). */
  focusToken?: number;
  /** A read-only copy (the side-by-side view) is a single image. */
  interactive?: boolean;
  testId?: string;
  /** The tree's element id, for a toolbar's aria-controls. */
  treeId?: string;
}) {
  const refs = useRef(new Map<string, SVGGElement>());
  const found = items.findIndex((i) => i.id === selected);
  const current = found >= 0 ? found : 0;

  useEffect(() => {
    if (focusToken === 0) return;
    const item = items[current];
    if (item) refs.current.get(item.id)?.focus();
    // Only a new token moves focus; selection changes alone don't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusToken]);

  function focusItem(index: number) {
    const item = items[index];
    if (!item) return;
    onSelect?.(item.id);
    refs.current.get(item.id)?.focus();
  }

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    const moves: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowRight: current + 1,
      ArrowUp: current - 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: items.length - 1,
    };
    const target = moves[e.key];
    if (target !== undefined) {
      e.preventDefault();
      focusItem(Math.max(0, Math.min(items.length - 1, target)));
      return;
    }
    if (onCommand?.(e)) e.preventDefault();
  }

  const lit = (id: string) => highlight !== undefined && within(id, highlight);
  const box = highlight ? diagram.boxes[highlight] : undefined;
  const judgement = diagram.strokes.filter((s) => s.id === JUDGEMENT_ID);
  // Strokes of nodes that aren't tree items (none at present) still need drawing.
  const ids = new Set(items.map((i) => i.id));
  const orphans = [...new Set([...diagram.strokes, ...diagram.texts].map((p) => p.id))].filter((id) => id !== JUDGEMENT_ID && !ids.has(id));

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card p-3" data-testid={testId}>
      <svg
        id={treeId}
        role={interactive ? "tree" : "img"}
        aria-label={description}
        width={Math.ceil(diagram.width * SCREEN_SCALE)}
        height={Math.ceil(diagram.height * SCREEN_SCALE)}
        viewBox={`0 0 ${diagram.width} ${diagram.height}`}
        className="block text-foreground"
        onKeyDown={interactive ? onKeyDown : undefined}
        onPointerLeave={() => onHighlight(undefined)}
      >
        {box && (
          <rect
            x={box.x - 3}
            y={box.y - 3}
            width={box.width + 6}
            height={box.height + 6}
            rx={3}
            className="fill-muted stroke-primary"
            strokeWidth={0.75}
            strokeDasharray="3 2"
          />
        )}
        <g fill="none" stroke="currentColor" strokeLinecap="square" aria-hidden="true">
          {judgement.map((s, i) => s.kind === "line" && <line key={i} {...lineProps(s)} strokeWidth={s.width} />)}
        </g>
        {orphans.map((id) => (
          <g key={id} aria-hidden="true">
            <Strokes diagram={diagram} id={id} heavy={lit(id)} />
          </g>
        ))}
        {items.map((item, index) =>
          interactive ? (
            <g
              key={item.id}
              ref={(el) => {
                if (el) refs.current.set(item.id, el);
                else refs.current.delete(item.id);
              }}
              role="treeitem"
              aria-level={item.depth}
              aria-label={item.label}
              aria-selected={index === current}
              tabIndex={index === current ? 0 : -1}
              data-node={item.id}
              className={cn("outline-none", lit(item.id) ? "text-primary" : "text-foreground")}
              onFocus={() => {
                onSelect?.(item.id);
                onHighlight(item.id);
              }}
              onBlur={() => onHighlight(undefined)}
              onPointerEnter={() => onHighlight(item.id)}
              onClick={() => focusItem(index)}
            >
              <Strokes diagram={diagram} id={item.id} heavy={lit(item.id)} />
            </g>
          ) : (
            <g key={item.id} aria-hidden="true" className={lit(item.id) ? "text-primary" : "text-foreground"} onPointerEnter={() => onHighlight(item.id)}>
              <Strokes diagram={diagram} id={item.id} heavy={lit(item.id)} />
            </g>
          ),
        )}
      </svg>
    </div>
  );
}

function lineProps(s: Extract<DiagramData["strokes"][number], { kind: "line" }>) {
  return { x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 };
}

function Strokes({ diagram, id, heavy }: { diagram: DiagramData; id: string; heavy: boolean }) {
  const strokes = diagram.strokes.filter((s) => s.id === id);
  const texts = diagram.texts.filter((t) => t.id === id);
  const weight = (w: number) => (heavy ? w * 1.6 : w);
  return (
    <>
      <g fill="none" stroke="currentColor" strokeLinecap="square">
        {strokes.map((s, i) =>
          s.kind === "line" ? (
            <g key={i}>
              {/* A wide transparent copy makes thin strokes easy to point at. */}
              <line {...lineProps(s)} stroke="transparent" strokeWidth={10} />
              <line {...lineProps(s)} strokeWidth={weight(s.width)} />
            </g>
          ) : (
            <g key={i}>
              <path d={s.d} stroke="transparent" strokeWidth={10} />
              <path d={s.d} strokeWidth={weight(s.width)} strokeLinecap="butt" />
            </g>
          ),
        )}
      </g>
      {texts.map((t, i) => (
        <text
          key={i}
          x={t.x}
          y={t.y}
          fontSize={t.size}
          fontStyle={t.italic ? "italic" : undefined}
          fontWeight={heavy ? 700 : undefined}
          textAnchor={t.anchor}
          fill="currentColor"
          style={{ fontFamily: DIAGRAM_FONTS }}
        >
          {t.text}
        </text>
      ))}
    </>
  );
}

/** A modern reading whose pieces highlight the matching part of the diagram. */
export function ReadingText({
  reading,
  highlight,
  onHighlight,
  testId,
}: {
  reading: Reading;
  highlight: string | undefined;
  onHighlight: (id: string | undefined) => void;
  testId: string;
}) {
  const segments = printSegments(reading);
  return (
    <p className="font-serif text-xl leading-relaxed break-words" data-testid={testId} onPointerLeave={() => onHighlight(undefined)}>
      {segments.map((seg, i) => {
        const innermost = seg.refs[seg.refs.length - 1];
        const on = highlight !== undefined && seg.refs.some((r) => within(r, highlight));
        return (
          <span
            key={i}
            data-ref={innermost}
            className={cn("rounded-sm", on && "bg-muted text-primary")}
            onPointerEnter={() => onHighlight(innermost)}
          >
            {seg.text}
          </span>
        );
      })}
    </p>
  );
}

export function Rewrites({ rewrites }: { rewrites: { rule: Rewrite; count: number }[] }) {
  if (rewrites.length === 0) {
    return (
      <p className="text-muted-foreground" data-testid="bs-rewrites">
        Nothing to rewrite: the formula uses only Frege’s own primitives (if–then, not, every, identity).
      </p>
    );
  }
  return (
    <ul className="space-y-2" data-testid="bs-rewrites">
      {rewrites.map(({ rule, count }) => {
        const r = REWRITES[rule];
        return (
          <li key={rule}>
            <span className="font-serif text-lg">
              {r.modern} <span className="text-muted-foreground">becomes</span> {r.frege}
            </span>
            {count > 1 && <span className="ml-2 font-sans text-sm text-muted-foreground">({count} times)</span>}
            <span className="block text-[15px] text-muted-foreground">{r.note}</span>
          </li>
        );
      })}
    </ul>
  );
}

interface Compared {
  profile: Profile;
  rewrites: { rule: Rewrite; count: number }[];
}

/** What changes between the two books, in general and for the formula on screen. */
export function NotationDifferences({ here, there }: { here: Compared; there: Compared | undefined }) {
  const [early, late] = here.profile === "1879" ? [here, there] : [there, here];
  const rules = (c: Compared | undefined) => new Set(c?.rewrites.map((r) => r.rule) ?? []);
  const only = (a: Compared | undefined, b: Compared | undefined) => [...rules(a)].filter((r) => !rules(b).has(r));
  const specific = [...only(early, late), ...only(late, early)];
  return (
    <section aria-labelledby="bs-differences" className="mt-6 max-w-prose" data-testid="bs-differences">
      <h3 id="bs-differences" className="small-caps-title text-lg">
        What changes between 1879 and 1893
      </h3>
      {specific.length > 0 && (
        <ul className="mt-2 space-y-2">
          {specific.map((rule) => (
            <li key={rule}>
              <span className="font-sans text-sm font-semibold">{rules(early).has(rule) ? "1879" : "1893"}: </span>
              <span className="font-serif">
                {REWRITES[rule].modern} <span className="text-muted-foreground">becomes</span> {REWRITES[rule].frege}
              </span>
              <span className="block text-[15px] text-muted-foreground">{REWRITES[rule].note}</span>
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] text-muted-foreground">
        <li>The strokes are drawn lighter in Grundgesetze, and the concavity is shallower.</li>
        <li>
          In 1879 a content stroke turns what follows into a judgeable content. In 1893 the same stroke is the horizontal, a
          function whose value is a truth-value.
        </li>
        <li>
          Identity of content, written ≡ between names, gives way to the ordinary identity sign =. Since sentences now name
          truth-values, “if and only if” becomes an identity between two truth-values.
        </li>
        <li>Value-ranges, written with a Greek vowel and a smooth breathing, exist only in Grundgesetze.</li>
      </ul>
    </section>
  );
}

const HELP_1879: [string, string][] = [
  ["Judgement stroke", "The short vertical stroke at the far left. Without it the content is only presented, not asserted (§2)."],
  ["Content stroke", "The horizontal stroke that binds what follows it into one judgeable content (§2)."],
  [
    "Condition stroke",
    "A vertical stroke joining two contents. The upper one (the supercomponent) holds if the lower one (the subcomponent) does: the lower is the antecedent (§5).",
  ],
  ["Negation stroke", "A small stroke hanging under the content stroke denies everything to its right (§7)."],
  [
    "Concavity",
    "A dip in the content stroke holding a Gothic letter: what follows holds whatever the letter stands for. Latin letters are general over the whole judgement (§11).",
  ],
  ["Identity of content", "(c ≡ d): the names c and d have the same content (§8)."],
];

const HELP_1893: [string, string][] = [
  ["Judgement stroke", "As in 1879: the vertical stroke asserts that what follows is the True."],
  ["Horizontal", "The old content stroke, now a function: its value is the True for the True and the False for anything else."],
  ["Condition, negation, concavity", "Drawn as in 1879 but lighter, and read as functions from truth-values to truth-values."],
  ["Identity", "a = b: the same sign serves for objects and for truth-values, so (—A) = (—B) says A and B have the same truth-value."],
  [
    "Value-range",
    "ἐΦ(ε): the value-range of the function Φ, written here as {x : Φ(x)}. Basic Law V says two value-ranges are the same just when the functions agree everywhere.",
  ],
];

export function NotationHelp({ profile = "1879" }: { profile?: Profile }) {
  const entries = profile === "1893" ? HELP_1893 : HELP_1879;
  return (
    <section aria-labelledby="bs-help" className="mt-10 max-w-prose">
      <h2 id="bs-help" className="text-2xl font-semibold">
        Reading Frege’s notation
      </h2>
      <dl className="mt-4 space-y-3">
        {entries.map(([term, def]) => (
          <div key={term}>
            <dt className="font-sans font-semibold">{term}</dt>
            <dd className="text-muted-foreground">{def}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[15px] text-muted-foreground">
        Type ASCII if you prefer: <code>~</code> not, <code>&amp;</code> and, <code>v</code> or, <code>-&gt;</code> if–then,{" "}
        <code>&lt;-&gt;</code> iff, <code>all x</code> and <code>some x</code> for the quantifiers, <code>=</code> or{" "}
        <code>≡</code> for identity, and <code>{"{x : F(x)}"}</code> or <code>{"{x | F(x)}"}</code> for a value-range.
        {profile === "1879" && (
          <>
            {" "}
            Section numbers refer to <i>Begriffsschrift</i> (1879).
          </>
        )}
      </p>
    </section>
  );
}
