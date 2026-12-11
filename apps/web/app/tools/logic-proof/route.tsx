import { useId, useState } from "react";
import { formatFormula, parseFormula } from "@philosophy-tools/engine-logic-proof";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

export default function LogicProof() {
  const [input, setInput] = useState("");
  const inputId = useId();
  const resultId = useId();
  const result = input.trim() === "" ? null : parseFormula(input);

  return (
    <div>
      <ToolHeader tool={manifest} />
      <label htmlFor={inputId} className="block text-sm font-medium">
        Formula
      </label>
      <input
        id={inputId}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-describedby={resultId}
        aria-invalid={result !== null && !result.ok}
        autoComplete="off"
        spellCheck={false}
        placeholder="(p → q) ↔ (¬q → ¬p)"
        className="mt-1 w-full max-w-xl rounded-md border border-neutral-300 bg-transparent px-3 py-2 font-mono dark:border-neutral-700"
      />
      <p className="mt-1 text-xs text-neutral-500">
        Atoms: p, q, r1… Connectives: ¬ ~ ! · ∧ &amp; · ∨ | · → -&gt; · ↔ &lt;-&gt;
      </p>
      <p id={resultId} role="status" className="mt-4" data-testid="formula-result">
        {result === null
          ? "Type a formula to check it."
          : result.ok
            ? `Well-formed: ${formatFormula(result.formula)}`
            : `Not well-formed: ${result.error} (at character ${result.position + 1})`}
      </p>
    </div>
  );
}
