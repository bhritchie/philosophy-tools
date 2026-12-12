import type { ReactNode } from "react";
import { Button } from "@philosophy-tools/ui";

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  /** The preset its "Try it" button opens. */
  tryIt?: { preset: string; label: string };
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="prose-link" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

const LESSONS: Lesson[] = [
  {
    id: "area",
    title: "Probability as area",
    body: (
      <>
        <p>
          Think of the square as every way things could be. A hypothesis H takes up part of it, and its probability is how
          much: a 1% prior is a strip 1% of the width. Everything else is ¬H, “not H”.
        </p>
        <p>
          Your probability for H before you look at the evidence is your <b>prior</b>. Where priors come from is a real
          question (see the last lesson), but the arithmetic of updating doesn’t depend on the answer.
        </p>
      </>
    ),
  },
  {
    id: "conditioning",
    title: "Conditioning is zooming in",
    body: (
      <>
        <p>
          A piece of evidence E cuts each strip. P(E | H), the <b>likelihood</b> of E on H, is the share of the H strip
          where E happens; P(E | ¬H) is the share of the ¬H strip.
        </p>
        <p>
          Learning E rules out every case where E doesn’t happen, and nothing else. What is left is the two dark blocks.
          Stretch them to fill the square again, and the H block’s new width is the <b>posterior</b>, P(H | E). That is all
          Bayes’ theorem says: the posterior is the H block’s share of what survives.
        </p>
      </>
    ),
    tryIt: { preset: "screening", label: "Try the screening test" },
  },
  {
    id: "base-rates",
    title: "Why base rates matter",
    body: (
      <>
        <p>
          When H is rare, the ¬H strip is enormous, so even a small false positive rate carves a big block out of it. That
          block can easily outweigh the true positives.
        </p>
        <p>
          In 1978 Casscells, Schoenberger and Graboys asked doctors and students at Harvard about a disease affecting 1 in
          1,000 and a test with a 5% false positive rate. The most common answer was 95%. The right one is about 2%. A 2014
          repeat of the study found only 14 of 61 respondents got it right (
          <Ext href="https://www.sciencenews.org/blog/context/doctors-flunk-quiz-screening-test-math">Science News</Ext>).
          Ignoring the prior like this is called <b>base-rate neglect</b>.
        </p>
      </>
    ),
    tryIt: { preset: "casscells", label: "Try the 1978 problem" },
  },
  {
    id: "frequencies",
    title: "Natural frequencies",
    body: (
      <>
        <p>
          The same problem is much easier as counts: “of 10,000 people, 100 have the disease and 90 of them test positive;
          of the other 9,900, 891 test positive”. Now it is plain that most positives are false.
        </p>
        <p>
          Gigerenzer and Hoffrage found that with the mammography problem stated as probabilities, 16–28% of people
          reasoned their way to the Bayesian answer; stated as frequencies, 46–50% did (
          <Ext href="https://pages.ucsd.edu/~scoulson/203/GG_How_1995.pdf">Psychological Review, 1995</Ext>). The counts
          line beside the square always shows the frequency version.
        </p>
      </>
    ),
    tryIt: { preset: "mammography", label: "Try the mammography problem" },
  },
  {
    id: "odds",
    title: "Odds and the Bayes factor",
    body: (
      <>
        <p>
          Bayes’ theorem has a simpler form in odds. Posterior odds = prior odds × the <b>Bayes factor</b>, where the Bayes
          factor is P(E | H) / P(E | ¬H). It measures how much the evidence favours H, separately from how likely H was to
          begin with.
        </p>
        <p>
          Take logarithms and multiplication becomes addition: each piece of evidence adds a fixed amount, its weight. At
          Bletchley Park Turing measured this in <b>bans</b> and <b>decibans</b> (tenths of a ban, on a base-10 scale); I. J.
          Good called it the weight of evidence, a term he credits to Peirce (
          <Ext href="https://jhanley.biostat.mcgill.ca/bios601/CandH-ch0102/GoodOnTuring.pdf">Good, Biometrika, 1979</Ext>).
          A Bayes factor of 10 is +10 dB.
        </p>
      </>
    ),
    tryIt: { preset: "cab", label: "Try the cab problem" },
  },
  {
    id: "sequence",
    title: "Updating in sequence",
    body: (
      <>
        <p>
          After one piece of evidence, the posterior becomes the prior for the next. The order makes no difference to
          where you end up: conditioning on E₁ then E₂ is conditioning on both. Try reordering the coin tosses.
        </p>
        <p>
          Two warnings. Chaining likelihoods like this assumes the pieces of evidence are independent given H and given ¬H;
          two tests that make the same mistakes don’t count twice. And a prior of exactly 0 or 1 can never move: no
          evidence shifts a certainty.
        </p>
      </>
    ),
    tryIt: { preset: "coin", label: "Try the coin" },
  },
  {
    id: "court",
    title: "Evidence in court",
    body: (
      <>
        <p>
          The <b>prosecutor’s fallacy</b> confuses P(evidence | innocent) with P(innocent | evidence). A tiny chance of the
          evidence arising innocently doesn’t make innocence unlikely if the guilty explanation is also very improbable.
        </p>
        <p>
          In 2002 the Royal Statistical Society wrote to the Lord Chancellor about the trial of Sally Clark. Its letter made
          both points: the “1 in 73 million” chance of two cot deaths in one family assumed the deaths were independent, and
          what matters is how likely the deaths are under each explanation, not under one (
          <Ext href="https://www.rss.org.uk/RSS/media/File-library/Membership/Sections/2020/Sally-Clark-RSS-letter-2002.pdf">
            RSS letter
          </Ext>
          ).
        </p>
      </>
    ),
  },
  {
    id: "priors",
    title: "Where priors come from",
    body: (
      <>
        <p>
          <b>Subjective</b> Bayesians hold that any coherent prior is rationally allowed, and that agents who disagree at the
          start will tend to converge as shared evidence comes in. <b>Objective</b> Bayesians add constraints, such as
          matching known frequencies or spreading probability evenly when nothing favours one option.
        </p>
        <p>
          For more, see James Joyce’s{" "}
          <Ext href="https://plato.stanford.edu/entries/bayes-theorem/">“Bayes’ Theorem”</Ext> and Vincenzo Crupi’s{" "}
          <Ext href="https://plato.stanford.edu/entries/confirmation/">“Confirmation”</Ext> in the Stanford Encyclopedia of
          Philosophy.
        </p>
      </>
    ),
    tryIt: { preset: "librarian", label: "Try librarian or farmer" },
  },
];

export function Learn({ onTry }: { onTry: (preset: string) => void }) {
  return (
    <div className="max-w-prose space-y-10">
      <nav aria-label="Lessons">
        <ol className="list-decimal space-y-1 pl-6 font-sans">
          {LESSONS.map((l) => (
            <li key={l.id}>
              <a className="prose-link" href={`#learn-${l.id}`}>
                {l.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {LESSONS.map((l, i) => (
        <section key={l.id} id={`learn-${l.id}`} aria-labelledby={`learn-${l.id}-title`} className="space-y-3">
          <h2 id={`learn-${l.id}-title`} className="small-caps-title text-2xl">
            {i + 1}. {l.title}
          </h2>
          {l.body}
          {l.tryIt && (
            <Button type="button" variant="outline" onClick={() => onTry(l.tryIt!.preset)}>
              {l.tryIt.label}
            </Button>
          )}
        </section>
      ))}
    </div>
  );
}
