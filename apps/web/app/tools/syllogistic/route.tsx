import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  type Argument,
  DEFAULT_PRESET,
  DEFAULT_PROFILE,
  type Figure,
  type LetterStyle,
  type Match,
  MAX_TERMS,
  MOODS,
  PROFILES,
  PROFILE_NAMES,
  type Profile,
  type Shape,
  type Symbols,
  asSets,
  check,
  checkFol,
  checkRules,
  existenceNeeded,
  folToLetters,
  fromMood,
  label,
  letters,
  nameOf,
  parseArgument,
  parseFolLines,
  premisePicture,
  preset,
  presets,
  printArgument,
  printFol,
  printFormula,
  printLetters,
  printWords,
  recognise,
  shapeOf,
  standardOrder,
  termsOf,
} from "@philosophy-tools/engine-syllogistic";
import { Button, cn } from "@philosophy-tools/ui";
import { CopyIcon, Info } from "~/components/info";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Learn } from "./learn";
import { decodeShare, encodeShare } from "./share";
import { Venn, describeVenn, regionName } from "./venn";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const label_ = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const h2 = "text-2xl font-semibold";

const PROFILE_HELP: Record<Profile, string> = {
  nonempty: "Every term names something. This is how Aristotle reasons, and all 24 traditional moods are valid.",
  modern:
    "Terms may be empty, as in modern predicate logic. “All S are P” is true when there are no S, so 9 of the 24 moods fail.",
  medieval:
    "Terms may be empty, but affirmatives say their subject exists and “Not all S are P” is true when there are no S. The same 24 moods are valid.",
};

/** How a verdict names its assumptions: "Valid if every term names something". */
const PROFILE_PHRASE: Record<Profile, string> = {
  nonempty: "if every term names something",
  modern: "on the modern reading",
  medieval: "on the medieval reading",
};

const FIGURE_NAMES: Record<Figure, string> = { 1: "First figure", 2: "Second figure", 3: "Third figure", 4: "Fourth figure" };

const noSubscribe = () => () => {};

type View = "learn" | "check";
const VIEWS: [View, string][] = [
  ["learn", "Learn"],
  ["check", "Check"],
];

