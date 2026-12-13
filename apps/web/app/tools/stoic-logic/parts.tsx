import type { ReactNode } from "react";
import {
  type Formula,
  type Report,
  type Step,
  english,
  letter,
  ordinal,
  rename,
  sentence,
  symbolic,
} from "@philosophy-tools/engine-stoic-logic";
import { Info } from "~/components/info";

export const label = "font-sans text-sm font-semibold text-muted-foreground";
export const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
export const card = "rounded-lg border border-border bg-card p-4";

export type Style = "words" | "ordinals" | "symbols";
export const STYLES: [Style, string][] = [
  ["ordinals", "Ordinals"],
  ["words", "Your words"],
  ["symbols", "Symbols"],
];

/** A formula in the chosen style, given the argument’s simple assertibles in order. */
export function show(f: Formula, style: Style, atoms: readonly string[]): string {
  if (style === "words") return english(f);
  if (style === "ordinals") return english(rename(f, (n) => ordinal(atoms.indexOf(n))));
  return symbolic(rename(f, (n) => letter(atoms.indexOf(n))));
}

const VERDICTS: Record<Report["verdict"], { title: string; tone: "good" | "bad" | "plain" }> = {
  indemonstrable: { title: "An indemonstrable", tone: "good" },
  syllogism: { title: "A syllogism", tone: "good" },
  "valid-unanalysed": { title: "Valid, but not analysed into indemonstrables", tone: "plain" },
  redundant: { title: "Not valid for the Stoics: a premiss is redundant", tone: "bad" },
  invalid: { title: "Not valid", tone: "bad" },
  unknown: { title: "Too large to check", tone: "plain" },
};

const NUMBER_NAMES = ["", "first", "second", "third", "fourth", "fifth"];

export function verdictTitle(r: Report): string {
  if (r.verdict === "indemonstrable" && r.analysis.found && r.analysis.step.rule === "indemonstrable") {
    return `A ${NUMBER_NAMES[r.analysis.step.number]} indemonstrable`;
  }
  return VERDICTS[r.verdict].title;
}

export function verdictTone(r: Report): "good" | "bad" | "plain" {
  return VERDICTS[r.verdict].tone;
}

/** One sentence on what the verdict means. */
export function verdictExplanation(r: Report): ReactNode {
  switch (r.verdict) {
    case "indemonstrable":
      return "One of the five basic forms of argument that Chrysippus took to need no proof.";
    case "syllogism": {
      const n = r.analysis.found ? r.analysis.themata : 0;
      return `It reduces to indemonstrables by ${n === 1 ? "one thema" : `${n} themata`}, so the Stoics would count it a syllogism. The analysis is below.`;
    }
    case "valid-unanalysed":
      return r.analysis.found === false && r.analysis.reason === "one-premiss"
        ? "No row of the truth table makes the premiss true and the conclusion false. But Chrysippus held that an argument needs at least two premisses; Antipater is said to have accepted arguments with one."
        : r.analysis.found === false && r.analysis.reason === "too-big"
          ? "No row of the truth table makes the premisses true and the conclusion false. The search for an analysis gave up before finding one."
          : "No row of the truth table makes the premisses true and the conclusion false, but it cannot be reduced to indemonstrables with the themata as reconstructed here. The Stoic system is weaker than modern propositional logic: it has no conditional proof, for instance.";
    case "redundant":
      return "It follows without the marked premiss. The Stoics counted an argument with a redundant premiss as not valid.";
    case "invalid":
      return "Some way of assigning truth values makes every premiss true and the conclusion false.";
    case "unknown":
      return "There are too many simple assertibles to check every row of the truth table.";
  }
}

const RULE_NAMES: Record<Exclude<Step["rule"], "indemonstrable">, string> = {
  thema1: "First thema",
  thema2: "Second thema (reconstructed)",
  thema3: "Third thema",
  thema4: "Fourth thema (reconstructed)",
};

const RULE_TEXT: Record<Exclude<Step["rule"], "indemonstrable">, string> = {
  thema1: "From the argument below, by swapping a premiss with the conclusion and taking the contradictory of each.",
  thema2: "The conclusion of the first argument, with some of its own premisses, gives the conclusion of the second.",
  thema3: "The conclusion of the first argument, with premisses from outside it, gives the conclusion of the second.",
  thema4: "The conclusion of the first argument, with some of its own premisses and some from outside, gives the conclusion of the second.",
};

function Sequent({ step, style, atoms }: { step: Step; style: Style; atoms: readonly string[] }) {
  return (
    <span className={style === "symbols" ? "font-serif" : ""}>
      {step.premisses.map((p, i) => (
        <span key={i}>
          {i > 0 && (style === "symbols" ? ", " : "; ")}
          {i === 0 && style !== "symbols" ? sentence(show(p, style, atoms)) : show(p, style, atoms)}
        </span>
      ))}
      <span className="text-muted-foreground">{style === "symbols" ? " ⊢ " : "; therefore "}</span>
      {show(step.conclusion, style, atoms)}
    </span>
  );
}

/** The analysis as a nested list, from the argument down to the indemonstrables. */
export function AnalysisTree({ step, style, atoms }: { step: Step; style: Style; atoms: readonly string[] }) {
  return (
    <ol className="space-y-3" data-testid="sl-analysis">
      <AnalysisNode step={step} style={style} atoms={atoms} />
    </ol>
  );
}

function AnalysisNode({ step, style, atoms }: { step: Step; style: Style; atoms: readonly string[] }) {
  const children = step.rule === "indemonstrable" ? [] : step.rule === "thema1" ? [step.from] : [step.left, step.right];
  return (
    <li className="space-y-1">
      <div className="font-sans text-sm font-semibold text-muted-foreground">
        {step.rule === "indemonstrable" ? (
          <>
            {sentence(`${NUMBER_NAMES[step.number]} indemonstrable`)}
            {step.extended && (
              <Info label="About this extension">
                Ancient sources state the indemonstrables for two conjuncts or disjuncts, taking “the first” as the
                given one. This tool also allows three or more, and any conjunct; how far the Stoics did is uncertain.
              </Info>
            )}
          </>
        ) : (
          <>
            {RULE_NAMES[step.rule]}
            <Info label={`About the ${RULE_NAMES[step.rule].toLowerCase()}`}>{RULE_TEXT[step.rule]}</Info>
          </>
        )}
      </div>
      <div className="text-[17px]">
        <Sequent step={step} style={style} atoms={atoms} />
      </div>
      {children.length > 0 && (
        <ol className="ml-2 space-y-3 border-l-2 border-border pl-4">
          {children.map((c, i) => (
            <AnalysisNode key={i} step={c} style={style} atoms={atoms} />
          ))}
        </ol>
      )}
    </li>
  );
}

export function TruthMark({ value }: { value: boolean | undefined }) {
  if (value === undefined) {
    return (
      <span className="text-muted-foreground" title="The source does not say">
        —<span className="sr-only">not stated</span>
      </span>
    );
  }
  return value ? (
    <span className="font-semibold">
      true
    </span>
  ) : (
    <span className="text-primary">false</span>
  );
}
