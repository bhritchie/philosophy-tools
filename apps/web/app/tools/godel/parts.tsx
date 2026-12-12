import { type ReactNode, useMemo, useState } from "react";
import { type Coding, type Position, digitCount } from "@philosophy-tools/engine-godel";
import { Button } from "@philosophy-tools/ui";

export const label = "font-sans text-sm font-semibold text-muted-foreground";
export const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
export const card = "rounded-lg border border-border bg-card p-4";

/** Digits shown in full up to this length; longer numbers are shortened until expanded. */
const SHORT = 64;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** A number of any size: in full when short, otherwise its ends and its length, with a button to see it all. */
export function BigNumber({ value, testId, name }: { value: bigint; testId?: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const digits = useMemo(() => value.toString(), [value]);
  const long = digits.length > SHORT;
  return (
    <div className="space-y-2">
      <div
        className="rounded-md bg-muted px-3 py-2 font-mono text-[15px] break-all"
        data-testid={testId}
        data-digits={digits.length}
        aria-label={long && !open ? `${name}: a number with ${digits.length.toLocaleString("en")} digits` : undefined}
      >
        {long && !open ? (
          <>
            {digits.slice(0, 24)}
            <span className="font-sans text-muted-foreground"> … </span>
            {digits.slice(-24)}
          </>
        ) : (
          digits
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 font-sans text-sm text-muted-foreground">
        <span>
          {digits.length.toLocaleString("en")} {digits.length === 1 ? "digit" : "digits"}
        </span>
        {long && (
          <Button variant="ghost" className="min-h-9 px-2" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? "Shorten" : "Show all digits"}
          </Button>
        )}
        <Button
          variant="ghost"
          className="min-h-9 px-2"
          onClick={async () => setCopied(await copyText(digits))}
          aria-label={`Copy ${name}`}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

/** Long numerals inside a formula, shortened to their ends with their length. */
export function FormulaText({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(/(\d{25,})/);
  return (
    <span className={`font-serif text-lg ${className}`}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <abbr key={i} title={`a numeral with ${part.length} digits`} className="no-underline">
            {part.slice(0, 8)}
            <span className="font-sans text-sm text-muted-foreground">…{part.length} digits…</span>
            {part.slice(-8)}
          </abbr>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}

function small(n: bigint): string {
  const d = digitCount(n);
  return d <= 20 ? n.toString() : `${d} digits`;
}

function Power({ base, exponent }: { base: number | string; exponent: number | string }) {
  return (
    <>
      {base}
      <sup>{exponent}</sup>
    </>
  );
}

/** The symbol-by-symbol table: each position’s symbol, code and (for prime powers) prime and factor. */
export function PositionTable({ positions, coding, caption }: { positions: Position[]; coding: Coding; caption: string }) {
  const primes = coding.packing === "prime-powers";
  const running = useMemo(() => {
    const out: (string | undefined)[] = [];
    let n = 1n;
    for (const p of positions) {
      if (p.prime !== undefined) n *= BigInt(p.prime) ** BigInt(p.code);
      out.push(p.prime === undefined ? undefined : small(n));
    }
    return out;
  }, [positions]);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-sans text-sm" data-testid="gd-positions">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className="py-1.5 pr-3 font-semibold">
              Position
            </th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">
              Symbol
            </th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">
              Code
            </th>
            {primes && (
              <>
                <th scope="col" className="py-1.5 pr-3 font-semibold">
                  Factor
                </th>
                <th scope="col" className="py-1.5 font-semibold">
                  Product so far
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {positions.map((p, i) => (
            <tr key={i} className="border-b border-border">
              <td className="py-1 pr-3 tabular-nums">{i + 1}</td>
              <td className="py-1 pr-3 font-serif text-base">{p.symbol}</td>
              <td className="py-1 pr-3 tabular-nums">{p.code}</td>
              {primes && (
                <>
                  <td className="py-1 pr-3 tabular-nums">
                    <Power base={p.prime ?? ""} exponent={p.code} />
                  </td>
                  <td className="py-1 tabular-nums">{running[i]}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The coding’s table of symbol codes, folded away by default. */
export function CodeTable({ coding }: { coding: Coding }) {
  return (
    <details className="font-sans text-sm">
      <summary className="cursor-pointer font-semibold text-muted-foreground">The table of codes</summary>
      <p className="mt-2 text-muted-foreground">{coding.about}</p>
      <div className="mt-2 flex flex-wrap gap-1.5" data-testid="gd-code-table">
        {coding.table.map((row) => (
          <span key={row.symbol} className="rounded border border-border px-2 py-0.5" title={row.note}>
            <span className="font-serif text-base">{row.symbol}</span> <span className="text-muted-foreground">{row.code}</span>
          </span>
        ))}
      </div>
    </details>
  );
}

export function ErrorText({ children, id, testId }: { children: ReactNode; id?: string; testId?: string }) {
  return (
    <p id={id} className="min-h-5 font-sans text-sm text-destructive" data-testid={testId} role="alert">
      {children}
    </p>
  );
}

export function Superscript({ base, exponent }: { base: number | string; exponent: ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      {base}
      <sup>{exponent}</sup>
    </span>
  );
}
