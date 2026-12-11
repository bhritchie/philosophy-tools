import { useId, useState } from "react";
import { formatFormula, parseFormula } from "@philosophy-tools/engine-logic-proof";
import { Input } from "@philosophy-tools/ui";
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
      <label htmlFor={inputId} className="block font-sans text-sm font-medium">
        Formula
      </label>
      <Input
        id={inputId}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-describedby={resultId}
        aria-invalid={result !== null && !result.ok}
        autoComplete="off"
        spellCheck={false}
        placeholder="(p → q) ↔ (¬q → ¬p)"
        className="mt-1.5 max-w-xl font-mono text-[17px]"
      />
      <p className="mt-2 font-sans text-[13px] text-muted-foreground">
        Atoms: p, q, r1… Connectives: ¬ ~ ! · ∧ &amp; · ∨ | · → -&gt; · ↔ &lt;-&gt;
      </p>
      <p
        id={resultId}
        role="status"
        className={`mt-4 font-sans text-[15px] ${
          result === null ? "text-muted-foreground" : result.ok ? "text-success" : "text-destructive"
        }`}
        data-testid="formula-result"
      >
        {result === null
          ? "Type a formula to check it."
          : result.ok
            ? `Well-formed: ${formatFormula(result.formula)}`
            : `Not well-formed: ${result.error} (at character ${result.position + 1})`}
      </p>
    </div>
  );
}
