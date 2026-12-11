import { type ClipboardEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PRESET,
  EDITS,
  type Edit,
  type Frege,
  type Profile,
  type Rendered,
  editsFor,
  edit as applyEdit,
  find,
  freeLetters,
  fromLatex,
  gothic,
  looksLikeLatex,
  lower,
  parseModern,
  preset,
  presets,
  printModern,
  printReading,
  raiseTidy,
  render,
  replacePart,
  structure,
  toBegriff,
  toGrundgesetze,
  toSvg,
} from "@philosophy-tools/engine-begriffsschrift";
import { Button, Input } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Diagram, NotationDifferences, NotationHelp, ReadingText, Rewrites } from "./parts";
import { Reader } from "./reader";
import { decodeShare, encodeShare } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

type Shown = Extract<Rendered, { ok: true }>;
type Package = "begriff" | "grundgesetze";
type View = "renderer" | "reader";

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const GROUPS = [...new Set(presets.map((p) => p.group))];
const PROFILES: Record<Profile, string> = { "1879": "Begriffsschrift (1879)", "1893": "Grundgesetze (1893)" };
const DEFAULT_PACKAGE: Record<Profile, Package> = { "1879": "begriff", "1893": "grundgesetze" };
const EDIT_ORDER: Edit[] = ["negate", "unnegate", "generalise", "condition", "swap", "delete"];

interface Symbol {
  text: string;
  name: string;
  /** Where the caret lands, counted back from the end of the inserted text. */
  back?: number;
  only?: Profile;
}
const SYMBOLS: Symbol[] = [
  { text: "¬", name: "not" },
  { text: "∧", name: "and" },
  { text: "∨", name: "or" },
  { text: "→", name: "if–then" },
  { text: "↔", name: "if and only if" },
  { text: "∀", name: "for all" },
  { text: "∃", name: "there is" },
  { text: "≡", name: "identity of content", only: "1879" },
  { text: "=", name: "identity", only: "1893" },
  { text: "{x : }", name: "value-range", back: 1, only: "1893" },
];

const initial = preset(DEFAULT_PRESET) ?? (presets[0] as (typeof presets)[number]);

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A tree back into modern text: the tidied reading, which lowers to the same tree. */
function textOf(content: Frege): string {
  return printReading(raiseTidy(content));
}

function keyName(kind: Edit): string {
  return kind === "delete" ? "Delete" : EDITS[kind].key.toUpperCase();
}

