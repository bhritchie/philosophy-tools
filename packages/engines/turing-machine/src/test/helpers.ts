import { type Machine, Run, notation, preset } from "../index";

export function load(id: string): Machine {
  const p = preset(id);
  if (!p) throw new Error(`no preset ${id}`);
  const r = notation(p.notation).parse(p.source);
  if (!r.machine) throw new Error(`${id}: ${JSON.stringify(r.problems)}`);
  return r.machine;
}

export function runOf(m: Machine, steps = 100_000): Run {
  const run = new Run(m);
  run.runFor(steps);
  return run;
}
