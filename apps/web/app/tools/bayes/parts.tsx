import { type ReactNode, useId, useState } from "react";
import {
  type Step,
  formatDecibans,
  formatNumber,
  formatOdds,
  formatPercent,
  naturalFrequencies,
  parseProbability,
} from "@philosophy-tools/engine-bayes";

export const label = "font-sans text-sm font-semibold text-muted-foreground";
export const field = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";

/** A probability as a short decimal for the worked formula: 0.0891, 0.009, 0.0476. */
function dec(p: number): string {
  if (p === 0 || p === 1) return String(p);
  if (p < 0.0001) return p.toExponential(1);
  return String(Number(p.toPrecision(3)));
}

const count = (n: number) => n.toLocaleString("en-US");

/**
 * A probability typed or dragged: a text box that takes "5%", "0.05" or
 * "1/20", with a slider beside it.
 */
export function ProbabilityField({
  name,
  value,
  onChange,
  hint,
}: {
  name: string;
  value: number;
  onChange: (p: number) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | undefined>();
  const invalid = draft !== undefined && parseProbability(draft) === undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={label}>
        {name}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          className={`${field} w-28 tabular-nums`}
          value={draft ?? formatPercent(value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            const p = parseProbability(e.target.value);
            if (p !== undefined) onChange(p);
          }}
          onBlur={() => setDraft(undefined)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setDraft(undefined);
          }}
        />
        <input
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={value}
          aria-label={`${name} slider`}
          aria-valuetext={formatPercent(value)}
          className="h-11 min-w-0 flex-1 accent-primary"
          onChange={(e) => {
            setDraft(undefined);
            onChange(Number(e.target.value));
          }}
        />
      </div>
      {invalid && (
        <p id={`${id}-error`} className="font-sans text-sm text-destructive">
          Type a probability such as 5%, 0.05 or 1/20.
        </p>
      )}
      {hint && !invalid && <p className="font-sans text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface ReadoutProps {
  step: Step;
  hypothesis: string;
  alternative: string;
  /** What was observed, as shown to the reader. */
  observed: string;
}

/** The same update as counts of cases. */
export function Frequencies({ step, hypothesis, alternative, observed }: ReadoutProps) {
  const f = naturalFrequencies(step.prior, step.ifH, step.ifNotH);
  const withE = f.hAndE + f.notHAndE;
  const about = f.approximate ? "about " : "";
  return (
    <div data-testid="bayes-frequencies" aria-live="polite">
      <p>
        Imagine {count(f.population)} cases like this one. What was observed: <i>{observed}</i>.
      </p>
      <ul className="mt-2 space-y-1">
        <li className="flex items-baseline gap-2">
          <span className="text-primary">■</span>
          <span>
            “{hypothesis}” in {about}
            {count(f.h)}; the evidence shows up in {about}
            {count(f.hAndE)} of them.
          </span>
        </li>
        <li className="flex items-baseline gap-2">
          <span className="text-rival">■</span>
          <span>
            “{alternative}” in {about}
            {count(f.notH)}; the evidence shows up in {about}
            {count(f.notHAndE)} of them.
          </span>
        </li>
      </ul>
      <p className="mt-2">
        So the evidence shows up in {about}
        {count(withE)} cases, and “{hypothesis}” is true in {about}
        {count(f.hAndE)} of those: <b data-testid="bayes-posterior-inline">{formatPercent(step.posterior)}</b>.
      </p>
    </div>
  );
}

/** Bayes' theorem with the numbers filled in, coloured to match the square. */
export function Formula({ step }: { step: Step }) {
  const h = <span className="text-primary">{dec(step.jointH)}</span>;
  const n = <span className="text-rival">{dec(step.jointNotH)}</span>;
  return (
    <div className="space-y-2 overflow-x-auto font-serif" data-testid="bayes-formula">
      <p className="whitespace-nowrap">
        P(H | E) = <span className="text-primary">P(E | H) P(H)</span> / (
        <span className="text-primary">P(E | H) P(H)</span> + <span className="text-rival">P(E | ¬H) P(¬H)</span>)
      </p>
      <p className="whitespace-nowrap">
        = <span className="text-primary">{dec(step.ifH)} × {dec(step.prior)}</span> / (
        <span className="text-primary">{dec(step.ifH)} × {dec(step.prior)}</span> +{" "}
        <span className="text-rival">{dec(step.ifNotH)} × {dec(1 - step.prior)}</span>)
      </p>
      <p className="whitespace-nowrap">
        = {h} / ({h} + {n}) = {h} / {dec(step.total)} = <b>{formatPercent(step.posterior)}</b>
      </p>
    </div>
  );
}

/** Prior odds × Bayes factor = posterior odds. */
export function Odds({ step }: { step: Step }) {
  const bf = step.bayesFactor;
  const strength =
    bf === Number.POSITIVE_INFINITY
      ? "Conclusive: only H allows this evidence."
      : bf === 0
        ? "Conclusive against H: H rules this evidence out."
        : bf === 1
          ? "Neutral: the evidence is just as likely either way."
          : bf > 1
            ? `The evidence is ${formatNumber(bf)} times as likely if H is true.`
            : `The evidence is ${formatNumber(1 / bf)} times as likely if H is false.`;
  return (
    <div data-testid="bayes-odds" className="space-y-2">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-sans text-[15px]">
        <dt className="text-muted-foreground">Prior odds</dt>
        <dd className="tabular-nums">{formatOdds(step.priorOdds)}</dd>
        <dt className="text-muted-foreground">× Bayes factor</dt>
        <dd className="tabular-nums">
          {formatNumber(bf)} <span className="text-muted-foreground">({formatDecibans(step.decibans)})</span>
        </dd>
        <dt className="text-muted-foreground">= Posterior odds</dt>
        <dd className="tabular-nums">{formatOdds(step.posteriorOdds)}</dd>
      </dl>
      <p className="font-sans text-sm text-muted-foreground">
        {strength} The Bayes factor is P(E | H) / P(E | ¬H); in decibans, every piece of evidence adds its own fixed step,
        whatever the starting point.
      </p>
    </div>
  );
}