export default function Begriffsschrift() {
  const [presetId, setPresetId] = useState<string>(initial.id);
  const [formula, setFormula] = useState(initial.formula);
  const [asserted, setAsserted] = useState(true);
  const [profile, setProfile] = useState<Profile>(initial.profile ?? "1879");
  const [compare, setCompare] = useState(false);
  const [pkg, setPkg] = useState<Package | undefined>();
  const [highlight, setHighlight] = useState<string | undefined>();
  const [selected, setSelected] = useState<string>("0");
  const [focusToken, setFocusToken] = useState(0);
  const [letter, setLetter] = useState<string | undefined>();
  const [part, setPart] = useState<string | undefined>();
  const [partError, setPartError] = useState<string | undefined>();
  const [undo, setUndo] = useState<string[]>([]);
  const [redo, setRedo] = useState<string[]>([]);
  const [latexIn, setLatexIn] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [view, setView] = useState<View>("renderer");
  const [reading, setReading] = useState(1);
  const input = useRef<HTMLInputElement>(null);
  const partInput = useRef<HTMLInputElement>(null);
  const typedFrom = useRef<string | undefined>(undefined);

  const result = useMemo(() => render(formula, asserted, profile), [formula, asserted, profile]);

  // Keep the last valid diagram on screen while the formula has an error.
  const [shown, setShown] = useState<Shown>(() => render(initial.formula, true, initial.profile ?? "1879") as Shown);
  if (result.ok && result !== shown) setShown(result);

  const other: Profile = profile === "1879" ? "1893" : "1879";
  const otherResult = useMemo(
    () => (compare ? render(formula, asserted, other) : undefined),
    [compare, formula, asserted, other],
  );

  const items = useMemo(() => structure(shown.judgement), [shown]);
  const root = shown.judgement.content;
  const sel = items.some((i) => i.id === selected) ? selected : (items[0]?.id ?? "0");
  const selectedNode = find(root, sel)?.node ?? root;
  const available = useMemo(() => new Set(editsFor(root, sel)), [root, sel]);
  const letters = useMemo(() => freeLetters(selectedNode), [selectedNode]);
  const chosenLetter = letter && letters.includes(letter) ? letter : letters[0];

  const latexPackage = pkg ?? DEFAULT_PACKAGE[profile];
  const latex = useMemo(() => {
    const modern = printModern(shown.modern);
    return latexPackage === "begriff" ? toBegriff(shown.judgement, modern) : toGrundgesetze(shown.judgement, modern);
  }, [shown, latexPackage]);
  const current = preset(presetId);

  // Open a shared formula, or a proposition of Part II, from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live) return;
      const p = /(?:^#|&)p=(\d+)/.exec(window.location.hash);
      if (p) {
        setView("reader");
        setReading(Math.min(68, Math.max(1, Number(p[1]))));
      }
      if (!shared) return;
      setPresetId("");
      setFormula(shared.formula);
      setAsserted(shared.asserted);
      setProfile(shared.profile);
      setMessage("Opened the formula from this link.");
    });
    return () => {
      live = false;
    };
  }, []);

  /** Every change to the formula goes through here, so it can be undone. */
  function change(text: string, record = true) {
    if (text === formula) return;
    if (record) {
      setUndo((u) => [...u.slice(-99), formula]);
      setRedo([]);
    }
    setFormula(text);
    setPresetId("");
  }

  function choosePreset(id: string) {
    const p = preset(id);
    if (!p) return;
    change(p.formula);
    setPresetId(id);
    setProfile(p.profile ?? "1879");
    setSelected("0");
    setMessage(undefined);
  }

  function chooseProfile(p: Profile) {
    setProfile(p);
    setPkg(undefined);
    setMessage(undefined);
  }

  function step(back: boolean) {
    const from = back ? undo : redo;
    const last = from[from.length - 1];
    if (last === undefined) return;
    if (back) {
      setUndo(from.slice(0, -1));
      setRedo((r) => [...r, formula]);
    } else {
      setRedo(from.slice(0, -1));
      setUndo((u) => [...u, formula]);
    }
    setFormula(last);
    setPresetId("");
    setMessage(back ? "Undone." : "Redone.");
  }

  function runEdit(kind: Edit) {
    const done = applyEdit(root, sel, kind, kind === "generalise" ? chosenLetter : undefined);
    if (!done) return;
    change(textOf(done.content));
    setSelected(done.select);
    setFocusToken((t) => t + 1);
    setPart(undefined);
    setMessage(`${EDITS[kind].label}: done. Press Ctrl+Z or use Undo to take it back.`);
  }

  function openPart() {
    setPart(textOf(selectedNode));
    setPartError(undefined);
    requestAnimationFrame(() => partInput.current?.select());
  }

  function applyPart() {
    if (part === undefined) return;
    const parsed = parseModern(part);
    if (!parsed.ok) {
      setPartError(`Column ${parsed.error.column}: ${parsed.error.message}`);
      return;
    }
    let content: Frege;
    try {
      content = lower(parsed.formula, true, profile).judgement.content;
    } catch (e) {
      setPartError(e instanceof Error ? e.message : String(e));
      return;
    }
    const done = replacePart(root, sel, content);
    if (!done) return;
    change(textOf(done.content));
    setSelected(done.select);
    setPart(undefined);
    setFocusToken((t) => t + 1);
    setMessage("Part replaced.");
  }

  function onDiagramKey(e: KeyboardEvent<SVGSVGElement>): boolean {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      step(!e.shiftKey);
      return true;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      step(false);
      return true;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === "Enter" || e.key === "e") {
      openPart();
      return true;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      if (available.has("delete")) runEdit("delete");
      return true;
    }
    const kind = EDIT_ORDER.find((k) => EDITS[k].key === e.key.toLowerCase());
    if (kind && available.has(kind)) {
      runEdit(kind);
      return true;
    }
    return false;
  }

  function importLatex(text: string): boolean {
    const r = fromLatex(text);
    if (!r.ok) {
      setMessage(`Couldn’t read that LaTeX: ${r.message}`);
      return false;
    }
    change(r.formula);
    setAsserted(r.asserted);
    if (/\\GG[a-z]/.test(text)) setProfile("1893");
    setSelected("0");
    setMessage("Read the formula from LaTeX.");
    return true;
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text/plain");
    if (!looksLikeLatex(text)) return;
    e.preventDefault();
    importLatex(text);
  }

  function insert(s: Symbol) {
    const el = input.current;
    const start = el?.selectionStart ?? formula.length;
    const end = el?.selectionEnd ?? formula.length;
    change(formula.slice(0, start) + s.text + formula.slice(end));
    const caret = start + s.text.length - (s.back ?? 0);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      setMessage("Couldn’t reach the clipboard. Select the text and copy it instead.");
    }
  }

  async function copyLink() {
    const fragment = await encodeShare({ formula, asserted, profile });
    const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
    window.history.replaceState(null, "", `#${fragment}`);
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. Anyone who opens it gets this formula.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  const fileName = (current?.title ?? "begriffsschrift").toLowerCase().replace(/[^a-z0-9]+/g, "-");

  function svgFile(scale = 1) {
    return toSvg(shown.diagram, {
      title: current?.title ?? formula,
      description: shown.description,
      background: "#ffffff",
      scale,
    });
  }

  function downloadSvg() {
    download(`${fileName}.svg`, new Blob([svgFile()], { type: "image/svg+xml" }));
  }

  function downloadPng() {
    const scale = 4;
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svgFile(scale)], { type: "image/svg+xml" }));
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d")?.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => blob && download(`${fileName}.png`, blob), "image/png");
    };
    img.src = url;
  }

  function goTo(n: number) {
    setReading(n);
    window.history.replaceState(null, "", `#p=${n}`);
  }

  function chooseView(v: View) {
    setView(v);
    window.history.replaceState(null, "", v === "reader" ? `#p=${reading}` : window.location.pathname);
  }

  function editFromReader(text: string) {
    change(text);
    setProfile("1879");
    setSelected("0");
    chooseView("renderer");
    setMessage("Opened the proposition in the editor.");
  }

  const error = result.ok ? undefined : result.error;
  const selectedLabel = items.find((i) => i.id === sel)?.label ?? "";

  const editor = (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Edit the selected part" aria-controls="bs-diagram-tree">
        {EDIT_ORDER.map((kind) => (
          <Button
            key={kind}
            variant="outline"
            className="px-3"
            disabled={!available.has(kind)}
            title={`${EDITS[kind].help} (${keyName(kind)})`}
            aria-keyshortcuts={kind === "delete" ? "Delete Backspace" : EDITS[kind].key}
            onClick={() => runEdit(kind)}
          >
            {EDITS[kind].label}
          </Button>
        ))}
        {available.has("generalise") && letters.length > 1 && (
          <label className="flex items-center gap-1 font-sans text-sm">
            <span className="text-muted-foreground">over</span>
            <select
              className="min-h-9 rounded-md border border-input bg-card px-2 font-serif"
              value={chosenLetter}
              onChange={(e) => setLetter(e.target.value)}
              aria-label="Letter to generalise over"
            >
              {letters.map((l) => (
                <option key={l} value={l}>
                  {l} (becomes {gothic(l)})
                </option>
              ))}
            </select>
          </label>
        )}
        <Button variant="outline" className="px-3" onClick={openPart} aria-keyshortcuts="Enter E" title="Type a new formula for the selected part (Enter)">
          Edit part
        </Button>
        <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />
        <Button variant="outline" className="px-3" disabled={undo.length === 0} onClick={() => step(true)} aria-keyshortcuts="Control+Z Meta+Z">
          Undo
        </Button>
        <Button
          variant="outline"
          className="px-3"
          disabled={redo.length === 0}
          onClick={() => step(false)}
          aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
        >
          Redo
        </Button>
      </div>
      <p className="font-sans text-sm text-muted-foreground" data-testid="bs-selected">
        Selected: {selectedLabel}
      </p>
      {part !== undefined && (
        <form
          className="flex flex-wrap items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyPart();
          }}
        >
          <label className="flex grow flex-col gap-1">
            <span className={label}>Replace the selected part with</span>
            <Input
              ref={partInput}
              className="font-serif text-lg"
              value={part}
              onChange={(e) => {
                setPart(e.target.value);
                setPartError(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setPart(undefined);
                  setFocusToken((t) => t + 1);
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={partError ? true : undefined}
              aria-describedby="bs-part-error"
              data-testid="bs-part"
            />
            <span id="bs-part-error" className="min-h-5 font-sans text-sm text-destructive">
              {partError}
            </span>
          </label>
          <div className="flex gap-2 pt-6">
            <Button type="submit">Replace</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPart(undefined);
                setFocusToken((t) => t + 1);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <div>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 border-b border-border">
        {(
          [
            ["renderer", "Write and draw"],
            ["reader", "Read Part II"],
          ] as const
        ).map(([v, name]) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`bs-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`bs-panel-${v}`}
            tabIndex={view === v ? 0 : -1}
            className={
              view === v
                ? "-mb-px min-h-11 rounded-t-md border border-b-0 border-border bg-background px-4 font-sans text-[15px] font-semibold"
                : "min-h-11 px-4 font-sans text-[15px] text-muted-foreground hover:text-foreground"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const next: View = v === "renderer" ? "reader" : "renderer";
                chooseView(next);
                document.getElementById(`bs-tab-${next}`)?.focus();
              }
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {view === "reader" ? (
        <div role="tabpanel" id="bs-panel-reader" aria-labelledby="bs-tab-reader">
          <Reader n={reading} onGo={goTo} onEdit={editFromReader} />
        </div>
      ) : (
        <div role="tabpanel" id="bs-panel-renderer" aria-labelledby="bs-tab-renderer">

          <section aria-labelledby="bs-formula" className="space-y-4">
            <h2 id="bs-formula" className="sr-only">
              Formula
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className={label}>Example</span>
                <select className={select} value={presetId} onChange={(e) => choosePreset(e.target.value)}>
                  {presetId === "" && <option value="">Your formula</option>}
                  {GROUPS.map((g) => (
                    <optgroup key={g} label={g}>
                      {presets
                        .filter((p) => p.group === g)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Notation</span>
                <select
                  className={select}
                  value={profile}
                  onChange={(e) => chooseProfile(e.target.value as Profile)}
                  data-testid="bs-profile"
                >
                  {(Object.keys(PROFILES) as Profile[]).map((p) => (
                    <option key={p} value={p}>
                      {PROFILES[p]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-2 font-sans text-[15px]">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={asserted}
                  onChange={(e) => setAsserted(e.target.checked)}
                />
                Judgement stroke (assert it)
              </label>
              <label className="flex min-h-11 items-center gap-2 font-sans text-[15px]">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={compare}
                  onChange={(e) => setCompare(e.target.checked)}
                />
                Show both notations
              </label>
              <Button variant="outline" onClick={copyLink}>
                Copy link
              </Button>
            </div>
            {current && <p className="max-w-prose text-muted-foreground">{current.note}</p>}
            {message && (
              <p className="font-sans text-[15px]" role="status" data-testid="bs-message">
                {message}
              </p>
            )}

            <div>
              <label htmlFor="bs-input" className={label}>
                Formula in modern notation
              </label>
              <Input
                ref={input}
                id="bs-input"
                className="mt-1 font-serif text-xl"
                value={formula}
                onChange={(e) => change(e.target.value, false)}
                onFocus={() => {
                  typedFrom.current = formula;
                }}
                onBlur={() => {
                  // Typing is undone as one step: from when the box got focus to when it lost it.
                  const from = typedFrom.current;
                  typedFrom.current = undefined;
                  if (from !== undefined && from !== formula) {
                    setUndo((u) => [...u.slice(-99), from]);
                    setRedo([]);
                  }
                }}
                onPaste={onPaste}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby="bs-error bs-input-hint"
              />
              <p id="bs-input-hint" className="mt-1 font-sans text-sm text-muted-foreground">
                You can also paste LaTeX written for the begriff or grundgesetze packages.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Insert a symbol">
                {SYMBOLS.filter((s) => !s.only || s.only === profile).map((s) => (
                  <button
                    key={s.text}
                    type="button"
                    className="min-h-11 min-w-11 rounded-md border border-input bg-card px-2 font-serif text-lg hover:bg-muted"
                    aria-label={`Insert ${s.name}`}
                    title={s.name}
                    onClick={() => insert(s)}
                  >
                    {s.text}
                  </button>
                ))}
              </div>
              <p id="bs-error" className="mt-2 min-h-6 font-sans text-sm" data-testid="bs-error">
                {error && (
                  <span className="text-destructive">
                    Column {error.column}: {error.message} The last valid diagram is still shown.
                  </span>
                )}
              </p>
            </div>
          </section>

          <section aria-labelledby="bs-frege" className="mt-6">
            <h2 id="bs-frege" className="text-2xl font-semibold">
              In Frege’s notation
            </h2>
            <p className="mt-1 font-sans text-sm text-muted-foreground">
              Click a stroke, or tab into the diagram and use the arrow keys, to select a part. Then edit it with the buttons or
              their keys: N negate, U remove negation, G generalise, C add a condition, S swap conditions, Delete, Enter to type a
              new part.
            </p>
            {editor}
            <div className={compare ? "mt-3 grid gap-4 xl:grid-cols-2" : "mt-3"}>
              <div>
                {compare && <h3 className={`${label} mb-1`}>{PROFILES[profile]}</h3>}
                <Diagram
                  diagram={shown.diagram}
                  items={items}
                  description={shown.description}
                  highlight={highlight}
                  onHighlight={setHighlight}
                  selected={sel}
                  onSelect={(id) => {
                    setSelected(id);
                    setPart(undefined);
                  }}
                  onCommand={onDiagramKey}
                  focusToken={focusToken}
                  treeId="bs-diagram-tree"
                />
              </div>
              {compare && (
                <div data-testid="bs-compare">
                  <h3 className={`${label} mb-1`}>{PROFILES[other]}</h3>
                  {otherResult?.ok ? (
                    <Diagram
                      diagram={otherResult.diagram}
                      items={structure(otherResult.judgement)}
                      description={otherResult.description}
                      highlight={highlight}
                      onHighlight={setHighlight}
                      interactive={false}
                      testId="bs-diagram-other"
                    />
                  ) : (
                    <p className="rounded-md border border-border bg-card p-3 text-[15px] text-muted-foreground">
                      {otherResult?.error.message ?? "This formula can’t be written in that notation."}
                    </p>
                  )}
                </div>
              )}
            </div>
            <p className="mt-2 max-w-prose text-[15px] text-muted-foreground" data-testid="bs-description">
              {shown.description}
            </p>
            {compare && <NotationDifferences here={shown} there={otherResult?.ok ? otherResult : undefined} />}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={downloadSvg}>
                Download SVG
              </Button>
              <Button variant="outline" onClick={downloadPng}>
                Download PNG
              </Button>
              <Button
                variant="outline"
                onClick={() => copy(latex, `LaTeX copied. It needs the ${latexPackage} and amssymb packages.`)}
              >
                Copy LaTeX
              </Button>
            </div>
          </section>

          <section aria-labelledby="bs-readings" className="mt-10">
            <h2 id="bs-readings" className="text-2xl font-semibold">
              Read back
            </h2>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className={label}>Literally, with Frege’s primitives</h3>
                <ReadingText reading={shown.literal} highlight={highlight} onHighlight={setHighlight} testId="bs-literal" />
              </div>
              <div>
                <h3 className={label}>In modern notation</h3>
                <ReadingText reading={shown.tidy} highlight={highlight} onHighlight={setHighlight} testId="bs-tidy" />
              </div>
            </div>
            <h3 className={`${label} mt-6`}>How it was translated</h3>
            <div className="mt-2">
              <Rewrites rewrites={shown.rewrites} />
            </div>
          </section>

          <section aria-labelledby="bs-latex" className="mt-10">
            <h2 id="bs-latex" className="text-2xl font-semibold">
              LaTeX
            </h2>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className={label}>Package</span>
                <select
                  className={select}
                  value={latexPackage}
                  onChange={(e) => setPkg(e.target.value as Package)}
                  data-testid="bs-package"
                >
                  <option value="begriff">begriff (Josh Parsons)</option>
                  <option value="grundgesetze">grundgesetze (Marcus Rossberg)</option>
                </select>
              </label>
            </div>
            <p className="mt-2 max-w-prose text-[15px] text-muted-foreground">
              Gothic letters need <code>\mathfrak</code> from <code>amssymb</code>. Neither package has a value-range sign, so
              value-ranges are written with an acute accent standing in for Frege’s smooth breathing.
            </p>
            <pre
              className="mt-2 overflow-x-auto rounded-md border border-border bg-card p-3 font-mono text-sm"
              data-testid="bs-latex"
            >
              {latex}
            </pre>
            <form
              className="mt-4 max-w-prose space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (importLatex(latexIn)) setLatexIn("");
              }}
            >
              <label className="flex flex-col gap-1">
                <span className={label}>Read a formula from LaTeX</span>
                <textarea
                  className="min-h-24 rounded-md border border-input bg-card p-2 font-mono text-sm"
                  value={latexIn}
                  onChange={(e) => setLatexIn(e.target.value)}
                  placeholder={"\\BGassert\\BGconditional{b}{a}"}
                  spellCheck={false}
                  data-testid="bs-latex-in"
                />
              </label>
              <Button type="submit" variant="outline" disabled={latexIn.trim() === ""}>
                Read LaTeX
              </Button>
            </form>
          </section>

          <NotationHelp profile={profile} />
        </div>
      )}
    </div>
  );
}
