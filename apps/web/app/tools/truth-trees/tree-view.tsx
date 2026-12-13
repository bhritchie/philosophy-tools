import type { ReactNode } from "react";
import { type Tree, type TreeNode, isFinished, print, ruleFor } from "@philosophy-tools/engine-truth-trees";

function justification(tree: Tree, node: TreeNode): string {
  if (node.origin.kind === "premise") return "premise";
  if (node.origin.kind === "denial") return "denial of conclusion";
  const lines = [...new Set(node.origin.from)].map((id) => tree.nodes[id]?.line).join(", ");
  return `${lines} ${node.origin.rule}`;
}

function describeLine(tree: Tree, node: TreeNode): string {
  const parts = [`Line ${node.line}: ${print(node.formula)}, ${justification(tree, node)}`];
  if (node.checked) parts.push("checked off");
  return parts.join(", ");
}

/** Two slanted strokes from the end of a line down to the tops of its two branches. */
function Fork() {
  return (
    <svg className="block h-6 w-full text-muted-foreground" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
      <line x1="50" y1="0" x2="25" y2="24" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      <line x1="50" y1="0" x2="75" y2="24" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

interface Props {
  tree: Tree;
  /** Called when a line whose rule can apply is chosen. Absent: the tree is for reading only. */
  onChoose?: (id: number) => void;
  /** Lines to mark, such as the one whose ∀ instance is being chosen. */
  selected?: number;
  /** Leaf of the open path to highlight. */
  openLeaf?: number;
}

/**
 * A truth tree drawn top-down: each run of lines in a column, and two columns
 * under a fork where a rule branched. Lines with a rule left to apply are
 * buttons; closed paths end in ×, finished open paths in ○.
 */
export function TreeView({ tree, onChoose, selected, openLeaf }: Props) {
  if (tree.nodes.length === 0) return null;
  const onOpenPath = new Set<number>();
  if (openLeaf !== undefined) for (let n: number | undefined = openLeaf; n !== undefined; n = tree.nodes[n]?.parent) onOpenPath.add(n);

  function line(node: TreeNode): ReactNode {
    const can = onChoose !== undefined && ruleFor(tree, node.id) !== undefined;
    const lit = onOpenPath.has(node.id);
    const body = (
      <>
        <span className="w-7 shrink-0 text-right font-sans text-xs text-muted-foreground tabular-nums">{node.line}</span>
        <span className={`font-serif text-lg whitespace-nowrap ${node.checked ? "text-muted-foreground" : ""}`}>
          {print(node.formula)}
        </span>
        <span className="w-4 shrink-0 font-sans text-sm text-muted-foreground" aria-hidden="true">
          {node.checked ? "✓" : ""}
        </span>
        {node.checked && <span className="sr-only">(checked off)</span>}
        <span className="font-sans text-xs whitespace-nowrap text-muted-foreground">{justification(tree, node)}</span>
      </>
    );
    const base = `flex items-baseline gap-2 rounded px-1.5 py-0.5 ${lit ? "bg-primary/10" : ""} ${selected === node.id ? "ring-2 ring-primary" : ""}`;
    return can ? (
      <button
        key={node.id}
        type="button"
        className={`${base} text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary`}
        onClick={() => onChoose?.(node.id)}
        aria-label={`${describeLine(tree, node)}. Apply its rule.`}
        data-testid={`tt-line-${node.line}`}
      >
        {body}
      </button>
    ) : (
      <div key={node.id} className={base} data-testid={`tt-line-${node.line}`}>
        {body}
      </div>
    );
  }

  function column(start: number): ReactNode {
    const run: TreeNode[] = [];
    let node = tree.nodes[start] as TreeNode;
    for (;;) {
      run.push(node);
      if (node.children.length !== 1) break;
      node = tree.nodes[node.children[0] as number] as TreeNode;
    }
    const end = node;
    let tail: ReactNode = null;
    if (end.children.length > 1) {
      tail = (
        <div className="w-max">
          <Fork />
          {/* Equal columns, each as wide as the widest branch, so the fork's strokes meet the branches' centres. */}
          <div className="grid w-max gap-4" style={{ gridTemplateColumns: `repeat(${end.children.length}, 1fr)` }}>
            {end.children.map((c) => (
              <div key={c} className="flex flex-col items-center">
                {column(c)}
              </div>
            ))}
          </div>
        </div>
      );
    } else if (end.closedBy) {
      const [a, b] = end.closedBy;
      const by = a === b ? `line ${end.line}` : `lines ${tree.nodes[a]?.line} and ${tree.nodes[b]?.line}`;
      tail = (
        <div className="mt-0.5 font-sans text-xl leading-none text-primary" aria-label={`Path closed by ${by}`} data-testid="tt-closed">
          ×<span className="ml-1 align-middle text-xs text-muted-foreground">{by.replace("lines ", "").replace("line ", "")}</span>
        </div>
      );
    } else if (isFinished(tree, end.id)) {
      tail = (
        <div className="mt-0.5 font-sans text-lg leading-none text-muted-foreground" aria-label="Path open and finished" data-testid="tt-open">
          ○
        </div>
      );
    }
    return (
      <>
        <div className="flex flex-col items-start">
          {run.map(line)}
        </div>
        {tail}
      </>
    );
  }

  return (
    <div className="overflow-x-auto pb-2" data-testid="tt-tree">
      <div className="mx-auto flex w-max min-w-full flex-col items-center py-2">{column(0)}</div>
    </div>
  );
}
