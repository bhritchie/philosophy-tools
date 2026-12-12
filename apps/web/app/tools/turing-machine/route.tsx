import { type ClipboardEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  BLANK,
  DEFAULT_PRESET,
  type Machine,
  type NotationId,
  type Problem,
  checkMachine,
  detectNotation,
  notation,
  notations,
  preset,
  presets,
  stateLabel,
} from "@philosophy-tools/engine-turing-machine";
import { Button } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { ConfigurationLog, NotationHelp, Tape, Transition, Translations, TuringTable } from "./parts";
import { RunStore, type Speed, type StepMode } from "./run-store";
import { decodeShare, encodeShare } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const SPEEDS: { value: Speed; label: string }[] = [
  { value: 1, label: "1 step a second" },
  { value: 5, label: "5 steps a second" },
  { value: 25, label: "25 steps a second" },
  { value: 200, label: "200 steps a second" },
  { value: "max", label: "As fast as possible" },
];
const GROUPS = [...new Set(presets.map((p) => p.group))];

const initial = preset(DEFAULT_PRESET) ?? (presets[0] as (typeof presets)[number]);
const initialMachine = notation(initial.notation).parse(initial.source).machine as Machine;

export default function TuringMachine() {
  const [presetId, setPresetId] = useState<string>(initial.id);
  const [notationId, setNotationId] = useState<NotationId>(initial.notation);
  const [source, setSource] = useState(initial.source);
  const [message, setMessage] = useState<string | undefined>();
  const [store] = useState(() => new RunStore(initialMachine));
  const version = useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);

  const parsed = useMemo(() => notation(notationId).parse(source), [notationId, source]);
  const problems: Problem[] = useMemo(
    () => (parsed.machine ? checkMachine(parsed.machine) : parsed.problems),
    [parsed],
  );
  const blocking = problems.some((p) => p.severity === "error");
  const valid = parsed.machine && !blocking ? parsed.machine : undefined;

  // Keep the last valid machine while the source has errors.
  const [machine, setMachine] = useState<Machine>(initialMachine);
  if (valid && valid !== machine) setMachine(valid);

  useEffect(() => {
    store.load(machine);
  }, [machine, store]);

  useEffect(() => () => store.dispose(), [store]);

  // Respect reduced motion: no animated operations.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => store.setAnimate(!query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [store]);

  // Open a shared machine from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      setPresetId("");
      setNotationId(shared.notation);
      setSource(shared.source);
      setMessage("Opened the machine from this link.");
    });
    return () => {
      live = false;
    };
  }, []);

  // Space steps, Shift+Space steps back, Enter runs or pauses, outside form fields.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, button, a, summary")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (e.shiftKey) store.back();
        else store.step();
      } else if (e.key === "Enter") {
        e.preventDefault();
        store.toggle();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  function choosePreset(id: string) {
    const p = preset(id);
    if (!p) return;
    setPresetId(id);
    setNotationId(p.notation);
    setSource(p.source);
    setMessage(undefined);
  }

  function chooseNotation(id: NotationId) {
    const out = notation(id).print(machine);
    if (!out.ok) {
      setMessage(`Can’t switch to ${notation(id).label}: ${out.reason}`);
      return;
    }
    setNotationId(id);
    setSource(out.text);
    setMessage(undefined);
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const replacingAll = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if (!replacingAll && el.value.trim()) return;
    const text = e.clipboardData.getData("text");
    const detected = detectNotation(text);
    e.preventDefault();
    setPresetId("");
    setNotationId(detected);
    setSource(text);
    setMessage(`Detected ${notation(detected).label}. Change the notation above if that’s wrong.`);
  }

  async function copyLink() {
    const fragment = await encodeShare({ notation: notationId, source });
    const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
    window.history.replaceState(null, "", `#${fragment}`);
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. Anyone who opens it gets this machine.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  const run = store.run;
  const current = preset(presetId);
  const scanned = run.read();

  return (
    <div>
      <ToolHeader tool={manifest} />

      <section aria-labelledby="tm-machine" className="space-y-4">
        <h2 id="tm-machine" className="sr-only">
          Machine
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className={label}>Example</span>
            <select className={select} value={presetId} onChange={(e) => choosePreset(e.target.value)}>
              {presetId === "" && <option value="">Your machine</option>}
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
              value={notationId}
              onChange={(e) => chooseNotation(e.target.value as NotationId)}
            >
              {notations.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </label>
          <Button variant="outline" onClick={copyLink}>
            Copy link
          </Button>
        </div>
        {current && <p className="max-w-prose text-muted-foreground">{current.note}</p>}
        {message && (
          <p className="font-sans text-[15px]" role="status" data-testid="tm-message">
            {message}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <label htmlFor="tm-source" className={label}>
              Machine ({notation(notationId).label})
            </label>
            <textarea
              id="tm-source"
              className="mt-1 block min-h-64 w-full rounded-md border border-input bg-card p-3 font-mono text-sm leading-relaxed"
              spellCheck={false}
              wrap="off"
              autoCapitalize="off"
              autoCorrect="off"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPresetId("");
              }}
              onPaste={onPaste}
              aria-describedby="tm-problems"
            />
            <ul id="tm-problems" className="mt-2 space-y-1 font-sans text-sm" data-testid="tm-problems">
              {problems.map((p, i) => (
                <li key={i} className={p.severity === "error" ? "text-destructive" : "text-muted-foreground"}>
                  {p.line ? `Line ${p.line}: ` : ""}
                  {p.message}
                </li>
              ))}
              {blocking && <li className="text-muted-foreground">The last valid machine is still loaded.</li>}
            </ul>
          </div>
          <div>
            <p className={label}>In Turing’s notation</p>
            <div className="mt-1">
              <TuringTable machine={machine} next={run.nextRule()} last={run.last?.rule} />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="tm-run" className="mt-10">
        <h2 id="tm-run" className="text-2xl font-semibold">
          Run
        </h2>
        <div className="mt-4">
          <Tape run={run} version={version} smooth={!store.playing || (store.speed !== "max" && store.speed <= 5)} />
        </div>
        <div className="mt-4">
          <Transition run={run} />
        </div>
        <p className="mt-3 font-sans text-[15px] text-muted-foreground" role="status" data-testid="tm-status">
          m-configuration{" "}
          <strong className="font-serif text-lg text-foreground">{stateLabel(run.machine, run.state)}</strong>, scanning{" "}
          <strong className="text-foreground">{scanned === BLANK ? "None" : scanned}</strong>, step{" "}
          <span data-testid="tm-steps">{run.steps}</span>
          {run.status.kind === "halted" ? " (halted)" : ""}
          {run.status.kind === "error" ? " (stopped)" : ""}
        </p>
        {machine.figureSquares && (
          <p className="mt-1 font-sans text-[15px]">
            <span className="text-muted-foreground">Sequence computed so far: </span>
            <span className="font-mono" data-testid="tm-sequence">
              {run.sequence() || "none yet"}
            </span>
          </p>
        )}
        {store.notice && (
          <p className="mt-1 font-sans text-[15px]" role="status">
            {store.notice}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <Button variant="outline" disabled={!run.canStepBack} onClick={() => store.back()}>
            Step back
          </Button>
          <Button disabled={!run.running} onClick={() => store.step()}>
            {store.mode === "operation" ? "Next operation" : "Step"}
          </Button>
          <Button variant="outline" disabled={!run.running && !store.playing} onClick={() => store.toggle()}>
            {store.playing ? "Pause" : "Run"}
          </Button>
          <Button variant="ghost" onClick={() => store.reset()}>
            Reset
          </Button>
          <fieldset className="ml-auto flex flex-col gap-1">
            <legend className={label}>Step by</legend>
            <div className="flex min-h-11 items-center gap-4 font-sans text-[15px]">
              {(["row", "operation"] as StepMode[]).map((m) => (
                <label key={m} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="tm-step-mode"
                    value={m}
                    checked={store.mode === m}
                    onChange={() => store.setMode(m)}
                    className="accent-primary"
                  />
                  {m === "row" ? "Row" : "Operation"}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-1">
            <span className={label}>Speed</span>
            <select
              className={select}
              value={String(store.speed)}
              onChange={(e) => store.setSpeed((e.target.value === "max" ? "max" : Number(e.target.value)) as Speed)}
            >
              {SPEEDS.map((s) => (
                <option key={String(s.value)} value={String(s.value)}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-2 font-sans text-xs text-muted-foreground">
          Step by row performs a whole row of the table, animating rows with several operations; step by
          operation performs one print, erase or move at a time. Keyboard: Space steps, Shift+Space steps back,
          Enter runs or pauses.
        </p>
        <ConfigurationLog log={store.log} machine={machine} />
      </section>

      <section aria-labelledby="tm-translate" className="mt-10">
        <h2 id="tm-translate" className="text-2xl font-semibold">
          Translate
        </h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Every notation describes the same machine. Turing’s standard form reduces each row to one print and one
          move; numbering its m-configurations and symbols gives the standard description and description number.
        </p>
        <div className="mt-4">
          <Translations
            machine={machine}
            onEdit={(id, text) => {
              setNotationId(id);
              setSource(text);
              setPresetId("");
              setMessage(undefined);
            }}
          />
        </div>
      </section>

      <NotationHelp />
    </div>
  );
}
