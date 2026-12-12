import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type Profile,
  DIAGRAM_FONTS,
  type Diagram as DiagramData,
  JUDGEMENT_ID,
  REWRITES,
  type ModernStyle,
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
  aside,
}: {
  diagram: DiagramData;
  items: StructureItem[];
  description: string;
  highlight: string | undefined;
  onHighlight: (id: string | undefined) => void;
  /** The selected node, for the editor: outlined until it is cleared. None at first. */
  selected?: string;
  onSelect?: (id: string | undefined) => void;
  /** Keys other than navigation; return true if handled. */
  onCommand?: (e: KeyboardEvent<SVGSVGElement>) => boolean;
  /** Changing this moves keyboard focus to the selected node (after an edit). */
  focusToken?: number;
  /** A read-only copy (the side-by-side view) is a single image. */
  interactive?: boolean;
  testId?: string;
  /** The tree's element id, for a toolbar's aria-controls. */
  treeId?: string;
  /** Shown inside the frame, to the right of the diagram (below it when there's no room). */
  aside?: ReactNode;
}) {
  const refs = useRef(new Map<string, SVGGElement>());
  const found = selected === undefined ? -1 : items.findIndex((i) => i.id === selected);
  // The node that takes Tab focus: the selected one, or the first.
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
    if (e.key === "Escape" && found >= 0 && onSelect) {
      e.preventDefault();
      onSelect(undefined);
      return;
    }
    if (onCommand?.(e)) e.preventDefault();
  }

  const chosen = found >= 0 ? items[found]?.id : undefined;
  const lit = (id: string) =>
    (highlight !== undefined && within(id, highlight)) || (chosen !== undefined && within(id, chosen));
  const hoverBox = highlight && highlight !== chosen ? diagram.boxes[highlight] : undefined;
  const chosenBox = chosen ? diagram.boxes[chosen] : undefined;
  const judgement = diagram.strokes.filter((s) => s.id === JUDGEMENT_ID);
  // Strokes of nodes that aren't tree items (none at present) still need drawing.
  const ids = new Set(items.map((i) => i.id));
  const orphans = [...new Set([...diagram.strokes, ...diagram.texts].map((p) => p.id))].filter((id) => id !== JUDGEMENT_ID && !ids.has(id));

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-md border border-border bg-card p-3",
        aside !== undefined && "flex flex-wrap items-start justify-between gap-x-4 gap-y-2",
      )}
      data-testid={testId}
    >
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
        {chosenBox && (
          <rect
            x={chosenBox.x - 3}
            y={chosenBox.y - 3}
            width={chosenBox.width + 6}
            height={chosenBox.height + 6}
            rx={3}
            className="fill-muted stroke-primary"
            strokeWidth={1}
            data-testid={`${testId}-selection`}
          />
        )}
        {hoverBox && (
          <rect
            x={hoverBox.x - 3}
            y={hoverBox.y - 3}
            width={hoverBox.width + 6}
            height={hoverBox.height + 6}
            rx={3}
            className={chosenBox ? "fill-none stroke-primary" : "fill-muted stroke-primary"}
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
              aria-selected={index === found}
              tabIndex={index === current ? 0 : -1}
              data-node={item.id}
              className={cn("outline-none", lit(item.id) ? "text-primary" : "text-foreground")}
              onFocus={() => {
                if (index !== found) onSelect?.(item.id);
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
      {aside}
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
  style,
}: {
  reading: Reading;
  highlight: string | undefined;
  onHighlight: (id: string | undefined) => void;
  testId: string;
  style?: ModernStyle;
}) {
  const segments = printSegments(reading, style);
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
      <div className="flex items-center">
        <h3 id="bs-differences" className="small-caps-title text-lg">
          What changes between 1879 and 1893
        </h3>
        <Info label="What changes in general" className="ml-1">
      <ul className="list-disc space-y-1 pl-5">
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
        </Info>
      </div>
      {specific.length === 0 && (
        <p className="mt-1 text-[15px] text-muted-foreground">Nothing in this formula is written differently, apart from the strokes.</p>
      )}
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
    </section>
  );
}

/**
 * A small ⓘ button that shows more about something on demand, in a panel
 * that floats below it. Escape or a click elsewhere closes it.
 */
export function Info({
  label,
  children,
  className,
  testId,
}: {
  /** What the panel explains, for the button's name and tooltip. */
  label: string;
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [right, setRight] = useState(false);
  const id = useId();
  const wrapper = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function away(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function toggle() {
    const box = button.current?.getBoundingClientRect();
    // Open towards the side with more room.
    setRight(box ? box.left > window.innerWidth / 2 : false);
    setOpen((o) => !o);
  }

  return (
    <span ref={wrapper} className={cn("relative inline-block align-middle", className)}>
      <button
        ref={button}
        type="button"
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground",
          open && "bg-muted text-foreground",
        )}
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <InfoIcon />
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className={cn(
            "absolute top-full z-20 mt-1 block w-[min(24rem,85vw)] rounded-md border border-border bg-card p-3 text-left font-serif text-[15px] font-normal normal-case tracking-normal text-foreground shadow-md",
            right ? "right-0" : "left-0",
          )}
          data-testid={testId}
        >
          {children}
        </span>
      )}
    </span>
  );
}

function InfoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}
