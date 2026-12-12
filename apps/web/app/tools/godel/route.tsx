import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  CODINGS,
  type Coding,
  type CodingId,
  PROOF_PRESETS,
  PROPERTY_PRESETS,
  RULES,
  checkProof,
  coding as findCoding,
  decode,
  encode,
  presetsFor,
  proofNumber,
  readNumber,
  walkthrough,
} from "@philosophy-tools/engine-godel";
import { Button, Input } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Learn, type TryIt } from "./learn";
import { BigNumber, CodeTable, ErrorText, FormulaText, PositionTable, Superscript, card, label, select } from "./parts";
import { type View, VIEWS, decodeShare, encodeShare, viewOf } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const VIEW_NAMES: Record<View, string> = {
  learn: "Learn",
  encode: "Encode",
  decode: "Decode",
  proofs: "Proofs",
  diagonal: "Diagonal lemma",
};

const ARITHMETIC_SYMBOLS: [string, string][] = [
  ["¬", "not"],
  ["∧", "and"],
  ["∨", "or"],
  ["→", "if–then"],
  ["↔", "if and only if"],
  ["∀", "for all"],
  ["∃", "there is"],
  ["×", "times"],
  ["′", "prime"],
];
const P_SYMBOLS: [string, string][] = [
  ["~", "not"],
  ["∨", "or"],
  ["Π", "for all"],
  ["₁", "type 1"],
  ["₂", "type 2"],
];

const noSubscribe = () => () => {};
const DEFAULT_PROOF = (PROOF_PRESETS[0]?.lines ?? []).join("\n");
const DEFAULT_PROPERTY = PROPERTY_PRESETS[1]?.formula ?? "P(x)";

