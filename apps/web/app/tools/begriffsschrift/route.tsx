import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PRESET,
  type Rendered,
  preset,
  presets,
  printModern,
  render,
  structure,
  toBegriff,
  toSvg,
} from "@philosophy-tools/engine-begriffsschrift";
import { Button, Input } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Diagram, NotationHelp, ReadingText, Rewrites } from "./parts";
import { decodeShare, encodeShare } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const GROUPS = [...new Set(presets.map((p) => p.group))];
const SYMBOLS: { text: string; name: string }[] = [
  { text: "¬", name: "not" },
  { text: "∧", name: "and" },
  { text: "∨", name: "or" },
  { text: "→", name: "if–then" },
  { text: "↔", name: "if and only if" },
  { text: "∀", name: "for all" },
  { text: "∃", name: "there is" },
  { text: "≡", name: "identity of content" },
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

export default function Begriffsschrift() {
  const [presetId, setPresetId] = useState<string>(initial.id);
  const [formula, setFormula] = useState(initial.formula);
  const [asserted, setAsserted] = useState(true);
  const [highlight, setHighlight] = useState<string | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const input = useRef<HTMLInputElement>(null);

  const result = useMemo(() => render(formula, asserted), [formula, asserted]);

  // Keep the last valid diagram on screen while the formula has an error.
  const [shown, setShown] = useState<Extract<Rendered, { ok: true }>>(
    () => render(initial.formula) as Extract<Rendered, { ok: true }>,
  );
  if (result.ok && result !== shown) setShown(result);

  const items = useMemo(() => structure(shown.judgement), [shown]);
  const latex = useMemo(() => toBegriff(shown.judgement, printModern(shown.modern)), [shown]);
  const current = preset(presetId);

  // Open a shared formula from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      setPresetId("");
      setFormula(shared.formula);
      setAsserted(shared.asserted);
      setMessage("Opened the formula from this link.");
    });
    return () => {
      live = false;
    };
  }, []);

  function choosePreset(id: string) {
    const p = preset(id);
    if (!p) return;
    setPresetId(id);
    setFormula(p.formula);
    setMessage(undefined);
  }

  function edit(text: string) {
    setFormula(text);
    setPresetId("");
  }

  function insert(symbol: string) {
    const el = input.current;
    const start = el?.selectionStart ?? formula.length;
    const end = el?.selectionEnd ?? formula.length;
    edit(formula.slice(0, start) + symbol + formula.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + symbol.length, start + symbol.length);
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
    const fragment = await encodeShare({ formula, asserted });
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

  const error = result.ok ? undefined : result.error;

  return (
    <div>
      <ToolHeader tool={manifest} />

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
          <label className="flex min-h-11 items-center gap-2 font-sans text-[15px]">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={asserted}
              onChange={(e) => setAsserted(e.target.checked)}
            />
            Judgement stroke (assert it)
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
            onChange={(e) => edit(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby="bs-error"
          />
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Insert a symbol">
            {SYMBOLS.map((s) => (
              <button
                key={s.text}
                type="button"
                className="min-h-11 min-w-11 rounded-md border border-input bg-card font-serif text-lg hover:bg-muted"
                aria-label={`Insert ${s.name}`}
                title={s.name}
                onClick={() => insert(s.text)}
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
          Point at a stroke, or tab into the diagram and use the arrow keys, to see what each part says.
        </p>
        <div className="mt-3">
          <Diagram
            diagram={shown.diagram}
            items={items}
            description={shown.description}
            highlight={highlight}
            onHighlight={setHighlight}
          />
        </div>
        <p className="mt-2 max-w-prose text-[15px] text-muted-foreground" data-testid="bs-description">
          {shown.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={downloadSvg}>
            Download SVG
          </Button>
          <Button variant="outline" onClick={downloadPng}>
            Download PNG
          </Button>
          <Button variant="outline" onClick={() => copy(latex, "LaTeX copied. It needs the begriff and amssymb packages.")}>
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
        <p className="mt-1 max-w-prose text-[15px] text-muted-foreground">
          For Josh Parsons’s <code>begriff</code> package. Gothic letters need <code>\mathfrak</code> from{" "}
          <code>amssymb</code>.
        </p>
        <pre
          className="mt-2 overflow-x-auto rounded-md border border-border bg-card p-3 font-mono text-sm"
          data-testid="bs-latex"
        >
          {latex}
        </pre>
      </section>

      <NotationHelp />
    </div>
  );
}
