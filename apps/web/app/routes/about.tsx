import { Link } from "react-router";
import { SectionTitle, TextPage } from "~/components/text-page";
import { pageMeta, REPO_URL } from "~/lib/site";
import type { Route } from "./+types/about";

export function meta(_: Route.MetaArgs) {
  return pageMeta({
    title: "About",
    description: "What Philosophy Tools is, who makes it, and how the tools are built.",
    path: "/about",
  });
}

export default function About() {
  return (
    <TextPage
      title="About"
      lead="Philosophy Tools is a small collection of free web tools for philosophers and philosophy students: working models of the formal systems and historical machinery of philosophy, and practical help with the business of the discipline."
    >
      <SectionTitle id="why">Why</SectionTitle>
      <p>
        Much of philosophy’s formal inheritance is easier to understand by working through it than by reading
        about it. Frege’s two-dimensional concept-script and the machines of Turing’s 1936 paper are hard going on
        the page and much clearer when you can build a formula or step a machine yourself. Each tool tries to do
        that while staying close to the original texts, and to be something you could put in front of a class.
      </p>

      <SectionTitle id="who">Who</SectionTitle>
      <p data-testid="about-bio">
        Philosophy Tools is made by{" "}
        <a href="https://bhritchie.com" className="prose-link">
          Brendan Ritchie
        </a>
        , a software developer and sometime philosopher. Brendan studied philosophy as a PhD student at Harvard and
        still works on it, especially ethics and ancient philosophy. His recent talks include papers on Helen
        Knight and Peter Geach on goodness, at the Society for the Study of the History of Analytical Philosophy,
        and on ‘good’ and the problem of evil, at the Evangelical Philosophical Society. By day he is a staff
        engineer and engineering manager.
      </p>

      <SectionTitle id="how">How the tools are made</SectionTitle>
      <p>
        Each tool follows its sources: the original texts first, then the standard secondary literature. Tools
        marked <span className="small-caps-title text-primary">Draft</span> work, but haven’t yet been checked
        closely against those sources, so treat their output with care. Tools marked{" "}
        <span className="small-caps-title">Coming soon</span> are still being built.
      </p>
      <p>
        Everything runs in your browser. There are no accounts, nothing you make is sent to us, and share links
        carry your work in the link itself. The{" "}
        <Link to="/privacy" className="prose-link">
          privacy page
        </Link>{" "}
        has the details. The code is{" "}
        <a href={REPO_URL} className="prose-link">
          on GitHub
        </a>
        .
      </p>

      <SectionTitle id="licence">Licence</SectionTitle>
      <p data-testid="about-licence">
        The code is free software under the{" "}
        <a href={`${REPO_URL}/blob/master/LICENSE`} className="prose-link">
          MIT licence
        </a>
        . The explanations, Learn pages and diagrams are under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" className="prose-link">
          Creative Commons Attribution 4.0
        </a>
        : you may use and adapt them, in teaching materials or anywhere else, as long as you credit Philosophy
        Tools. Quoted passages from other authors and translators keep their own copyright; the{" "}
        <a href={`${REPO_URL}/blob/master/LICENSE-CONTENT.md`} className="prose-link">
          content licence notes
        </a>{" "}
        have the details.
      </p>

      <SectionTitle id="contact">Corrections and ideas</SectionTitle>
      <p>
        If you spot a mistake, in the code or in the philosophy, or have an idea for a tool, please{" "}
        <Link to="/feedback" className="prose-link">
          send feedback
        </Link>
        . Every message is read.
      </p>
    </TextPage>
  );
}