/** The tab a URL fragment opens: #check or a share link for the checker, anything else Learn. */
function viewOf(hash: string): View {
  return hash === "#check" || /(?:^#|&)a=/.test(hash) ? "check" : "learn";
}

const initial = preset(DEFAULT_PRESET) ?? (presets[0] as (typeof presets)[number]);
const CONCLUSION_MARK = /^\s*(?:∴|⊢|\|-|(?:therefore|so|hence|thus)\b,?)\s*/i;

interface Analysis {
  arg: Argument;
  shape?: Shape;
  notSyllogism?: string;
  verdicts: Record<Profile, ReturnType<typeof check>>;
}

function analyse(arg: Argument): Analysis | { tooMany: number } {
  const n = termsOf(arg).length;
  if (n > MAX_TERMS) return { tooMany: n };
  const s = shapeOf(arg);
  const verdicts = Object.fromEntries(PROFILES.map((p) => [p, check(arg, p)])) as Analysis["verdicts"];
  return s.ok ? { arg, shape: s.shape, verdicts } : { arg, notSyllogism: s.reason, verdicts };
}

/** "horses" or "horses and unicorns". */
function andList(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export default function Syllogistic() {
  const [presetId, setPresetId] = useState<string>(initial.id);
  const [text, setText] = useState(initial.text);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [style, setStyle] = useState<LetterStyle>("SaP");
  const [threeFigures, setThreeFigures] = useState(false);
  const [symbols, setSymbols] = useState<Symbols>("unicode");
  const [folText, setFolText] = useState("∀x(Mx → Px)\n∃x(Sx ∧ Mx)\n∴ ∃x(Sx ∧ Px)");
  const [figureFilter, setFigureFilter] = useState<"all" | Figure>("all");
  const [message, setMessage] = useState<string | undefined>();

  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  // The tab lives in the URL fragment, so Back and Forward move between tabs. The server never sees the
  // fragment, so the first render (and hydration) shows Learn.
  const location = useLocation();
  const navigate = useNavigate();
  const view: View = hydrated ? viewOf(location.hash) : "learn";

  function chooseView(v: View) {
    if (v !== view) void navigate({ hash: v === "check" ? "check" : "" });
  }

  // Open a share link once, after hydration.
  useEffect(() => {
    void decodeShare(window.location.hash).then((shared) => {
      if (!shared) return;
      setText(shared.text);
      setProfile(shared.profile);
      setStyle(shared.letters);
      setThreeFigures(shared.threeFigures);
      setPresetId("");
    });
  }, []);

  const parsed = useMemo(() => parseArgument(text), [text]);
  const analysis = useMemo(() => (parsed.ok ? analyse(parsed.argument) : undefined), [parsed]);
  const a = analysis && "arg" in analysis ? analysis : undefined;

  function change(next: string) {
    setText(next);
    setPresetId("");
    setMessage(undefined);
  }

  function choosePreset(id: string) {
    const p = preset(id);
    if (!p) return;
    setPresetId(id);
    setText(p.text);
    setMessage(undefined);
  }

  /** Load a mood, keeping the current argument's terms when it is a syllogism. */
  function chooseMood(mood: string, figure: Figure) {
    const roles = a?.shape
      ? { S: label(a.arg, a.shape.minor), M: label(a.arg, a.shape.middle), P: label(a.arg, a.shape.major) }
      : undefined;
    const arg = fromMood(mood, figure, roles);
    const singleLetters = Object.values(arg.labels).every((l) => /^[a-z]$/i.test(l));
    setText(printArgument(arg, singleLetters ? { letters: style } : { profile }));
    setPresetId("");
    setMessage(`Loaded ${nameOf(mood, figure) ?? `${mood}-${figure}`}.`);
  }

  function applyAlternative(line: number, alternative: string) {
    const lines = text.split(/\r?\n/);
    const old = lines[line - 1] ?? "";
    const mark = CONCLUSION_MARK.exec(old)?.[0] ?? "";
    lines[line - 1] = `${mark}${alternative}`;
    change(lines.join("\n"));
  }

  async function copy(content: string, done: string) {
    try {
      await navigator.clipboard.writeText(content);
      setMessage(done);
    } catch {
      setMessage("Couldn’t copy. Select the text and copy it yourself.");
    }
  }

  async function copyLink() {
    const fragment = await encodeShare({ text, profile, letters: style, threeFigures });
    const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
    window.history.replaceState(null, "", `#${fragment}`);
    await copy(url, "Link copied. It holds the argument and your settings; nothing is stored on a server.");
  }

  const shownMoods = MOODS.filter((m) => !(threeFigures && m.figure === 4));
  const currentName = a?.shape ? nameOf(a.shape.mood, a.shape.figure) : undefined;
  const currentMoodValue = currentName && !(threeFigures && a?.shape?.figure === 4) ? currentName : "";

  return (
    <div data-hydrated={hydrated ? "true" : undefined}>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 border-b border-border">
        {VIEWS.map(([v, name], i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`sy-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`sy-panel-${v}`}
            tabIndex={view === v ? 0 : -1}
            className={
              view === v
                ? "-mb-px min-h-11 rounded-t-md border border-b-0 border-border bg-background px-3 font-sans text-[15px] font-semibold sm:px-4"
                : "min-h-11 px-3 font-sans text-[15px] text-muted-foreground hover:text-foreground sm:px-4"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (by === 0) return;
              const next = VIEWS[(i + by + VIEWS.length) % VIEWS.length]?.[0] ?? v;
              chooseView(next);
              document.getElementById(`sy-tab-${next}`)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="sy-panel-learn" aria-labelledby="sy-tab-learn">
          <Learn
            onTry={(t) => {
              change(t);
              setMessage("Opened the example in the checker.");
              chooseView("check");
            }}
          />
        </div>
      )}

      {view === "check" && (
        <div role="tabpanel" id="sy-panel-check" aria-labelledby="sy-tab-check">
          <section aria-labelledby="sy-argument" className="space-y-4">
            <h2 id="sy-argument" className="sr-only">
              Argument
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex items-end">
                <label className="flex flex-col gap-1">
                  <span className={label_}>Example</span>
                  <select className={select} value={presetId} onChange={(e) => choosePreset(e.target.value)}>
                    {presetId === "" && <option value="">Your argument</option>}
                    {presets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </label>
                {preset(presetId) && (
                  <Info label="About this example" className="mb-1.5 ml-1" testId="sy-note">
                    {preset(presetId)?.note}
                  </Info>
                )}
              </div>
              <label className="flex flex-col gap-1">
                <span className={label_}>Mood</span>
                <select
                  className={select}
                  value={currentMoodValue}
                  onChange={(e) => {
                    const m = MOODS.find((x) => x.name === e.target.value);
                    if (m) chooseMood(m.mood, m.figure);
                  }}
                >
                  {currentMoodValue === "" && <option value="">Choose a mood</option>}
                  {([1, 2, 3, 4] as Figure[])
                    .filter((f) => !(threeFigures && f === 4))
                    .map((f) => (
                      <optgroup key={f} label={FIGURE_NAMES[f]}>
                        {shownMoods
                          .filter((m) => m.figure === f)
                          .map((m) => (
                            <option key={m.name} value={m.name}>
                              {m.name} ({m.mood})
                            </option>
                          ))}
                      </optgroup>
                    ))}
                </select>
              </label>
              <div className="flex items-end">
                <label className="flex flex-col gap-1">
                  <span className={label_}>Assumptions</span>
                  <select
                    className={select}
                    value={profile}
                    onChange={(e) => setProfile(e.target.value as Profile)}
                    data-testid="sy-profile"
                  >
                    {PROFILES.map((p) => (
                      <option key={p} value={p}>
                        {PROFILE_NAMES[p]}
                      </option>
                    ))}
                  </select>
                </label>
                <Info label="About the assumptions" className="mb-1.5 ml-1">
                  {PROFILES.map((p) => (
                    <span key={p} className="mb-2 block last:mb-0">
                      <strong className="font-semibold">{PROFILE_NAMES[p]}.</strong> {PROFILE_HELP[p]}
                    </span>
                  ))}
                </Info>
              </div>
              <label className="flex flex-col gap-1">
                <span className={label_}>Letters</span>
                <select className={select} value={style} onChange={(e) => setStyle(e.target.value as LetterStyle)}>
                  <option value="SaP">Textbook (SaP)</option>
                  <option value="Aab">Aristotle (Aab)</option>
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-2 font-sans text-[15px]">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={threeFigures}
                  onChange={(e) => setThreeFigures(e.target.checked)}
                />
                Aristotle’s three figures only
              </label>
              <Button variant="outline" onClick={() => void copyLink()}>
                Copy link
              </Button>
            </div>
            {message && (
              <p className="font-sans text-[15px]" role="status" data-testid="sy-message">
                {message}
              </p>
            )}

            <div>
              <div className="flex items-center">
                <label htmlFor="sy-input" className={label_}>
                  Premises and conclusion, one per line
                </label>
                <Info label="Typing tips">
                  <span className="block">
                    Write each line as <em>All S are P</em>, <em>No S are P</em>, <em>Some S are P</em>, <em>Some S are not P</em> or{" "}
                    <em>Not all S are P</em>. <em>Every</em> and <em>is</em> work too.
                  </span>
                  <span className="mt-2 block">
                    Or use letters: <code>MaP</code> in textbook order (subject, form, predicate), or <code>Aab</code> in Aristotle’s
                    (a belongs to every b). <code>Aab, Abc ⊢ Aac</code> on one line works too.
                  </span>
                  <span className="mt-2 block">
                    The last line is the conclusion; you can mark it with ∴, <em>So</em> or <em>Therefore</em>. Use the same words for a
                    term each time; singular and plural match (man, men).
                  </span>
                </Info>
              </div>
              <textarea
                id="sy-input"
                className="mt-1 min-h-32 w-full max-w-2xl rounded-md border border-input bg-card p-3 font-serif text-lg leading-relaxed"
                value={text}
                onChange={(e) => change(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-invalid={parsed.ok ? undefined : true}
                aria-describedby="sy-errors"
              />
              <div id="sy-errors" data-testid="sy-errors" className="mt-1 space-y-1 font-sans text-[15px]">
                {!parsed.ok &&
                  parsed.errors.map((e, i) => (
                    <p key={i} className="text-destructive">
                      Line {e.line}: {e.message}{" "}
                      {e.alternatives?.map((alt) => (
                        <button
                          key={alt}
                          type="button"
                          className="mr-2 rounded-md border border-input bg-card px-2 py-1 text-foreground hover:bg-muted"
                          onClick={() => applyAlternative(e.line, alt)}
                        >
                          Use “{alt}”
                        </button>
                      ))}
                    </p>
                  ))}
                {analysis && "tooMany" in analysis && (
                  <p className="text-destructive">
                    This argument has {analysis.tooMany} terms. The checker handles up to {MAX_TERMS}; longer chains come in a later version.
                  </p>
                )}
              </div>
            </div>
          </section>

          {a && (
            <>
              <VerdictSection a={a} profile={profile} setProfile={setProfile} threeFigures={threeFigures} />
              <DiagramSection a={a} profile={profile} />
              <NotationsSection a={a} profile={profile} style={style} symbols={symbols} setSymbols={setSymbols} copy={copy} />
            </>
          )}

          <FolSection
            text={folText}
            setText={setFolText}
            profile={profile}
            onOpen={(letters) => {
              change(letters);
              setMessage("Opened the formulas as a syllogism.");
              document.getElementById("sy-input")?.focus();
            }}
          />

          <MoodTable
            moods={shownMoods}
            profile={profile}
            figure={figureFilter}
            setFigure={setFigureFilter}
            threeFigures={threeFigures}
            roles={
              a?.shape ? { S: label(a.arg, a.shape.minor), M: label(a.arg, a.shape.middle), P: label(a.arg, a.shape.major) } : undefined
            }
            onOpen={chooseMood}
          />
        </div>
      )}
    </div>
  );
}

function VerdictSection({
  a,
  profile,
  setProfile,
  threeFigures,
}: {
  a: Analysis;
  profile: Profile;
  setProfile: (p: Profile) => void;
  threeFigures: boolean;
}) {
  const verdict = a.verdicts[profile];
  const needs = existenceNeeded(a.arg);
  const name = a.shape ? nameOf(a.shape.mood, a.shape.figure) : undefined;
  const rules = a.shape ? checkRules(a.arg, a.shape, profile) : [];
  const broken = rules.filter((r) => !r.ok);
  return (
    <section aria-labelledby="sy-verdict" className="mt-8">
      <h2 id="sy-verdict" className={h2}>
        Verdict
      </h2>
      <p className="mt-2 text-xl" data-testid="sy-verdict-text">
        <strong className={cn("font-semibold", verdict.valid ? "text-success" : "text-destructive")}>
          {verdict.valid ? "Valid" : "Invalid"}
        </strong>{" "}
        <span className="text-muted-foreground">{PROFILE_PHRASE[profile]}</span>
        {!verdict.valid && broken.length > 0 && <span>: {andList(broken.map((r) => r.fallacy.toLowerCase()))}</span>}
      </p>
      <p className="mt-1 font-sans text-[15px] text-muted-foreground" data-testid="sy-shape">
        {a.shape ? (
          a.shape.figure === 4 && threeFigures ? (
            <>Fourth figure, {a.shape.mood}. This is not one of Aristotle’s three figures.</>
          ) : (
            <>
              {FIGURE_NAMES[a.shape.figure]}, {a.shape.mood}
              {name ? <>, {name}</> : null}. Minor term {label(a.arg, a.shape.minor)}, middle term {label(a.arg, a.shape.middle)},
              major term {label(a.arg, a.shape.major)}.
            </>
          )
        ) : (
          <>Not a standard syllogism: {a.notSyllogism}</>
        )}
      </p>

      <div className="mt-4 grid max-w-2xl grid-cols-3 gap-2" role="group" aria-label="Verdict under each set of assumptions">
        {PROFILES.map((p) => {
          const v = a.verdicts[p];
          return (
            <button
              key={p}
              type="button"
              aria-pressed={p === profile}
              onClick={() => setProfile(p)}
              className={cn(
                "min-h-11 rounded-md border px-3 py-2 text-left font-sans",
                p === profile ? "border-primary bg-card" : "border-border hover:bg-muted",
              )}
              data-testid={`sy-verdict-${p}`}
            >
              <span className="block text-sm text-muted-foreground">{PROFILE_NAMES[p]}</span>
              <span className={cn("block text-[15px] font-semibold", v.valid ? "text-success" : "text-destructive")}>
                {v.valid ? "✓ Valid" : "✗ Invalid"}
              </span>
            </button>
          );
        })}
      </div>
      {needs.length > 0 && (
        <p className="mt-3 max-w-prose" data-testid="sy-needs">
          It is valid only if there are {needs.map((set) => andList(set.map((t) => label(a.arg, t)))).join(", or if there are ")}.
          That is why it fails on the modern reading.
        </p>
      )}

      {a.shape && (
        <details className="mt-4 max-w-2xl">
          <summary className="cursor-pointer font-sans text-[15px] text-muted-foreground hover:text-foreground">
            Traditional rules
          </summary>
          <ul className="mt-2 space-y-1 text-[15px]" data-testid="sy-rules">
            {rules.map((r) => (
              <li key={r.id} className={cn(!r.applies && "text-muted-foreground")}>
                <span aria-hidden="true" className={cn("mr-2 font-sans", r.ok ? "text-success" : "text-destructive")}>
                  {r.applies ? (r.ok ? "✓" : "✗") : "–"}
                </span>
                {r.rule}
                {!r.ok && <> Broken: {r.fallacy.toLowerCase()}.</>}
                {!r.applies && <> (Not a rule with these assumptions.)</>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function DiagramSection({ a, profile }: { a: Analysis; profile: Profile }) {
  const terms = termsOf(a.arg);
  if (terms.length > 3) return null;
  const order = a.shape ? [a.shape.minor, a.shape.major, a.shape.middle] : terms;
  const labels = order.map((t) => label(a.arg, t));
  const pic = premisePicture(a.arg, profile, order);
  const marks = pic.marks.map((m) => m.regions);
  const verdict = a.verdicts[profile];
  const counter = verdict.valid ? undefined : verdict.counterexample;
  // The counterexample's regions, reindexed into drawing order.
  const reindex = (r: number) =>
    counter ? counter.terms.reduce((acc, t, i) => ((r >> i) % 2 === 1 ? acc | (1 << order.indexOf(t)) : acc), 0) : r;
  const inhabited = counter ? counter.inhabited.flatMap((on, r) => (on ? [reindex(r)] : [])) : [];
  const empty = Array.from({ length: 2 ** order.length }, (_, r) => r).filter((r) => r !== 0 && !inhabited.includes(r));
  const sets = counter ? asSets(counter) : undefined;
  const conclusion = printWords(a.arg.conclusion, a.arg, profile);
  return (
    <section aria-labelledby="sy-diagram" className="mt-10">
      <h2 id="sy-diagram" className={h2}>
        Venn diagram
      </h2>
      <div className="mt-3 grid max-w-4xl gap-6 md:grid-cols-2">
        <figure>
          <Venn
            labels={labels}
            shaded={pic.shaded}
            marks={marks}
            description={describeVenn(labels, pic.shaded, marks)}
            testId="sy-venn-premises"
          />
          <figcaption className="mt-2 max-w-prose text-[15px]">
            {pic.inconsistent ? (
              <>The premises contradict each other, so nothing can make them all true.</>
            ) : (
              <>
                What the premises say. Shaded regions are empty; an × means something is there (on a line, in one of the two regions).
                {pic.unplaced.length > 0 && (
                  <> Not drawn: there are {andList(pic.unplaced.map((ts) => andList(ts.map((t) => label(a.arg, t)))))}.</>
                )}{" "}
                The conclusion says: {conclusion}.
              </>
            )}
          </figcaption>
        </figure>
        {counter && sets && (
          <figure data-testid="sy-counterexample">
            <Venn
              labels={labels}
              shaded={empty}
              marks={inhabited.filter((r) => r !== 0).map((r) => [r])}
              description={`Counterexample. ${describeVenn(labels, empty, inhabited.map((r) => [r]))}`}
              testId="sy-venn-counter"
            />
            <figcaption className="mt-2 max-w-prose text-[15px]">
              <span className="font-semibold">A counterexample.</span> Each × is one thing; everywhere else is empty. The premises are
              true here and the conclusion false.
              <span className="mt-1 block font-sans" data-testid="sy-sets">
                {order.map((t) => `${label(a.arg, t)} = {${(sets.members[t] ?? []).join(", ")}}`).join("; ")}
                {inhabited.includes(0) && `; and ${sets.regionOf.indexOf(0) + 1}, which is none of them`}
              </span>
              {inhabited.length > 0 && (
                <span className="mt-1 block text-muted-foreground">
                  {sets.regionOf
                    .map((r, i) => `${i + 1}: ${regionName(order.map((t) => label(a.arg, t)), reindex(r))}`)
                    .join(". ")}
                  .
                </span>
              )}
              {inhabited.length === 0 && <span className="mt-1 block">Nothing exists at all.</span>}
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

function NotationsSection({
  a,
  profile,
  style,
  symbols,
  setSymbols,
  copy,
}: {
  a: Analysis;
  profile: Profile;
  style: LetterStyle;
  symbols: Symbols;
  setSymbols: (s: Symbols) => void;
  copy: (text: string, done: string) => Promise<void>;
}) {
  const arg = a.shape ? standardOrder(a.arg, a.shape) : a.arg;
  const map = letters(arg, style, a.shape);
  const fol = printFol(arg, profile, symbols);
  const lettersText = [...arg.premises.map((p) => printLetters(p, map, style)), printLetters(arg.conclusion, map, style)];
  const words = [...arg.premises.map((p) => printWords(p, arg, profile)), printWords(arg.conclusion, arg, profile)];
  const folLines = [...fol.premises, ...fol.assumptions, `${symbols === "latex" ? "\\therefore " : "∴ "}${fol.conclusion}`];
  const legend = (m: Record<string, string>) =>
    Object.entries(m)
      .filter(([k]) => m[k] !== label(arg, k))
      .map(([k, l]) => `${l}: ${label(arg, k)}`)
      .join(", ");
  const row = "grid gap-1 md:grid-cols-[12rem_1fr] md:gap-4";
  return (
    <section aria-labelledby="sy-notations" className="mt-10">
      <h2 id="sy-notations" className={h2}>
        In other notations
      </h2>
      <div className="mt-3 max-w-4xl space-y-5">
        <div className={row}>
          <h3 className={label_}>Words{a.shape ? ", major premise first" : ""}</h3>
          <ol className="text-lg" data-testid="sy-words">
            {words.map((w, i) => (
              <li key={i}>{i === words.length - 1 ? `∴ ${w}` : w}</li>
            ))}
          </ol>
        </div>
        <div className={row}>
          <h3 className={label_}>Letters</h3>
          <div>
            <p className="font-serif text-lg" data-testid="sy-letters">
              {lettersText.slice(0, -1).join(", ")} ∴ {lettersText[lettersText.length - 1]}
            </p>
            {legend(map) && <p className="font-sans text-sm text-muted-foreground">{legend(map)}</p>}
          </div>
        </div>
        <div className={row}>
          <div className="flex items-start gap-1">
            <h3 className={label_}>Predicate logic</h3>
            <Info label="About the translation" className="-mt-1.5">
              {profile === "modern" && <>Each proposition becomes its usual first-order formula.</>}
              {profile === "nonempty" && (
                <>Each proposition becomes its usual first-order formula, and each term’s non-emptiness becomes an extra premise.</>
              )}
              {profile === "medieval" && (
                <>“All S are P” also says there are S; “Not all S are P” is also true when there are no S.</>
              )}
            </Info>
          </div>
          <div>
            <div className="relative">
              <ol
                className={cn(
                  "rounded-md border border-border bg-card p-3 pr-12",
                  symbols === "unicode" ? "font-serif text-lg" : "font-mono text-sm",
                )}
                data-testid="sy-fol"
              >
                {folLines.map((l, i) => (
                  <li key={i}>
                    {l}
                    {i >= fol.premises.length && i < fol.premises.length + fol.assumptions.length && (
                      <span className="ml-2 font-sans text-sm text-muted-foreground">(assumed)</span>
                    )}
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className="absolute top-1.5 right-1.5 inline-flex size-9 items-center justify-center rounded-md bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Copy the formulas"
                title="Copy the formulas"
                onClick={() => void copy(folLines.join("\n"), "Formulas copied.")}
              >
                <CopyIcon />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {legend(fol.letters) && <p className="font-sans text-sm text-muted-foreground">{legend(fol.letters)}</p>}
              <label className="flex items-center gap-2 font-sans text-sm">
                <span className="text-muted-foreground">Symbols</span>
                <select
                  className="min-h-9 rounded-md border border-input bg-card px-2"
                  value={symbols}
                  onChange={(e) => setSymbols(e.target.value as Symbols)}
                >
                  <option value="unicode">Unicode</option>
                  <option value="ascii">ASCII</option>
                  <option value="latex">LaTeX</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A categorical proposition over predicate letters, in words. */
function formWords(m: Match, profile: Profile): string {
  const prop = { form: m.form, subject: m.subject, predicate: m.predicate };
  return printWords(prop, { premises: [], conclusion: prop, labels: {} }, profile);
}

function FolSection({
  text,
  setText,
  profile,
  onOpen,
}: {
  text: string;
  setText: (t: string) => void;
  profile: Profile;
  onOpen: (letters: string) => void;
}) {
  const lines = parseFolLines(text);
  const ok = lines.flatMap((l) => (l.result.ok ? [{ formula: l.result.formula, text: l.text, line: l }] : []));
  const allOk = ok.length === lines.length && lines.length > 0;
  let verdict: ReturnType<typeof checkFol> | undefined;
  let tooBig = false;
  if (allOk && ok.length >= 2) {
    try {
      verdict = checkFol(ok.slice(0, -1).map((l) => l.formula), (ok[ok.length - 1] as (typeof ok)[number]).formula);
    } catch {
      tooBig = true;
    }
  }
  let asLetters: string | undefined;
  try {
    asLetters = allOk ? folToLetters(ok) : undefined;
  } catch {
    asLetters = undefined;
  }
  return (
    <section aria-labelledby="sy-from-fol" className="mt-10">
      <h2 id="sy-from-fol" className={h2}>
        From predicate logic
      </h2>
      <p className="mt-1 max-w-prose text-muted-foreground">
        Type formulas, one per line, to see which categorical propositions they say, and whether the last follows from the others.
      </p>
      <div className="mt-3 flex items-center">
        <label htmlFor="sy-fol-input" className={label_}>
          Formulas
        </label>
        <Info label="Formula tips">
          <span className="block">
            One-place predicates (capital letters) and variables s to z: <code>∀x(Sx → Px)</code>. ASCII works too:{" "}
            <code>all x (Sx -&gt; Px)</code>, <code>some x (Sx &amp; ~Px)</code>, <code>v</code> or <code>|</code> for or,{" "}
            <code>&lt;-&gt;</code> for if and only if. So does the LaTeX this page prints.
          </span>
          <span className="mt-2 block">Up to four predicate letters. Relations, names and identity aren’t part of syllogistic.</span>
        </Info>
      </div>
      <textarea
        id="sy-fol-input"
        className="mt-1 min-h-28 w-full max-w-2xl rounded-md border border-input bg-card p-3 font-serif text-lg leading-relaxed"
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
      <ul className="mt-2 max-w-2xl space-y-1 text-[15px]" data-testid="sy-fol-lines">
        {lines.map((l) => {
          if (!l.result.ok) {
            return (
              <li key={l.line} className="font-sans text-destructive">
                Line {l.line}, column {l.result.error.column}: {l.result.error.message}
              </li>
            );
          }
          let matches: ReturnType<typeof recognise> = [];
          let err: string | undefined;
          try {
            matches = recognise(l.result.formula, profile);
          } catch (e) {
            err = e instanceof Error ? e.message : String(e);
          }
          return (
            <li key={l.line}>
              <span className="font-sans text-muted-foreground">Line {l.line}: </span>
              {err ? (
                <span className="text-destructive">{err}</span>
              ) : matches.length === 0 ? (
                <span>not a categorical proposition {PROFILE_PHRASE[profile]}.</span>
              ) : (
                <span>
                  {matches.map((m) => formWords(m, profile)).join(", or equally, ")}
                  {matches.length === 1 && (
                    <span className="ml-2 font-sans text-sm text-muted-foreground">
                      ({printFormula(matches[0]!.form, matches[0]!.subject, matches[0]!.predicate, profile) === l.text ? "standard form" : "equivalent"})
                    </span>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {verdict && (
        <p className="mt-3 text-lg" data-testid="sy-fol-verdict">
          <strong className={cn("font-semibold", verdict.valid ? "text-success" : "text-destructive")}>
            {verdict.valid ? "Valid" : "Invalid"}
          </strong>{" "}
          in first-order logic.
        </p>
      )}
      {tooBig && <p className="mt-3 text-destructive">Too many predicate letters to check; use at most four.</p>}
      {asLetters && (
        <Button variant="outline" className="mt-3" onClick={() => onOpen(asLetters)}>
          Check as a syllogism
        </Button>
      )}
    </section>
  );
}

function MoodTable({
  moods,
  profile,
  figure,
  setFigure,
  threeFigures,
  roles,
  onOpen,
}: {
  moods: typeof MOODS;
  profile: Profile;
  figure: "all" | Figure;
  setFigure: (f: "all" | Figure) => void;
  threeFigures: boolean;
  roles?: { S: string; M: string; P: string };
  onOpen: (mood: string, figure: Figure) => void;
}) {
  const shown = moods.filter((m) => figure === "all" || m.figure === figure);
  const rows = shown.map((m) => {
    const arg = fromMood(m.mood, m.figure, roles);
    const verdicts = Object.fromEntries(PROFILES.map((p) => [p, check(arg, p).valid])) as Record<Profile, boolean>;
    const needs = existenceNeeded(arg)[0]?.map((t) => label(arg, t));
    return { m, verdicts, needs };
  });
  const validHere = rows.filter((r) => r.verdicts[profile]).length;
  return (
    <section aria-labelledby="sy-moods" className="mt-10 mb-8">
      <h2 id="sy-moods" className={h2}>
        All the moods
      </h2>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className={label_}>Figure</span>
          <select
            className={select}
            value={String(figure)}
            onChange={(e) => setFigure(e.target.value === "all" ? "all" : (Number(e.target.value) as Figure))}
          >
            <option value="all">All figures</option>
            {([1, 2, 3, 4] as Figure[])
              .filter((f) => !(threeFigures && f === 4))
              .map((f) => (
                <option key={f} value={f}>
                  {FIGURE_NAMES[f]}
                </option>
              ))}
          </select>
        </label>
        <p className="min-h-11 py-2 font-sans text-[15px] text-muted-foreground" data-testid="sy-mood-count">
          {validHere} of {rows.length} valid {PROFILE_PHRASE[profile]}.
        </p>
      </div>
      <div className="mt-3 max-w-4xl overflow-x-auto">
        <table className="w-full border-collapse text-left font-sans text-[15px]" data-testid="sy-mood-table">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Name
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                Mood
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                Figure
              </th>
              {PROFILES.map((p) => (
                <th key={p} scope="col" className={cn("py-2 pr-3 font-semibold", p === profile && "text-foreground")}>
                  {PROFILE_NAMES[p]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, verdicts, needs }) => (
              <tr key={m.name} className="border-b border-border">
                <th scope="row" className="py-1.5 pr-3 font-normal">
                  <button type="button" className="prose-link font-serif text-base" onClick={() => onOpen(m.mood, m.figure)}>
                    {m.name}
                  </button>
                  {m.subaltern && <span className="ml-1 text-sm text-muted-foreground">(subaltern)</span>}
                </th>
                <td className="py-1.5 pr-3">{m.mood}</td>
                <td className="py-1.5 pr-3">{m.figure}</td>
                {PROFILES.map((p) => (
                  <td key={p} className={cn("py-1.5 pr-3", verdicts[p] ? "text-success" : "text-destructive")}>
                    {verdicts[p] ? "✓" : "✗"}
                    {p === "modern" && !verdicts[p] && needs && (
                      <span className="ml-1 text-sm text-muted-foreground">needs some {needs.join(", ")}</span>
                    )}
                    <span className="sr-only">{verdicts[p] ? " valid" : " invalid"}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
