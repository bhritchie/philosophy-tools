import { useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { McCullochPitts } from "./mcculloch-pitts";
import { Perceptron } from "./perceptron";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

type View = "mcculloch-pitts" | "perceptron";

/** The models built so far, in historical order: each is a tab. */
const MODELS: { view: View; year: string; name: string }[] = [
  { view: "mcculloch-pitts", year: "1943", name: "McCulloch–Pitts neuron" },
  { view: "perceptron", year: "1958", name: "Perceptron" },
];

/** The models still to come, shown on the timeline but not yet built. */
const LATER: { year: string; name: string }[] = [
  { year: "1960", name: "ADALINE" },
  { year: "1969", name: "Perceptrons’ limits" },
  { year: "1982", name: "Hopfield network" },
  { year: "1985", name: "Boltzmann machine" },
  { year: "1986", name: "Backpropagation" },
];

function viewOf(hash: string): View {
  return hash === "#perceptron" ? "perceptron" : "mcculloch-pitts";
}

const noSubscribe = () => () => {};

export default function NeuralNetworks() {
  const location = useLocation();
  const navigate = useNavigate();
  // The tab lives in the URL fragment, which the server never sees, so the first render shows the first model.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "mcculloch-pitts";

  function choose(v: View) {
    if (v !== view) navigate({ hash: v }, { preventScrollReset: true });
  }

  return (
    <div data-testid="nn-root" data-hydrated={hydrated ? "1" : "0"}>
      <ToolHeader tool={manifest} />

      <nav aria-label="Models, in historical order" className="mb-8">
        <ol className="flex flex-wrap items-stretch gap-x-1 gap-y-2 border-b border-border font-sans">
          <li className="contents">
            <div role="tablist" aria-label="Models" className="flex gap-1">
              {MODELS.map((m, i) => (
                <button
                  key={m.view}
                  type="button"
                  role="tab"
                  id={`nn-tab-${m.view}`}
                  aria-selected={view === m.view}
                  aria-controls={`nn-panel-${m.view}`}
                  tabIndex={view === m.view ? 0 : -1}
                  className={
                    view === m.view
                      ? "-mb-px flex min-h-11 flex-col rounded-t-md border border-b-0 border-border bg-background px-3 py-1 text-left sm:px-4"
                      : "flex min-h-11 flex-col px-3 py-1 text-left text-muted-foreground hover:text-foreground sm:px-4"
                  }
                  onClick={() => choose(m.view)}
                  onKeyDown={(e) => {
                    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                    if (by === 0) return;
                    const next = MODELS[(i + by + MODELS.length) % MODELS.length]?.view ?? m.view;
                    choose(next);
                    document.getElementById(`nn-tab-${next}`)?.focus();
                  }}
                >
                  <span className="text-xs tracking-wide text-muted-foreground">{m.year}</span>
                  <span className={view === m.view ? "text-[15px] font-semibold" : "text-[15px]"}>{m.name}</span>
                </button>
              ))}
            </div>
          </li>
          {LATER.map((m) => (
            <li
              key={m.name}
              className="hidden flex-col px-3 py-1 text-muted-foreground/70 md:flex"
              aria-label={`${m.name}, ${m.year}: coming later`}
            >
              <span className="text-xs tracking-wide">{m.year}</span>
              <span className="text-[15px]">{m.name}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 font-sans text-sm text-muted-foreground md:hidden">
          Coming later: {LATER.map((m) => `${m.name} (${m.year})`).join(", ")}.
        </p>
      </nav>

      {view === "mcculloch-pitts" && (
        <div role="tabpanel" id="nn-panel-mcculloch-pitts" aria-labelledby="nn-tab-mcculloch-pitts">
          <McCullochPitts onNext={() => choose("perceptron")} />
        </div>
      )}
      {view === "perceptron" && (
        <div role="tabpanel" id="nn-panel-perceptron" aria-labelledby="nn-tab-perceptron">
          <Perceptron />
        </div>
      )}
    </div>
  );
}
