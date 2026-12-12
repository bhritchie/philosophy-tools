import type { ReactNode } from "react";

export interface Source {
  /** The citation, in the site’s short style. */
  cite: ReactNode;
  href?: string;
  /** Why read it, in a sentence. */
  why: string;
}

/** Further reading for one model: checked citations, each with a line on why it’s worth reading. */
export function FurtherReading({ groups, testId }: { groups: { title: string; sources: Source[] }[]; testId: string }) {
  return (
    <section aria-labelledby={`${testId}-title`} className="mt-14 max-w-prose" data-testid={testId}>
      <h2 id={`${testId}-title`} className="small-caps-title text-2xl">
        Further reading
      </h2>
      {groups.map((g) => (
        <div key={g.title} className="mt-4">
          <h3 className="font-sans text-sm font-semibold text-muted-foreground">{g.title}</h3>
          <ul className="mt-1 space-y-3">
            {g.sources.map((s, i) => (
              <li key={i} className="text-[16px] leading-snug">
                <span>
                  {s.cite}
                  {s.href && (
                    <>
                      {" "}
                      <a className="prose-link font-sans text-sm" href={s.href}>
                        {linkName(s.href)}
                      </a>
                    </>
                  )}
                </span>
                <span className="block text-[15px] text-muted-foreground">{s.why}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function linkName(href: string): string {
  if (href.startsWith("https://doi.org/")) return `doi:${href.slice("https://doi.org/".length)}`;
  if (href.includes("plato.stanford.edu")) return "SEP";
  if (href.includes("dtic.mil")) return "DTIC";
  if (href.includes("rand.org")) return "RAND";
  return "Link";
}

/** Shared by both models. */
export const GENERAL: Source[] = [
  {
    cite: (
      <>
        Michael Rescorla, “The Computational Theory of Mind”, <i>Stanford Encyclopedia of Philosophy</i>.
      </>
    ),
    href: "https://plato.stanford.edu/entries/computational-mind/",
    why: "Where McCulloch and Pitts sit in the history of computationalism, and how classical and connectionist views both descend from them.",
  },
  {
    cite: (
      <>
        Cameron Buckner and James Garson, “Connectionism”, <i>Stanford Encyclopedia of Philosophy</i>.
      </>
    ),
    href: "https://plato.stanford.edu/entries/connectionism/",
    why: "The philosophical debates that neural networks raised, from systematicity to deep learning.",
  },
  {
    cite: (
      <>
        Margaret A. Boden, <i>Mind as Machine: A History of Cognitive Science</i>, 2 vols. (Oxford University Press,
        2006).
      </>
    ),
    why: "A full history of cognitive science, with the early nerve-net modellers, the perceptron and connectionism in their setting.",
  },
];