function Tip({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-sm text-muted-foreground">{children}</p>;
}

/** Symbol buttons that insert at the cursor of an input. */
function SymbolBar({
  symbols,
  target,
  value,
  onChange,
}: {
  symbols: [string, string][];
  target: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Insert a symbol">
      {symbols.map(([s, name]) => (
        <Button
          key={s}
          type="button"
          variant="outline"
          className="min-h-9 min-w-9 px-2 font-serif text-lg"
          aria-label={`Insert ${name}`}
          title={name}
          onClick={() => {
            const el = target.current;
            const start = el?.selectionStart ?? value.length;
            const end = el?.selectionEnd ?? value.length;
            onChange(value.slice(0, start) + s + value.slice(end));
            requestAnimationFrame(() => {
              el?.focus();
              el?.setSelectionRange(start + s.length, start + s.length);
            });
          }}
        >
          {s}
        </Button>
      ))}
    </div>
  );
}

export default function Godel() {
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "learn";

  const [codingId, setCodingId] = useState<CodingId>("prime");
  const [arithmetic, setArithmetic] = useState("0 = 0");
  const [pFormula, setPFormula] = useState("x2(0)");
  const [numberText, setNumberText] = useState("243000000");
  const [decodeCoding, setDecodeCoding] = useState<CodingId>("nagel-newman");
  const [proof, setProof] = useState(DEFAULT_PROOF);
  const [property, setProperty] = useState(DEFAULT_PROPERTY);
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState<string | undefined>();
  const formulaInput = useRef<HTMLInputElement>(null);
  const propertyInput = useRef<HTMLInputElement>(null);

  const current = findCoding(codingId) as Coding;
  const inP = current.language === "system-p";
  const formula = inP ? pFormula : arithmetic;
  const setFormula = inP ? setPFormula : setArithmetic;
  // Proofs and the walkthrough need the toy language; the walkthrough also needs d and numerals.
  const proofCoding = current.language === "arithmetic" ? current : (findCoding("prime") as Coding);
  const diagonalCoding = current.diagonal ? current : (findCoding("prime") as Coding);
  const decodeWith = findCoding(decodeCoding) as Coding;

  // Open a shared state from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      setCodingId(shared.coding);
      setDecodeCoding(shared.coding);
      if (shared.formula) (shared.coding === "godel-1931" ? setPFormula : setArithmetic)(shared.formula);
      if (shared.number) setNumberText(shared.number);
      if (shared.proof) setProof(shared.proof);
      if (shared.property) setProperty(shared.property);
      setMessage("Opened the link’s settings.");
    });
    return () => {
      live = false;
    };
  }, []);

  const encoded = useMemo(() => encode(formula, current), [formula, current]);
  const read = useMemo(() => readNumber(numberText), [numberText]);
  const decoded = useMemo(() => (read.ok ? decode(read.value, decodeWith) : undefined), [read, decodeWith]);
  const checked = useMemo(() => checkProof(proof.split("\n").filter((l) => l.trim() !== ""), proofCoding), [proof, proofCoding]);
  const proofNo = useMemo(() => proofNumber(checked, proofCoding), [checked, proofCoding]);
  const walk = useMemo(() => walkthrough(property, diagonalCoding), [property, diagonalCoding]);

  function chooseView(v: View) {
    if (v === view) return;
    setMessage(undefined);
    navigate({ hash: v === "learn" ? "" : v });
  }

  function chooseCoding(id: CodingId) {
    setCodingId(id);
    setDecodeCoding(id);
    setMessage(undefined);
  }

  async function copyLink() {
    const fragment = await encodeShare(view, {
      coding: codingId,
      formula,
      number: numberText,
      proof,
      property,
    });
    navigate({ hash: fragment }, { replace: true, preventScrollReset: true });
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${fragment}`);
      setMessage("Link copied. Anyone who opens it gets this tab and these inputs.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  function openInDecode(n: bigint, c: Coding) {
    setNumberText(n.toString());
    setDecodeCoding(c.id);
    chooseView("decode");
  }

  function tryIt(t: TryIt) {
    if (t.coding) chooseCoding(t.coding);
    if (t.formula !== undefined) (t.coding === "godel-1931" ? setPFormula : setArithmetic)(t.formula);
    if (t.number !== undefined) {
      setNumberText(t.number);
      setDecodeCoding(t.coding ?? codingId);
    }
    if (t.proof !== undefined) setProof(t.proof.join("\n"));
    if (t.property !== undefined) {
      setProperty(t.property);
      setStep(t.step ?? 1);
    }
    navigate({ hash: t.view });
  }

  const codingPicker = (id: string, value: CodingId, onChange: (c: CodingId) => void, only?: (c: Coding) => boolean) => (
    <label className="flex flex-col gap-1">
      <span className={label}>Coding</span>
      <select
        id={id}
        className={select}
        value={value}
        onChange={(e) => onChange(e.target.value as CodingId)}
        data-testid={id}
      >
        {CODINGS.filter((c) => !only || only(c)).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );

  const toolbar = (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onClick={copyLink}>
        Copy link
      </Button>
      {message && (
        <p className="font-sans text-[15px]" role="status" data-testid="gd-message">
          {message}
        </p>
      )}
    </div>
  );

  return (
    <div>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {VIEWS.map((v, i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`gd-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`gd-panel-${v}`}
            tabIndex={view === v ? 0 : -1}
            className={
              view === v
                ? "-mb-px min-h-11 shrink-0 rounded-t-md border border-b-0 border-border bg-background px-3 font-sans text-[15px] font-semibold sm:px-4"
                : "min-h-11 shrink-0 px-3 font-sans text-[15px] text-muted-foreground hover:text-foreground sm:px-4"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (by === 0) return;
              const next = VIEWS[(i + by + VIEWS.length) % VIEWS.length] ?? v;
              chooseView(next);
              document.getElementById(`gd-tab-${next}`)?.focus();
            }}
          >
            {VIEW_NAMES[v]}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="gd-panel-learn" aria-labelledby="gd-tab-learn">
          <Learn onTry={tryIt} />
        </div>
      )}

      {view === "encode" && (
        <div role="tabpanel" id="gd-panel-encode" aria-labelledby="gd-tab-encode" className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            {codingPicker("gd-coding", codingId, chooseCoding)}
            <label className="flex flex-col gap-1">
              <span className={label}>Example</span>
              <select
                className={select}
                value={presetsFor(codingId).find((p) => p.formula === formula)?.id ?? ""}
                onChange={(e) => {
                  const p = presetsFor(codingId).find((x) => x.id === e.target.value);
                  if (p) setFormula(p.formula);
                }}
              >
                <option value="">Your formula</option>
                {presetsFor(codingId).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <CodeTable coding={current} />
          <div className="space-y-2">
            <label htmlFor="gd-formula" className={label}>
              {inP ? "Formula of Gödel’s system P" : "Formula"}
            </label>
            <Input
              ref={formulaInput}
              id="gd-formula"
              className="font-serif text-xl"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              aria-invalid={encoded.ok ? undefined : true}
              aria-describedby="gd-formula-error"
            />
            <SymbolBar
              symbols={inP ? P_SYMBOLS : ARITHMETIC_SYMBOLS}
              target={formulaInput}
              value={formula}
              onChange={setFormula}
            />
            {inP ? (
              <Tip>
                Signs: 0, f (successor), ~, ∨, Π, brackets, and variables x, y, z, u with their type (x1 or x₁). Gödel
                brackets everything: ~(A), (A)∨(B), x₁Π(A), and a(b) for b has property a.
              </Tip>
            ) : (
              <Tip>
                Type ASCII if you prefer: ~ not, &amp; and, | or, -&gt; if–then, &lt;-&gt; iff, Ax and Ex for the
                quantifiers, * times, x&apos; for x′. Terms: numerals, x y z, S (successor), +, ×, and d (the diagonal
                function).
              </Tip>
            )}
            {!encoded.ok && (
              <ErrorText id="gd-formula-error" testId="gd-error">
                {encoded.column ? `Column ${encoded.column}: ` : ""}
                {encoded.error}
              </ErrorText>
            )}
          </div>
          {encoded.ok && (
            <section aria-labelledby="gd-encoded" className="space-y-4">
              <div className={card}>
                <h2 id="gd-encoded" className="small-caps-title mb-2">
                  The string that is coded
                </h2>
                <p data-testid="gd-coded-string">
                  <FormulaText text={encoded.text} />
                </p>
                <Tip>
                  {encoded.positions.length} symbols.{" "}
                  {current.packing === "prime-powers"
                    ? "Each position gets the next prime, raised to the power of the symbol’s code."
                    : "Each symbol’s two-digit code, written one after another."}
                </Tip>
              </div>
              <PositionTable positions={encoded.positions} coding={current} caption="Each symbol and its code" />
              <div className={card}>
                <h2 className="small-caps-title mb-2">Its number</h2>
                {current.packing === "prime-powers" && encoded.positions.length <= 12 && (
                  <p className="mb-2 font-sans tabular-nums" data-testid="gd-product">
                    {encoded.positions.map((p, i) => (
                      <span key={i}>
                        {i > 0 && " × "}
                        <Superscript base={p.prime ?? ""} exponent={p.code} />
                      </span>
                    ))}
                  </p>
                )}
                <BigNumber value={encoded.number} testId="gd-number" name="the number" />
                <div className="mt-3">
                  <Button variant="outline" onClick={() => openInDecode(encoded.number, current)}>
                    Decode this number
                  </Button>
                </div>
              </div>
            </section>
          )}
          {toolbar}
        </div>
      )}

      {view === "decode" && (
        <div role="tabpanel" id="gd-panel-decode" aria-labelledby="gd-tab-decode" className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">{codingPicker("gd-decode-coding", decodeCoding, setDecodeCoding)}</div>
          <CodeTable coding={decodeWith} />
          <div className="space-y-2">
            <label htmlFor="gd-number-input" className={label}>
              Number
            </label>
            <textarea
              id="gd-number-input"
              className="min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-[15px] break-all"
              value={numberText}
              onChange={(e) => setNumberText(e.target.value)}
              spellCheck={false}
              aria-describedby="gd-decode-error"
            />
            <Tip>Digits, or a product of powers such as 2^6 × 3^5 × 5^6.</Tip>
          </div>
          {!read.ok && <ErrorText id="gd-decode-error">{read.error}</ErrorText>}
          {decoded && (
            <section className="space-y-4" aria-label="Decoded">
              {decoded.positions.length > 0 && (
                <PositionTable positions={decoded.positions} coding={decodeWith} caption="The number, position by position" />
              )}
              {!decoded.ok ? (
                <div className={card}>
                  <ErrorText id="gd-decode-error" testId="gd-decode-error">
                    {decoded.error}
                  </ErrorText>
                </div>
              ) : (
                decoded.lines.map((line, i) => (
                  <div key={i} className={card} data-testid="gd-reading">
                    <h2 className="small-caps-title mb-2">
                      {decoded.lines.length > 1 ? `Line ${i + 1}: ` : ""}
                      {line.kind === "formula" ? "A formula" : line.kind === "term" ? "A term" : "A string of symbols"}
                    </h2>
                    {line.text && (
                      <p>
                        <FormulaText text={line.text} />
                      </p>
                    )}
                    {line.kind === "string" && <Tip>{line.why}</Tip>}
                    {line.kind === "term" && <Tip>It names a number; it is not a formula.</Tip>}
                  </div>
                ))
              )}
            </section>
          )}
          {toolbar}
        </div>
      )}

      {view === "proofs" && (
        <div role="tabpanel" id="gd-panel-proofs" aria-labelledby="gd-tab-proofs" className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            {codingPicker("gd-proof-coding", proofCoding.id, chooseCoding, (c) => c.language === "arithmetic")}
            <label className="flex flex-col gap-1">
              <span className={label}>Example</span>
              <select
                className={select}
                value={PROOF_PRESETS.find((p) => p.lines.join("\n") === proof)?.id ?? ""}
                onChange={(e) => {
                  const p = PROOF_PRESETS.find((x) => x.id === e.target.value);
                  if (p) setProof(p.lines.join("\n"));
                }}
              >
                <option value="">Your proof</option>
                {PROOF_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {inP && <Tip>Proofs use the toy arithmetic, so this tab uses prime powers rather than Gödel’s system P.</Tip>}
          <details className="font-sans text-sm">
            <summary className="cursor-pointer font-semibold text-muted-foreground">The proof system</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {Object.entries(RULES).map(([k, v]) => (
                <li key={k}>{v}</li>
              ))}
            </ul>
            <p className="mt-2 text-muted-foreground">
              A, B and C stand for any formulas and t for any term. Each line is checked automatically.
            </p>
          </details>
          <div className="space-y-2">
            <label htmlFor="gd-proof" className={label}>
              Proof, one formula per line
            </label>
            <textarea
              id="gd-proof"
              className="min-h-40 w-full rounded-md border border-input bg-card px-3 py-2 font-serif text-base"
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
            />
          </div>
          <ol className="space-y-3" data-testid="gd-proof-lines">
            {checked.lines.map((line, i) => (
              <li key={i} className={card}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-sans text-sm font-semibold text-muted-foreground">{i + 1}.</span>
                  {line.text ? <FormulaText text={line.text} /> : <span className="font-serif">{line.input}</span>}
                  <span className="ml-auto font-sans text-sm" data-testid="gd-justification">
                    {line.justification
                      ? line.justification.rule === "MP"
                        ? `Modus ponens, ${line.justification.from?.[0]} and ${line.justification.from?.[1]}`
                        : RULES[line.justification.rule].split(":")[0]
                      : ""}
                  </span>
                </div>
                {line.error && <ErrorText>{line.error}</ErrorText>}
                {line.encoded?.ok && (
                  <div className="mt-2">
                    <BigNumber value={line.encoded.number} name={`the number of line ${i + 1}`} />
                  </div>
                )}
                {line.encoded && !line.encoded.ok && <ErrorText>{line.encoded.error}</ErrorText>}
              </li>
            ))}
          </ol>
          <section className={card} aria-labelledby="gd-proof-number">
            <h2 id="gd-proof-number" className="small-caps-title mb-2">
              The proof’s number
            </h2>
            {proofNo.kind === "none" && <ErrorText>{proofNo.error}</ErrorText>}
            {proofNo.kind === "exact" && (
              <>
                <Tip>The lines’ numbers, joined by 00 (no symbol has the code 00).</Tip>
                <BigNumber value={proofNo.number} testId="gd-proof-number" name="the proof’s number" />
              </>
            )}
            {proofNo.kind === "structure" && (
              <div className="space-y-2 font-sans" data-testid="gd-proof-structure">
                <p className="tabular-nums">
                  {proofNo.exponents.map((e, i) => (
                    <span key={i}>
                      {i > 0 && " × "}
                      <Superscript base={e.prime} exponent={`(line ${i + 1})`} />
                    </span>
                  ))}
                </p>
                <Tip>
                  Each line’s number becomes an exponent. The result is far too large to write out: its number of digits
                  itself has about {Math.floor(proofNo.log10Digits) + 1} digits. Nothing is lost, though: checking it is still
                  a mechanical matter of reading off exponents.
                </Tip>
              </div>
            )}
          </section>
          {toolbar}
        </div>
      )}

      {view === "diagonal" && (
        <div role="tabpanel" id="gd-panel-diagonal" aria-labelledby="gd-tab-diagonal" className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            {codingPicker("gd-diagonal-coding", diagonalCoding.id, chooseCoding, (c) => c.diagonal)}
            <label className="flex flex-col gap-1">
              <span className={label}>Property</span>
              <select
                className={select}
                value={PROPERTY_PRESETS.find((p) => p.formula === property)?.id ?? ""}
                onChange={(e) => {
                  const p = PROPERTY_PRESETS.find((x) => x.id === e.target.value);
                  if (p) setProperty(p.formula);
                }}
                data-testid="gd-property-preset"
              >
                <option value="">Your property</option>
                {PROPERTY_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!current.diagonal && (
            <Tip>{current.name} has no symbol d and no numerals above 0, so this tab uses prime powers.</Tip>
          )}
          <div className="space-y-2">
            <label htmlFor="gd-property" className={label}>
              A property of numbers, with x free
            </label>
            <Input
              ref={propertyInput}
              id="gd-property"
              className="font-serif text-xl"
              value={property}
              onChange={(e) => setProperty(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={walk.ok ? undefined : true}
              aria-describedby="gd-property-error"
            />
            <SymbolBar symbols={ARITHMETIC_SYMBOLS} target={propertyInput} value={property} onChange={setProperty} />
            {!walk.ok && (
              <ErrorText id="gd-property-error" testId="gd-property-error">
                {walk.column ? `Column ${walk.column}: ` : ""}
                {walk.error}
              </ErrorText>
            )}
          </div>
          {walk.ok && (
            <>
              <ol className="space-y-4" data-testid="gd-steps">
                <li className={card}>
                  <h2 className="small-caps-title mb-2">1. The property</h2>
                  <p>
                    P(x) is <FormulaText text={walk.property.text} />
                    {walk.preset && walk.preset.id !== "any" && <span className="font-sans text-muted-foreground"> ({walk.preset.title})</span>}
                    .
                  </p>
                  <Tip>Its number, p:</Tip>
                  <BigNumber value={walk.property.number} name="p" />
                </li>
                {step >= 2 && (
                  <li className={card}>
                    <h2 className="small-caps-title mb-2">2. Apply it to its own number</h2>
                    <Tip>
                      Put the numeral for p in for x. The result says that p, the property’s own number, has the property.
                      The diagonal function, diag, takes the number of any formula to the number of that formula applied to
                      its own number in this way.
                    </Tip>
                    <p className="my-2">
                      <FormulaText text={walk.selfApplied.text} />
                    </p>
                    <Tip>Its number, diag(p):</Tip>
                    <BigNumber value={walk.selfApplied.number} name="diag(p)" />
                  </li>
                )}
                {step >= 3 && (
                  <li className={card}>
                    <h2 className="small-caps-title mb-2">3. Ask about the diagonal instead</h2>
                    <Tip>
                      Now put d(x) in for x, where d is a symbol for the diagonal function. Call the result B(x). It says
                      that diag(x) has the property.
                    </Tip>
                    <p className="my-2">
                      B(x) is <FormulaText text={walk.b.text} />
                    </p>
                    <Tip>Its number, b:</Tip>
                    <BigNumber value={walk.b.number} name="b" testId="gd-b" />
                  </li>
                )}
                {step >= 4 && (
                  <li className={card}>
                    <h2 className="small-caps-title mb-2">4. Apply B to its own number</h2>
                    <Tip>Put the numeral for b in for x in B(x). This is the diagonal sentence, D.</Tip>
                    <p className="my-2" data-testid="gd-d">
                      D is <FormulaText text={walk.d.text} />
                    </p>
                    <Tip>Its number:</Tip>
                    <BigNumber value={walk.d.number} name="the number of D" testId="gd-d-number" />
                  </li>
                )}
                {step >= 5 && (
                  <li className={card}>
                    <h2 className="small-caps-title mb-2">5. Check</h2>
                    <Tip>
                      Work out diag(b) from b alone: decode b, put b’s numeral in for x, and encode the result.
                    </Tip>
                    <BigNumber value={walk.diagOfB} name="diag(b)" testId="gd-diag-b" />
                    <p className="mt-3 font-sans text-[15px]" data-testid="gd-verdict">
                      {walk.diagOfB === walk.d.number
                        ? "diag(b) is exactly the number of D. So the term d(…) in D, applied to the numeral for b, names D itself, and D says: the sentence with my number has the property."
                        : "diag(b) differs from the number of D. This should not happen; please report it."}
                    </p>
                    {walk.truth !== undefined && (
                      <p className="mt-2 font-sans text-[15px]" data-testid="gd-truth">
                        {walk.preset?.holds
                          ? `D says that its own number has the property “${walk.preset.title}”. ${walk.truth ? "It does" : "It does not"}, so D is ${walk.truth ? "true" : "false"}.`
                          : `Working out both sides, D is ${walk.truth ? "true" : "false"}.`}
                        {walk.preset?.id === "even" && diagonalCoding.packing === "prime-powers"
                          ? " Every prime-power code is even, since it starts with a power of 2."
                          : ""}
                      </p>
                    )}
                  </li>
                )}
              </ol>
              <div className="flex flex-wrap gap-2">
                {step < 5 && (
                  <>
                    <Button onClick={() => setStep(step + 1)}>Next step</Button>
                    <Button variant="outline" onClick={() => setStep(5)}>
                      Show all steps
                    </Button>
                  </>
                )}
                {step > 1 && (
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Start again
                  </Button>
                )}
              </div>
              <Tip>
                In real arithmetic there is no symbol d: the diagonal function is expressed by a long formula, and the
                lemma gives a sentence that is provably equivalent to P(⌜D⌝). Here d is a primitive and numerals are
                written in decimal, so every step can be shown and checked on actual numbers.
              </Tip>
            </>
          )}
          {toolbar}
        </div>
      )}
    </div>
  );
}
