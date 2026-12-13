/**
 * Truth trees. A tree starts with the premises and the denial of the
 * conclusion, one under another, and grows by rules that break sentences into
 * simpler ones. A path closes when it holds a sentence and its denial. If every
 * path closes, no interpretation makes the premises true and the conclusion
 * false. If a path stays open after every rule has been applied on it, it
 * describes such an interpretation.
 *
 * Trees are immutable: every operation returns a new tree.
 */
import { type Formula, equal, instantiate, isLiteral, key, namesOf, not, rename } from "./formula";

export type Rule =
  | "¬¬"
  | "∧"
  | "¬∨"
  | "¬→"
  | "∨"
  | "¬∧"
  | "→"
  | "↔"
  | "¬↔"
  | "¬∀"
  | "¬∃"
  | "∃"
  | "∀"
  | "=";

export interface TreeNode {
  id: number;
  /** Line number, in the order lines were written. */
  line: number;
  formula: Formula;
  parent: number | undefined;
  children: number[];
  /** How the line got there: given, or by a rule from earlier lines (by id). */
  origin: { kind: "premise" } | { kind: "denial" } | { kind: "rule"; rule: Rule; from: number[] };
  /** The line's rule has been applied on every path through it, so it needs no more attention. */
  checked: boolean;
  /** For a leaf whose path is closed: the ids of the two lines that clash (the same id twice for a ≠ a). */
  closedBy?: [number, number];
}

export interface Tree {
  nodes: TreeNode[];
  premises: Formula[];
  conclusion: Formula | undefined;
  /** Rule applications so far. */
  steps: number;
}

/** What applying a rule to a line would do. */
export type RuleInfo =
  | { kind: "apply"; rule: Rule }
  | { kind: "all"; names: string[]; fresh: string }
  | { kind: "identity" };

export interface Applied {
  tree: Tree;
  /** A plain description of what happened. */
  message: string;
}

const NAMES = "abcdefghijklmnopqrst";

/** Start a tree: premises, then the denial of the conclusion if there is one. */
export function startTree(premises: Formula[], conclusion?: Formula): Tree {
  let tree: Tree = { nodes: [], premises, conclusion, steps: 0 };
  const given: [Formula, TreeNode["origin"]][] = premises.map((p) => [p, { kind: "premise" }]);
  if (conclusion) given.push([not(conclusion), { kind: "denial" }]);
  for (const [formula, origin] of given) {
    const leaf = tree.nodes.length ? tree.nodes.length - 1 : undefined;
    tree = addChain(tree, leaf, [[formula, origin]]);
  }
  return tree;
}

function clone(tree: Tree): Tree {
  return { ...tree, nodes: tree.nodes.map((n) => ({ ...n, children: [...n.children] })) };
}

/** Ids from the root down to this node. */
export function pathTo(tree: Tree, id: number): number[] {
  const path: number[] = [];
  for (let n: number | undefined = id; n !== undefined; n = tree.nodes[n]?.parent) path.unshift(n);
  return path;
}

function pathFormulas(tree: Tree, leaf: number): Formula[] {
  return pathTo(tree, leaf).map((id) => (tree.nodes[id] as TreeNode).formula);
}

export function leaves(tree: Tree, under?: number): number[] {
  if (tree.nodes.length === 0) return [];
  const out: number[] = [];
  const stack = [under ?? 0];
  while (stack.length) {
    const id = stack.pop() as number;
    const node = tree.nodes[id] as TreeNode;
    if (node.children.length === 0) out.push(id);
    else stack.push(...[...node.children].reverse());
  }
  return out;
}

export function isOpenLeaf(tree: Tree, id: number): boolean {
  const n = tree.nodes[id] as TreeNode;
  return n.children.length === 0 && n.closedBy === undefined;
}

export function openLeaves(tree: Tree, under?: number): number[] {
  return leaves(tree, under).filter((id) => isOpenLeaf(tree, id));
}

/** Names on the path to a leaf, in order of first appearance. */
export function namesOnPath(tree: Tree, leaf: number): string[] {
  const names: string[] = [];
  for (const f of pathFormulas(tree, leaf)) namesOf(f, names);
  return names;
}

