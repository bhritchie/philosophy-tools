import { useState } from "react";
import {
  initialState,
  isHalted,
  readSymbol,
  run,
  step,
} from "@philosophy-tools/engine-turing-machine";
import { Button } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

export default function TuringMachine() {
  const [machine, setMachine] = useState(initialState);
  const halted = isHalted(machine);
  const cells = Array.from({ length: 9 }, (_, i) => machine.head - 4 + i);

  return (
    <div>
      <ToolHeader tool={manifest} />
      <p className="mb-5 text-muted-foreground">
        A first sketch: the two-state busy beaver, starting on a blank tape.
      </p>
      <ol aria-label="Tape around the head" className="flex gap-1.5 font-mono">
        {cells.map((cell) => (
          <li
            key={cell}
            aria-current={cell === machine.head ? "true" : undefined}
            className={`flex h-11 w-11 items-center justify-center rounded-md bg-card ${
              cell === machine.head ? "border-2 border-primary" : "border border-border"
            }`}
          >
            {readSymbol(machine, cell)}
          </li>
        ))}
      </ol>
      <p className="mt-4 font-sans text-[15px] text-muted-foreground" role="status" data-testid="tm-status">
        State <strong className="text-foreground">{machine.state}</strong>, step {machine.steps}
        {halted ? " (halted)" : ""}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button disabled={halted} onClick={() => setMachine((m) => step(m))}>
          Step
        </Button>
        <Button variant="outline" disabled={halted} onClick={() => setMachine((m) => run(m))}>
          Run to halt
        </Button>
        <Button variant="ghost" onClick={() => setMachine(initialState())}>
          Reset
        </Button>
      </div>
    </div>
  );
}
