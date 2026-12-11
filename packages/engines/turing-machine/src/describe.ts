import { BLANK, type Op } from "./model";

/** An operation as an instruction: "print 0", "move right". */
export function opInstruction(op: Op): string {
  if (op.kind === "print") return `print ${op.symbol === BLANK ? "a blank" : op.symbol}`;
  if (op.kind === "erase") return "erase";
  return op.dir === "L" ? "move left" : op.dir === "R" ? "move right" : "stay";
}

/** Operations as done: "printed 0, moved right". */
export function opsDone(ops: Op[]): string {
  if (!ops.length) return "did nothing";
  return ops
    .map((op) =>
      op.kind === "print"
        ? `printed ${op.symbol}`
        : op.kind === "erase"
          ? "erased"
          : op.dir === "L"
            ? "moved left"
            : op.dir === "R"
              ? "moved right"
              : "stayed put",
    )
    .join(", ");
}
