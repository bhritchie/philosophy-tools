import { useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { ToolHeader } from "~/components/tool-header";
import { Intro } from "./intro";
import { manifest } from "./manifest";
import { AlphabetView, FirstFigure, FourthFigure, SecondFigure, TableView, ThirdFigure } from "./figures";
import { DEFAULT_STATE, type State, VIEWS, type View, formatState, parseState } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const noSubscribe = () => () => {};

export default function Llull() {
  // Everything shown lives in the URL fragment. The server never sees the fragment, so the first render (and
  // hydration) shows the default state.
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const state: State = hydrated ? parseState(location.hash) : DEFAULT_STATE;

  /** Change the state. A new view is a new history entry; changes within a view replace the current one. */
  const update = (next: Partial<State>) => {
    const merged = { ...state, ...next };
    if (next.pair === undefined && "pair" in next) delete merged.pair;
    if (next.chamber === undefined && "chamber" in next) delete merged.chamber;
    navigate(
      { hash: formatState(merged).slice(1) },
      { replace: merged.view === state.view, preventScrollReset: true },
    );
  };

  const chooseView = (view: View) => update({ view });

  return (
    <div>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {VIEWS.map(([v, name], i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`llull-tab-${v}`}
            aria-selected={state.view === v}
            aria-controls={`llull-panel-${v}`}
            tabIndex={state.view === v ? 0 : -1}
            className={
              state.view === v
                ? "-mb-px min-h-11 shrink-0 rounded-t-md border border-b-0 border-border bg-background px-3 font-sans text-[15px] font-semibold sm:px-4"
                : "min-h-11 shrink-0 px-3 font-sans text-[15px] text-muted-foreground hover:text-foreground sm:px-4"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (by === 0) return;
              const next = VIEWS[(i + by + VIEWS.length) % VIEWS.length]?.[0] ?? v;
              chooseView(next);
              document.getElementById(`llull-tab-${next}`)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`llull-panel-${state.view}`} aria-labelledby={`llull-tab-${state.view}`}>
        {state.view === "intro" && (
          <Intro
            onOpen={(view) => {
              chooseView(view);
              document.getElementById(`llull-tab-${view}`)?.scrollIntoView({ block: "start" });
            }}
          />
        )}
        {state.view === "alphabet" && <AlphabetView />}
        {state.view === "first" && <FirstFigure pair={state.pair} onPair={(pair) => update({ pair })} />}
        {state.view === "second" && <SecondFigure />}
        {state.view === "third" && <ThirdFigure pair={state.pair} onPair={(pair) => update({ pair })} />}
        {state.view === "wheel" && (
          <FourthFigure
            middle={state.middle}
            inner={state.inner}
            pos={state.pos}
            onChange={(next) => update(next)}
            onOpenColumn={(column) => update({ view: "table", column, chamber: undefined })}
          />
        )}
        {state.view === "table" && (
          <TableView
            column={state.column}
            chamber={state.chamber}
            onColumn={(column) => update({ column, chamber: undefined })}
            onChamber={(chamber) => update({ chamber })}
          />
        )}
      </div>
    </div>
  );
}
