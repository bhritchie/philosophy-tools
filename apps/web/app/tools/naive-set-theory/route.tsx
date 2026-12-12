import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "@philosophy-tools/ui";
import { ConstructionNotice } from "~/components/construction-notice";
import { StarButton } from "~/components/star-button";
import { useStarred } from "~/lib/starred";
import { CHAPTERS } from "./chapters";
import { chapterId, contents } from "./contents";
import { manifest } from "./manifest";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const drawn = contents.filter((c) => c.drawn);

/** Which chapter is in view: the last one whose top has passed a line near the top of the window. */
function useCurrentChapter(): number {
  const [current, setCurrent] = useState(1);
  useEffect(() => {
    const sections = drawn
      .map((c) => document.getElementById(chapterId(c.n)))
      .filter((el): el is HTMLElement => el !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let n = drawn[0]?.n ?? 1;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) n = Number(el.dataset.chapter);
      setCurrent(n);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return current;
}

function jumpTo(n: number) {
  const el = document.getElementById(chapterId(n));
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${chapterId(n)}`);
  // Move focus to the chapter heading so keyboard and screen reader users land there too.
  const heading = document.getElementById(`${chapterId(n)}-title`);
  heading?.setAttribute("tabindex", "-1");
  heading?.focus({ preventScroll: true });
}

function ChapterNav({ current }: { current: number }) {
  return (
    <nav aria-label="Chapters" className="sticky top-6 hidden max-h-[calc(100vh-3rem)] overflow-y-auto pr-2 lg:block">
      <p className="small-caps-title mb-2 text-lg text-primary">Contents</p>
      <ol className="space-y-0.5 font-sans text-[15px] leading-snug">
        {contents.map((c) => (
          <li key={c.n}>
            {c.drawn ? (
              <a
                href={`#${chapterId(c.n)}`}
                aria-current={current === c.n ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  jumpTo(c.n);
                }}
                className={cn(
                  "flex gap-2 rounded-sm border-l-2 py-1 pl-2 transition-colors",
                  current === c.n
                    ? "border-primary font-semibold text-primary"
                    : "border-transparent text-foreground hover:border-border hover:text-primary",
                )}
              >
                <span className="w-5 shrink-0 text-right tabular-nums">{c.n}</span>
                <span>{c.title}</span>
              </a>
            ) : (
              <span className="flex gap-2 border-l-2 border-transparent py-1 pl-2 text-muted-foreground/70">
                <span className="w-5 shrink-0 text-right tabular-nums">{c.n}</span>
                <span>
                  {c.title}
                  <span className="sr-only"> (not yet illustrated)</span>
                </span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** On narrow screens: a bar that stays at the top with a chapter menu. */
function ChapterBar({ current }: { current: number }) {
  return (
    <div className="sticky top-0 z-10 -mx-6 mb-8 border-b border-border bg-background/95 px-6 py-2 backdrop-blur sm:-mx-8 sm:px-8 lg:hidden">
      <label className="flex items-center gap-3">
        <span className="small-caps-title shrink-0 text-primary">Chapter</span>
        <select
          className="min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 font-sans text-[15px]"
          value={current}
          onChange={(e) => jumpTo(Number(e.target.value))}
        >
          {contents.map((c) => (
            <option key={c.n} value={c.n} disabled={!c.drawn}>
              {c.n}. {c.title}
              {c.drawn ? "" : " (to come)"}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

const noSubscribe = () => () => {};

export default function NaiveSetTheory() {
  const current = useCurrentChapter();
  // True once React has hydrated, so tests can wait before using controls.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const { isStarred, toggle } = useStarred();
  return (
    <div data-hydrated={hydrated}>
      <header className="rise mb-8 max-w-prose">
        <div className="flex items-start gap-3">
          <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">
            Illustrations to accompany <em>Halmos’ Naive Set Theory</em>
          </h1>
          <StarButton
            title={manifest.title}
            starred={isStarred(manifest.slug)}
            onToggle={() => toggle(manifest.slug)}
            className="mt-2"
          />
        </div>
        <p className="mt-3 text-muted-foreground">
          Pictures and small experiments for each chapter of Paul Halmos’ <em>Naive Set Theory</em> (1960), meant to be
          read beside the book. Chapter numbers and titles follow it; the words and pictures here are our own.
        </p>
        {manifest.status === "building" && (
          <div className="mt-6">
            <ConstructionNotice title="Under construction">
              This is a draft and has not been checked for correctness. Chapters 1 to {drawn.length} are
              illustrated so far.
            </ConstructionNotice>
          </div>
        )}
      </header>

      <ChapterBar current={current} />

      <div className="lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10">
        <div>
          <ChapterNav current={current} />
        </div>
        <div className="space-y-14">
          {drawn.map((c) => {
            const Chapter = CHAPTERS[c.n];
            return Chapter ? <Chapter key={c.n} /> : null;
          })}
          <section className="border-t border-border pt-10 text-muted-foreground" aria-label="Still to come">
            <p className="small-caps-title text-lg text-primary">To come</p>
            <p className="mt-2 max-w-prose">
              Chapters {drawn.length + 1} to {contents.length}: relations, functions and families; the numbers; order and
              choice; ordinals; and cardinals.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