/** The first name not in use: a, b, …, t, then a1, b1, …. */
export function freshName(used: Iterable<string>): string {
  const taken = new Set(used);
  for (let round = 0; ; round++) {
    for (const ch of NAMES) {
      const n = round === 0 ? ch : `${ch}${round}`;
      if (!taken.has(n)) return n;
    }
  }
}

/** If the newest line closes its path, the pair of lines that clash. */
function findClosure(tree: Tree, leaf: number): [number, number] | undefined {
  const path = pathTo(tree, leaf);
  const newest = tree.nodes[leaf] as TreeNode;
  const f = newest.formula;
  if (f.kind === "not" && f.body.kind === "eq" && f.body.left.name === f.body.right.name) return [leaf, leaf];
  const denial = f.kind === "not" ? key(f.body) : key(not(f));
  for (const id of path) {
    if (id === leaf) continue;
    if (key((tree.nodes[id] as TreeNode).formula) === denial) return [id, leaf];
  }
  return undefined;
}

/** Write lines one under another below a leaf (or as the first lines), closing the path if they clash. */
function addChain(tree: Tree, leaf: number | undefined, lines: [Formula, TreeNode["origin"]][]): Tree {
  let at = leaf;
  for (const [formula, origin] of lines) {
    if (at !== undefined && (tree.nodes[at] as TreeNode).closedBy) break;
    const id = tree.nodes.length;
    const node: TreeNode = { id, line: id + 1, formula, parent: at, children: [], origin, checked: false };
    tree.nodes.push(node);
    if (at !== undefined) (tree.nodes[at] as TreeNode).children.push(id);
    const clash = findClosure(tree, id);
    if (clash) node.closedBy = clash;
    at = id;
  }
  return tree;
}

/** What a sentence's rule produces: one list of lines per branch. Undefined for literals and ∀, which are special. */
function expand(f: Formula): { rule: Rule; branches: Formula[][] } | undefined {
  switch (f.kind) {
    case "and":
      return { rule: "∧", branches: [[f.left, f.right]] };
    case "or":
      return { rule: "∨", branches: [[f.left], [f.right]] };
    case "imp":
      return { rule: "→", branches: [[not(f.left)], [f.right]] };
    case "iff":
      return { rule: "↔", branches: [[f.left, f.right], [not(f.left), not(f.right)]] };
    case "not": {
      const g = f.body;
      switch (g.kind) {
        case "not":
          return { rule: "¬¬", branches: [[g.body]] };
        case "and":
          return { rule: "¬∧", branches: [[not(g.left)], [not(g.right)]] };
        case "or":
          return { rule: "¬∨", branches: [[not(g.left), not(g.right)]] };
        case "imp":
          return { rule: "¬→", branches: [[g.left, not(g.right)]] };
        case "iff":
          return { rule: "¬↔", branches: [[g.left, not(g.right)], [not(g.left), g.right]] };
        case "all":
          return { rule: "¬∀", branches: [[{ kind: "some", v: g.v, body: not(g.body) }]] };
        case "some":
          return { rule: "¬∃", branches: [[{ kind: "all", v: g.v, body: not(g.body) }]] };
        default:
          return undefined;
      }
    }
    default:
      return undefined;
  }
}

/** The rule a line takes, if any is still to be applied (ignoring whether there are open paths below it). */
function ruleOf(f: Formula): Rule | "∀" | "=" | undefined {
  if (f.kind === "all") return "∀";
  if (f.kind === "some") return "∃";
  if (f.kind === "eq" && f.left.name !== f.right.name) return "=";
  return expand(f)?.rule;
}

const BRANCHING = new Set<Rule>(["∨", "¬∧", "→", "↔", "¬↔"]);

/** What clicking a line could do now, or undefined if nothing. */
export function ruleFor(tree: Tree, id: number): RuleInfo | undefined {
  const node = tree.nodes[id];
  if (!node || node.checked) return undefined;
  const below = openLeaves(tree, id);
  if (below.length === 0) return undefined;
  const rule = ruleOf(node.formula);
  if (rule === undefined) return undefined;
  if (rule === "=") return identityAdditions(tree, below, id).length ? { kind: "identity" } : undefined;
  if (rule === "∀") {
    const names: string[] = [];
    for (const leaf of below) for (const n of namesOnPath(tree, leaf)) if (!names.includes(n)) names.push(n);
    return { kind: "all", names, fresh: freshName(names) };
  }
  return { kind: "apply", rule };
}

