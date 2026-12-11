import { useState } from "react";
import {
  initialState,
  isHalted,
  readSymbol,
  run,
  step,
} from "@philosophy-tools/engine-turing-machine";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const button =
  "rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-900";

export default function TuringMachine() {
  const [machine, setMachine] = useState(initialState);
  const halted = isHalted(machine);
  const cells = Array.from({ length: 9 }, (_, i) => machine.head - 4 + i);

  return (
    <div>
      <ToolHeader tool={manifest} />
      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">
        Placeholder: the two-state busy beaver, starting on a blank tape.
      </p>
      <ol aria-label="Tape around the head" className="flex gap-1 font-mono">
        {cells.map((cell) => (
          <li
            key={cell}
            aria-current={cell === machine.head ? "true" : undefined}
            className={`flex h-10 w-10 items-center justify-center rounded border ${
              cell === machine.head
                ? "border-neutral-900 dark:border-neutral-100"
                : "border-neutral-200 dark:border-neutral-800"
            }`}
          >
            {readSymbol(machine, cell)}
          </li>
        ))}
      </ol>
      <p className="mt-4" role="status" data-testid="tm-status">
        State <strong>{machine.state}</strong>, step {machine.steps}
        {halted ? " (halted)" : ""}
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" className={button} disabled={halted} onClick={() => setMachine((m) => step(m))}>
          Step
        </button>
        <button type="button" className={button} disabled={halted} onClick={() => setMachine((m) => run(m))}>
          Run to halt
        </button>
        <button type="button" className={button} onClick={() => setMachine(initialState())}>
          Reset
        </button>
      </div>
    </div>
  );
}
