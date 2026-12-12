import { useState } from "react";
import { type FiniteSet, coordinates, parseSet, product, show } from "@philosophy-tools/engine-naive-set-theory";
import { cn } from "@philosophy-tools/ui";
import { SetPicture, chip } from "./parts";

const S = (text: string): FiniteSet => {
  const r = parseSet(text);
  if (!r.ok || r.value.kind !== "set") throw new Error(`Bad figure set ${text}`);
  return r.value;
};

/** Russell's argument: B, the non-self-members of A, can't be in A. */
export function RussellFigure() {
  return (
    <svg viewBox="0 0 520 230" role="img" aria-label="A set A with members; B, the members of A that are not members of themselves, is a part of A; B itself cannot be a member of A" className="h-auto w-full">
      <ellipse cx={200} cy={115} rx={180} ry={100} className="fill-primary/[0.06] stroke-foreground" strokeWidth={1.6} />
      <text x={44} y={44} className="fill-foreground font-serif text-[20px] italic">A</text>
      <path d="M 120 70 C 180 40, 290 60, 290 115 C 290 175, 160 190, 120 160 C 85 135, 90 85, 120 70 Z" className="fill-primary/20 stroke-primary" strokeWidth={1.6} strokeDasharray="6 4" />
      <text x={150} y={92} className="fill-primary font-serif text-[18px] italic">B</text>
      {[
        [150, 130],
        [200, 115],
        [240, 150],
        [190, 160],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={5} className="fill-primary" />
      ))}
      {[
        [320, 80],
        [330, 150],
        [70, 120],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={5} className="fill-muted-foreground" />
      ))}
      <circle cx={455} cy={115} r={9} className="fill-card stroke-primary" strokeWidth={2} />
      <text x={455} y={121} textAnchor="middle" className="fill-primary font-serif text-[15px] italic">B</text>
      <path d="M 445 112 L 392 112" className="stroke-destructive" strokeWidth={1.6} markerEnd="" />
      <text x={418} y={102} textAnchor="middle" className="fill-destructive font-sans text-[20px]">✕</text>
      <text x={455} y={150} textAnchor="middle" className="fill-muted-foreground font-serif text-[15px]">B ∉ A</text>
    </svg>
  );
}


/** A × B as a grid of buttons; pick one to see the pair as a set. */
export function ProductGrid() {
  const A = S("{1, 2, 3}");
  const B = S("{x, y}");
  const grid = product(A, B);
  const [picked, setPicked] = useState<[number, number]>([1, 0]);
  const chosen = grid[picked[0]]?.[picked[1]] as FiniteSet;
  const coords = coordinates(chosen);
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <table className="border-collapse text-[1.05rem]" aria-label="A × B: pick a pair">
        <thead>
          <tr>
            <th scope="col" className="p-1">
              <span className="sr-only">A</span>
            </th>
            {B.members.map((y) => (
              <th key={show(y)} scope="col" className="p-1 font-normal italic">
                {show(y)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {A.members.map((x, i) => (
            <tr key={show(x)}>
              <th scope="row" className="p-1 pr-3 font-normal">
                {show(x)}
              </th>
              {grid[i]?.map((p, j) => {
                const c = coordinates(p);
                const text = c ? `(${show(c[0])}, ${show(c[1])})` : show(p);
                const on = picked[0] === i && picked[1] === j;
                return (
                  <td key={j} className="p-1">
                    <button
                      type="button"
                      aria-pressed={on}
                      className={cn(chip, "min-w-20 font-serif aria-pressed:bg-primary aria-pressed:text-primary-foreground")}
                      onClick={() => setPicked([i, j])}
                    >
                      {text}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col items-center gap-2" aria-live="polite" data-testid="product-pair">
        {coords && (
          <span className="text-[1.15rem]">
            ({show(coords[0])}, {show(coords[1])}) =
          </span>
        )}
        <SetPicture value={chosen} />
      </div>
    </div>
  );
}