/** Apply the rule of an unchecked line (not ∀ or =) on every open path through it, and check it off. */
export function applyRule(tree: Tree, id: number): Applied | undefined {
  const info = ruleFor(tree, id);
  if (!info || info.kind !== "apply") return undefined;
  const t = clone(tree);
  const node = t.nodes[id] as TreeNode;
  const below = openLeaves(t, id);
  if (info.rule === "∃") {
    const f = node.formula as { v: string; body: Formula };
    const used = new Set<string>();
    for (const leaf of below) for (const n of namesOnPath(t, leaf)) used.add(n);
    const fresh = freshName(used);
    // A path that already has an instance of this sentence (from an earlier copy of it) needs no new one.
    const needing = below.filter((leaf) => {
      const present = new Set(pathFormulas(t, leaf).map(key));
      return !namesOnPath(t, leaf).some((n) => present.has(key(instantiate(f.body, f.v, n))));
    });
    for (const leaf of needing) addChain(t, leaf, [[instantiate(f.body, f.v, fresh), ruleOrigin("∃", id)]]);
    node.checked = true;
    t.steps++;
    if (needing.length === 0)
      return { tree: t, message: `Line ${node.line} (∃): checked off, since an instance is already on every path through it.` };
    return { tree: t, message: `Line ${node.line} (∃): wrote an instance with the new name ${fresh}.` };
  }
  const { rule, branches } = expand(node.formula) as NonNullable<ReturnType<typeof expand>>;
  for (const leaf of below) {
    if (branches.length === 1) {
      addChain(t, leaf, (branches[0] as Formula[]).map((f) => [f, ruleOrigin(rule, id)]));
    } else {
      for (const branch of branches) {
        // Each branch starts as a new child of the leaf.
        const first = branch[0] as Formula;
        const start = t.nodes.length;
        addChain(t, leaf, [[first, ruleOrigin(rule, id)]]);
        addChain(t, start, branch.slice(1).map((f) => [f, ruleOrigin(rule, id)]));
      }
    }
  }
  node.checked = true;
  t.steps++;
  const how = BRANCHING.has(rule) ? "branched" : "wrote its parts below";
  return { tree: t, message: `Line ${node.line} (${rule}): ${how}${below.length > 1 ? ` on ${below.length} open paths` : ""}.` };
}

function ruleOrigin(rule: Rule, ...from: number[]): TreeNode["origin"] {
  return { kind: "rule", rule, from };
}

/** Instantiate a universal line with a name on every open path through it that lacks that instance. The line stays unchecked. */
export function applyUniversal(tree: Tree, id: number, n: string, onlyLeaf?: number): Applied | undefined {
  const node = tree.nodes[id];
  if (!node || node.formula.kind !== "all") return undefined;
  const instance = instantiate(node.formula.body, node.formula.v, n);
  const t = clone(tree);
  const targets = (onlyLeaf !== undefined ? [onlyLeaf] : openLeaves(t, id)).filter(
    (leaf) => !pathFormulas(t, leaf).some((f) => equal(f, instance)),
  );
  if (targets.length === 0) return undefined;
  for (const leaf of targets) addChain(t, leaf, [[instance, ruleOrigin("∀", id)]]);
  t.steps++;
  return { tree: t, message: `Line ${(tree.nodes[id] as TreeNode).line} (∀): wrote the instance for ${n}.` };
}

interface Addition {
  leaf: number;
  formula: Formula;
  from: [number, number];
}

/** Lines the identity rule would add below the given leaves, from identity line `only` if given. */
function identityAdditions(tree: Tree, leafIds: number[], only?: number): Addition[] {
  const out: Addition[] = [];
  for (const leaf of leafIds) {
    const path = pathTo(tree, leaf);
    const present = new Set(path.map((id) => key((tree.nodes[id] as TreeNode).formula)));
    const seen = new Set<string>();
    for (const eqId of path) {
      if (only !== undefined && eqId !== only) continue;
      const eq = (tree.nodes[eqId] as TreeNode).formula;
      if (eq.kind !== "eq" || eq.left.name === eq.right.name) continue;
      const a = eq.left.name;
      const b = eq.right.name;
      for (const litId of path) {
        if (litId === eqId) continue;
        const lit = (tree.nodes[litId] as TreeNode).formula;
        if (!isLiteral(lit)) continue;
        for (const [from, to] of [
          [a, b],
          [b, a],
        ] as const) {
          if (!namesOf(lit).includes(from)) continue;
          const result = rename(lit, from, to);
          const k = key(result);
          if (present.has(k) || seen.has(k)) continue;
          seen.add(k);
          out.push({ leaf, formula: result, from: [eqId, litId] });
        }
      }
    }
  }
  return out;
}

