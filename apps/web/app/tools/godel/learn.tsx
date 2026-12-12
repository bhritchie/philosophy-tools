import type { ReactNode } from "react";
import { type CodingId, PROOF_PRESETS } from "@philosophy-tools/engine-godel";
import { Button } from "@philosophy-tools/ui";
import type { View } from "./share";

export interface TryIt {
  view: Exclude<View, "learn">;
  coding?: CodingId;
  formula?: string;
  number?: string;
  proof?: string[];
  property?: string;
  step?: number;
}

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  tries: { label: string; go: TryIt }[];
}

function F({ children }: { children: ReactNode }) {
  return <span className="rounded bg-muted px-1 py-px font-serif whitespace-nowrap">{children}</span>;
}

const identity = PROOF_PRESETS.find((p) => p.id === "identity")?.lines ?? [];

const LESSONS: Lesson[] = [
  {
    id: "why",
    title: "Why number formulas?",
    body: (
      <>
        <p>
          Arithmetic talks about numbers. Gödel’s idea, in 1931, was to make formulas and proofs into numbers too. Then
          a claim about formulas, such as “this formula is provable”, becomes a claim about numbers, and arithmetic can
          make it.
        </p>
        <p>
          The first step is to give each symbol a code. Nagel and Newman’s popular account of Gödel’s proof gives{" "}
          <F>0</F> the code 6 and <F>=</F> the code 5. The formula <F>0 = 0</F> is the string of codes 6, 5, 6, packed
          into one number as 2<sup>6</sup> × 3<sup>5</sup> × 5<sup>6</sup> = 243,000,000.
        </p>
      </>
    ),
    tries: [{ label: "Encode 0 = 0 as Nagel and Newman do", go: { view: "encode", coding: "nagel-newman", formula: "0 = 0" } }],
  },
  {
    id: "primes",
    title: "Why prime powers?",
    body: (
      <>
        <p>
          A coding is only useful if every number can be read back in one way. Simply writing the codes side by side
          fails: with codes 1 and 11, the digits 111 could be 1, 11 or 11, 1 or 1, 1, 1.
        </p>
        <p>
          Prime powers avoid this. Every whole number factors into primes in exactly one way, so the exponent of 2 gives
          the first symbol, the exponent of 3 the second, and so on. A number with a gap, such as 10 = 2 × 5 (no 3), is
          not the code of anything. Codes of a fixed width work too: if every code has two digits, 251725 can only be 25,
          17, 25.
        </p>
      </>
    ),
    tries: [
      { label: "Decode 243,000,000", go: { view: "decode", coding: "nagel-newman", number: "243000000" } },
      { label: "Decode 10 (not a code)", go: { view: "decode", coding: "prime", number: "10" } },
      { label: "Decode 251725 in two-digit codes", go: { view: "decode", coding: "two-digit", number: "251725" } },
    ],
  },
  {
    id: "godel",
    title: "Gödel’s own coding",
    body: (
      <>
        <p>
          Gödel coded the signs of his system P, a version of the type theory of <i>Principia Mathematica</i> with the
          axioms of arithmetic. Its signs are <F>0</F>, <F>f</F> (“the successor of”), <F>~</F> (not), <F>∨</F> (or),{" "}
          <F>Π</F> (for all) and brackets, coded 1, 3, 5, 7, 9, 11 and 13. Variables come in types: numbers are type 1,
          properties of numbers type 2, and so on. A variable of type n is coded by a prime above 13 raised to the power
          n, so <F>x₁</F> is 17 and <F>x₂</F> is 17² = 289.
        </p>
        <p>
          The formula <F>x₂(0)</F>, “0 has property x₂”, is 2<sup>289</sup> × 3<sup>11</sup> × 5<sup>1</sup> × 7
          <sup>13</sup>, a number with 104 digits. Size never mattered to Gödel: what matters is that coding and decoding
          are mechanical.
        </p>
      </>
    ),
    tries: [{ label: "Encode x₂(0) in Gödel’s coding", go: { view: "encode", coding: "godel-1931", formula: "x2(0)" } }],
  },
  {
    id: "proofs",
    title: "Proofs are numbers too",
    body: (
      <>
        <p>
          A proof is a list of formulas, each an axiom or following from earlier ones by a rule. Each formula already has
          a number, so a proof is a list of numbers, and that list can be coded again in the same way: 2 to the power of
          the first line’s number, times 3 to the power of the second’s, and so on.
        </p>
        <p>
          The results are absurdly large: a five-line proof that <F>0 = 0 → 0 = 0</F> gets a number whose count of digits
          itself runs to about a thousand digits. But checking whether a number codes a correct proof is still a matter of
          arithmetic on exponents. That is why “x is the number of a proof of the formula numbered y” can be expressed in
          arithmetic, which is the heart of Gödel’s proof.
        </p>
      </>
    ),
    tries: [
      { label: "Number the five-line proof", go: { view: "proofs", coding: "prime", proof: identity } },
      { label: "The same proof in two-digit codes", go: { view: "proofs", coding: "two-digit", proof: identity } },
    ],
  },
  {
    id: "diagonal",
    title: "The diagonal lemma",
    body: (
      <>
        <p>
          The diagonal lemma says: for any property of numbers P(x), there is a sentence D that says “my own number has
          property P”. Its name comes from Cantor’s diagonal argument, which also works by applying things to themselves.
        </p>
        <p>
          The trick has two moves. First, the diagonal function takes the number of a formula F(x) to the number of
          F applied to its own number. Second, take the formula “diag(x) has property P” and apply it to its own number.
          The result D says that diag of a certain number has property P, and that number works out to be D’s own number.
          The walkthrough builds D and checks this on actual numbers.
        </p>
        <p>
          A surprise: in the prime-power coding, “my number is even” comes out true, because every prime-power code
          starts with a power of 2. In two-digit codes the same sentence comes out false.
        </p>
      </>
    ),
    tries: [
      { label: "“My number is even”, prime powers", go: { view: "diagonal", coding: "prime", property: "∃y x = y + y", step: 5 } },
      { label: "The same, two-digit codes", go: { view: "diagonal", coding: "two-digit", property: "∃y x = y + y", step: 5 } },
      { label: "Step through it for any P", go: { view: "diagonal", coding: "two-digit", property: "P(x)", step: 1 } },
    ],
  },
  {
    id: "incompleteness",
    title: "What Gödel did with it, and what it does not show",
    body: (
      <>
        <p>
          Apply the diagonal lemma to “x is not the number of a provable sentence”. The result, the Gödel sentence, says
          “I am not provable”. If the system could prove it, it would prove a falsehood, so a consistent system cannot.
          Then what it says is true: a true sentence the system cannot prove. (Showing that the system cannot disprove it
          either takes a little more, which Gödel called ω-consistency; Rosser removed that assumption in 1936.)
        </p>
        <p>
          The theorem is about particular formal systems that contain enough arithmetic. It does not say that some truths
          can never be known, that minds are not machines, or that mathematics is in disarray. “True but unprovable” is
          always relative to a system, and a stronger system can prove the old one’s Gödel sentence, while having its
          own.
        </p>
        <p className="font-sans text-sm text-muted-foreground">
          Further reading: Panu Raatikainen’s{" "}
          <a className="prose-link" href="https://plato.stanford.edu/entries/goedel-incompleteness/">
            Stanford Encyclopedia entry
          </a>
          ; Peter Smith, <i>An Introduction to Gödel’s Theorems</i> (2nd ed., 2013), chapters 19 to 24; Torkel Franzén,{" "}
          <i>Gödel’s Theorem: An Incomplete Guide to Its Use and Abuse</i> (2005); Ernest Nagel and James R. Newman,{" "}
          <i>Gödel’s Proof</i> (1958).
        </p>
      </>
    ),
    tries: [],
  },
];

export function Learn({ onTry }: { onTry: (t: TryIt) => void }) {
  return (
    <div className="max-w-prose space-y-10">
      {LESSONS.map((lesson, i) => (
        <section key={lesson.id} aria-labelledby={`gd-learn-${lesson.id}`} className="space-y-3">
          <h2 id={`gd-learn-${lesson.id}`} className="small-caps-title">
            {i + 1}. {lesson.title}
          </h2>
          <div className="space-y-3">{lesson.body}</div>
          {lesson.tries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {lesson.tries.map((t) => (
                <Button key={t.label} variant="outline" onClick={() => onTry(t.go)}>
                  Try it: {t.label}
                </Button>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
