/**
 * Reading LaTeX written for the begriff or grundgesetze packages back into
 * modern notation, so formulas can be pasted from papers. Prefix commands
 * (\BGnot, \BGquant{…}) govern the rest of their group, as they do on the
 * page; \BGconditional{antecedent}{consequent} takes two groups.
 *
 * Value-ranges are not read: neither package has a sign for them.
 */
export type LatexResult = { ok: true; formula: string; asserted: boolean } | { ok: false; message: string };

const SYMBOLS: Record<string, string> = {
  equiv: "≡",
  neg: "¬",
  lnot: "¬",
  to: "→",
  rightarrow: "→",
  supset: "→",
  wedge: "∧",
  land: "∧",
  vee: "∨",
  lor: "∨",
  leftrightarrow: "↔",
  forall: "∀",
  exists: "∃",
  ne: "≠",
  neq: "≠",
};

const IGNORED = new Set(["left", "right", "displaystyle", "quad", "qquad", "mathrm", "mathit", "BGspace"]);

class Failure extends Error {}

/** Does this look like begriff or grundgesetze LaTeX? */
export function looksLikeLatex(text: string): boolean {
  return /\\(BG|GG)[a-z]/.test(text);
}

export function fromLatex(input: string): LatexResult {
  const text = input
    .split("\n")
    .map((l) => l.replace(/(^|[^\\])%.*$/, "$1"))
    .join(" ")
    .replace(/\\\[|\\\]|\$\$?/g, " ");
  let i = 0;
  let asserted: boolean | undefined;

  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i] as string)) i++;
  };

  const command = (): string => {
    const m = /^\\([A-Za-z]+|.)/.exec(text.slice(i));
    if (!m) throw new Failure("A stray backslash.");
    i += m[0].length;
    return m[1] as string;
  };

  /** A braced group, or a single token, as raw text. */
  const rawGroup = (): string => {
    skipSpace();
    if (text[i] !== "{") {
      if (text[i] === "\\") {
        const start = i;
        command();
        return text.slice(start, i);
      }
      return text[i++] ?? "";
    }
    let depth = 0;
    const start = i;
    for (; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}" && --depth === 0) {
        i++;
        return text.slice(start + 1, i - 1);
      }
    }
    throw new Failure("A brace is never closed.");
  };

  const letterOf = (raw: string): string => {
    const m = /^\s*(?:\\mathfrak\s*\{?\s*([A-Za-z])\s*\}?|([A-Za-z]))\s*$/.exec(raw);
    if (!m) throw new Failure(`Can’t read “${raw}” as a letter.`);
    return (m[1] ?? m[2]) as string;
  };

  /** Convert until the end of the current group or the text. */
  const convert = (): string => {
    let out = "";
    while (i < text.length) {
      const ch = text[i] as string;
      if (ch === "}") break;
      if (ch === "{") {
        out += `(${sub(rawGroup())})`;
        continue;
      }
      if (ch !== "\\") {
        out += ch;
        i++;
        continue;
      }
      const name = command();
      switch (name) {
        case "BGassert":
        case "GGjudge":
        case "GGassert":
          asserted ??= true;
          break;
        case "BGcontent":
        case "GGcontent":
        case "GGhorizontal":
          asserted ??= false;
          break;
        case "BGnot":
        case "GGnot":
        case "GGneg":
          return `${out}¬(${convert()})`;
        case "BGquant":
        case "GGquant":
          return `${out}∀${letterOf(rawGroup())}(${convert()})`;
        case "GGall":
          return `${out}∀${letterOf(rawGroup())}(${convert()})`;
        case "BGconditional":
        case "GGconditional": {
          const antecedent = sub(rawGroup());
          const consequent = sub(rawGroup());
          out += `((${antecedent}) → (${consequent}))`;
          break;
        }
        case "BGterm":
        case "GGterm":
        case "BGstem":
          out += `(${sub(rawGroup())})`;
          break;
        case "BGbracket":
        case "GGbracket":
          out += `(${sub(rawGroup())})`;
          break;
        case "mathfrak":
          out += letterOf(rawGroup());
          break;
        case ",":
        case ";":
        case "!":
        case " ":
          break;
        default:
          if (SYMBOLS[name]) out += ` ${SYMBOLS[name]} `;
          else if (!IGNORED.has(name)) throw new Failure(`The command \\${name} isn’t one this page reads.`);
      }
    }
    return out;
  };

  /** A group's text is converted on its own, with the same rules. */
  const sub = (raw: string): string => {
    const r = fromLatex(raw);
    if (!r.ok) throw new Failure(r.message);
    return r.formula;
  };

  try {
    skipSpace();
    if (i >= text.length) return { ok: false, message: "Paste some LaTeX." };
    const formula = convert().replace(/\s+/g, " ").trim();
    if (i < text.length) throw new Failure("A closing brace has no opening brace.");
    return { ok: true, formula, asserted: asserted ?? true };
  } catch (e) {
    if (e instanceof Failure) return { ok: false, message: e.message };
    throw e;
  }
}