/** Apply the identity rule from one identity line: substitute in every atomic line (or denial of one) on the paths through it. */
export function applyIdentity(tree: Tree, id: number): Applied | undefined {
  const adds = identityAdditions(tree, openLeaves(tree, id), id);
  if (adds.length === 0) return undefined;
  const t = clone(tree);
  const byLeaf = new Map<number, Addition[]>();
  for (const a of adds) byLeaf.set(a.leaf, [...(byLeaf.get(a.leaf) ?? []), a]);
  for (const [leaf, list] of byLeaf) addChain(t, leaf, list.map((a) => [a.formula, ruleOrigin("=", ...a.from)]));
  t.steps++;
  return { tree: t, message: `Line ${(t.nodes[id] as TreeNode).line} (=): substituted identicals in ${adds.length} line${adds.length > 1 ? "s" : ""}.` };
}

/**
 * The ∀ instance still missing on one open path that is oldest: its age is the
 * later of the ∀ line and the line where the name first appears (a new name,
 * when the path has none, counts as the ∀ line's age).
 */
function missingUniversal(tree: Tree, leaf: number): { id: number; name: string; age: number } | undefined {
  const path = pathTo(tree, leaf);
  const present = new Set(path.map((id) => key((tree.nodes[id] as TreeNode).formula)));
  const introduced = new Map<string, number>();
  for (const id of path) {
    const node = tree.nodes[id] as TreeNode;
    for (const n of namesOf(node.formula)) if (!introduced.has(n)) introduced.set(n, node.line);
  }
  if (introduced.size === 0) introduced.set(freshName([]), 0);
  let best: { id: number; name: string; age: number } | undefined;
  for (const id of path) {
    const node = tree.nodes[id] as TreeNode;
    if (node.formula.kind !== "all") continue;
    const { v, body } = node.formula;
    for (const [n, line] of introduced) {
      if (present.has(key(instantiate(body, v, n)))) continue;
      const age = Math.max(node.line, line);
      if (!best || age < best.age) best = { id, name: n, age };
    }
  }
  return best;
}

/**
 * True when every branch of a branching line would close, either at once or
 * after breaking its sentences down with the truth-functional rules (to a
 * small depth). Used to pick a branching line that ends paths rather than
 * multiplying them.
 */
function closesEveryBranch(tree: Tree, id: number): boolean {
  const branches = (expand((tree.nodes[id] as TreeNode).formula) as NonNullable<ReturnType<typeof expand>>).branches;
  return openLeaves(tree, id).every((leaf) => {
    const present = pathFormulas(tree, leaf).map(key);
    return branches.every((lines) => closesWith(present, lines, 3));
  });
}

function closesWith(present: string[], lines: Formula[], depth: number): boolean {
  const keys = [...present, ...lines.map(key)];
  const set = new Set(keys);
  for (const f of lines) {
    if (f.kind === "not" && f.body.kind === "eq" && f.body.left.name === f.body.right.name) return true;
    if (set.has(f.kind === "not" ? key(f.body) : key(not(f)))) return true;
  }
  if (depth === 0) return false;
  const i = lines.findIndex((f) => expand(f) !== undefined && f.kind !== "some" && !(f.kind === "not" && (f.body.kind === "all" || f.body.kind === "some")));
  if (i < 0) return false;
  const { branches } = expand(lines[i] as Formula) as NonNullable<ReturnType<typeof expand>>;
  const rest = lines.filter((_, j) => j !== i);
  return branches.every((b) => closesWith(keys, [...rest, ...b], depth - 1));
}

