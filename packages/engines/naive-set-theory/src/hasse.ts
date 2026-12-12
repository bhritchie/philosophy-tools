/**
 * Layout for the Hasse diagram of a power set: subsets of {a, b, …} in
 * rows by size, with an edge wherever one subset adds a single member.
 * Coordinates are in a unit box: x and y from 0 to 1, the empty set at
 * the bottom.
 */

export interface HasseNode {
  /** Bitmask of the members it contains. */
  mask: number;
  members: string[];
  x: number;
  y: number;
}

export interface HasseEdge {
  from: number;
  to: number;
}

export interface HasseLayout {
  nodes: HasseNode[];
  edges: HasseEdge[];
}

export function hasse(names: readonly string[]): HasseLayout {
  const n = names.length;
  if (n > 5) throw new RangeError("The diagram shows sets of at most 5 members.");
  const rows: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let mask = 0; mask < 1 << n; mask++) rows[popcount(mask)]?.push(mask);
  const nodes: HasseNode[] = [];
  rows.forEach((row, size) => {
    row.forEach((mask, k) => {
      nodes.push({
        mask,
        members: names.filter((_, i) => mask & (1 << i)),
        x: (k + 1) / (row.length + 1),
        y: n === 0 ? 0.5 : 1 - size / n,
      });
    });
  });
  const edges: HasseEdge[] = [];
  for (const node of nodes) {
    for (let i = 0; i < n; i++) {
      if (!(node.mask & (1 << i))) edges.push({ from: node.mask, to: node.mask | (1 << i) });
    }
  }
  return { nodes, edges };
}

function popcount(x: number): number {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
}