/** Unchecked lines on open paths whose rule is in the given group, oldest first. */
function unchecked(tree: Tree, group: (rule: Rule) => boolean): number[] {
  const out: number[] = [];
  for (const node of tree.nodes) {
    if (node.checked) continue;
    const rule = ruleOf(node.formula);
    if (rule === undefined || rule === "∀" || rule === "=" || !group(rule)) continue;
    if (openLeaves(tree, node.id).length) out.push(node.id);
  }
  return out;
}

/** True when no rule has anything left to add on this open path. */
export function isFinished(tree: Tree, leaf: number): boolean {
  if (!isOpenLeaf(tree, leaf)) return false;
  for (const id of pathTo(tree, leaf)) {
    const node = tree.nodes[id] as TreeNode;
    const rule = ruleOf(node.formula);
    if (!node.checked && rule !== undefined && rule !== "∀" && rule !== "=") return false;
  }
  if (identityAdditions(tree, [leaf]).length) return false;
  return missingUniversal(tree, leaf) === undefined;
}

/**
 * One step of the systematic procedure: rules that don't branch, then ∃, then
 * a branching line that closes a branch at once, then identity, then whichever
 * is older of the oldest branching line and the oldest missing ∀ instance.
 * Every rule that can apply on an open path is applied sooner or later, so an
 * open path that never finishes still describes an (infinite) interpretation.
 */
export function nextStep(tree: Tree): Applied | undefined {
  const stacking = unchecked(tree, (r) => !BRANCHING.has(r) && r !== "∃")[0];
  if (stacking !== undefined) return applyRule(tree, stacking);
  const some = unchecked(tree, (r) => r === "∃")[0];
  if (some !== undefined) return applyRule(tree, some);
  const branching = unchecked(tree, (r) => BRANCHING.has(r));
  const closing = branching.find((id) => closesEveryBranch(tree, id));
  if (closing !== undefined) return applyRule(tree, closing);
  const open = openLeaves(tree);
  const adds = identityAdditions(tree, open);
  if (adds.length) {
    const leaf = (adds[0] as Addition).leaf;
    const mine = adds.filter((a) => a.leaf === leaf);
    const t = clone(tree);
    addChain(t, leaf, mine.map((a) => [a.formula, ruleOrigin("=", ...a.from)]));
    t.steps++;
    return { tree: t, message: `Identity: substituted identicals in ${mine.length} line${mine.length > 1 ? "s" : ""}.` };
  }
  let pick: { leaf: number; id: number; name: string; age: number } | undefined;
  for (const leaf of open) {
    const m = missingUniversal(tree, leaf);
    if (m && (!pick || m.age < pick.age)) pick = { leaf, ...m };
  }
  const oldest = branching[0];
  if (oldest !== undefined && (!pick || (tree.nodes[oldest] as TreeNode).line < pick.age)) return applyRule(tree, oldest);
  if (pick) return applyUniversal(tree, pick.id, pick.name, pick.leaf);
  return undefined;
}

export type Status =
  | { kind: "closed" }
  | { kind: "open"; leaf: number }
  | { kind: "growing" };

/** Closed: every path closed. Open: some path is open and finished. Growing: neither yet. */
export function status(tree: Tree): Status {
  const open = openLeaves(tree);
  if (open.length === 0) return { kind: "closed" };
  const done = open.find((leaf) => isFinished(tree, leaf));
  return done === undefined ? { kind: "growing" } : { kind: "open", leaf: done };
}

export const DEFAULT_LIMIT = 150;

/** Run the systematic procedure until the tree closes, a path finishes open, or the step limit is reached. */
export function finish(tree: Tree, limit = DEFAULT_LIMIT): { tree: Tree; status: Status; stoppedAtLimit: boolean } {
  let t = tree;
  for (;;) {
    const s = status(t);
    if (s.kind !== "growing") return { tree: t, status: s, stoppedAtLimit: false };
    if (t.steps >= limit) return { tree: t, status: s, stoppedAtLimit: true };
    const next = nextStep(t);
    // A growing tree always has a next step; guard anyway.
    if (!next) return { tree: t, status: s, stoppedAtLimit: false };
    t = next.tree;
  }
}

/** The formulas on the path to a leaf (for reading off an interpretation). */
export function formulasOnPath(tree: Tree, leaf: number): Formula[] {
  return pathFormulas(tree, leaf);
}
