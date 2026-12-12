# Begriffsschrift  (slug: begriffsschrift)

Proposal: "Begriffsschrift renderer: proposal" (Claude Doc, Dec 2026). This
spec covers its MVP (modern logic to Frege's 1879 notation and back) and
Stage 2 (a structural editor, the *Grundgesetze* style, both notations side by
side, LaTeX import) and Stage 3 (a reader for Part II).

## Purpose
Philosophers and students reading Frege type a formula in modern notation and
see it in the two-dimensional notation of *Begriffsschrift* (1879), with every
stroke tied to the modern formula it expresses. They can export the diagram
for papers, handouts and slides.

## Scope
In: modern first- and second-order formulas in ASCII or Unicode; the 1879
primitives (content and judgement strokes, condition stroke, negation stroke,
concavity with Gothic letters, Latin letters, identity of content ≡); a literal
and a tidied modern reading; a list of the rewrites used; linked highlighting
between diagram and readings; keyboard navigation of the diagram's structure;
SVG, PNG and `begriff` LaTeX export; share links; presets (the nine axioms of
Part II and textbook examples).

Stage 2 adds: a notation choice, 1879 or 1893 (lighter strokes, `=` for
identity, value-ranges written ἐΦ(ε), "if and only if" as an identity of
truth-values); both notations side by side with the differences listed;
structural edits on the selected part (negate, remove negation, generalise,
add a condition, swap conditions, delete, retype the part) from a toolbar or
the keyboard, with undo and redo; `grundgesetze` LaTeX export; reading
`begriff` and `grundgesetze` LaTeX back in.

Stage 3 adds a "Read Part II" view: propositions 1 to 68, each with its page
in the 1879 edition, its diagram, and its derivation stepped through (major
premise, its substitution table, minor premise and its table, conclusion),
plus links to the premises and to the propositions that use it.

Out (not in this version): the backslash, the definition stroke and the
descriptions of *Grundgesetze*, Frege's own derivation layout (colon and
double-colon notation), the Part III signs and propositions 69 to 133, choosing between alternative rewrites, function
terms such as f(g(a)), value-ranges in LaTeX import (neither package has a
sign for them).

## Input and notation
Precedence, loosest first: ↔, →, ∨, ∧, then ¬ and quantifiers. → groups to the
right; ∧ and ∨ to the left. A quantifier takes the narrowest scope (∀x Fx → Gx
is (∀x Fx) → Gx).

| Meaning | Accepted |
| --- | --- |
| not | `¬` `~` `!` `not` |
| and | `∧` `&` `/\` `and` |
| or | `∨` `\|` `\/` `or`, and `v` between formulas |
| if … then | `→` `->` `=>` `⊃` `>` |
| iff | `↔` `<->` `<=>` `iff`, and `=` between formulas |
| all | `∀x` `all x` `forall x` `(x)` (optional `.` or `:` after the variable) |
| some | `∃x` `some x` `exists x` `(∃x)` `(Ex)` |
| identity | `a = b` `a ≡ b`; `a ≠ b` `a != b` for its negation (lower-case names only) |
| identity of content between contents | `A ≡ B` `A == B` between formulas (Frege's proposition 68) |
| value-range (1893) | `{x : Fx}` `{x \| Fx}`, only as a side of an identity |

Letters: a name is a letter followed by optional digits or primes. `Fxy` is F
applied to x and y; `f(c)` and `R(a, b)` are also accepted. A letter standing
alone is a sentence letter (Frege's a, b, c in Part II). A quantifier may bind
a predicate letter (`∀F(Fa → Fb)`).

## Behaviour
1. Parse the modern formula, or report the first error with its column.
2. Lower to Frege's primitives, recording each rewrite:
   A ∧ B ⇒ ¬(A → ¬B); A ∨ B ⇒ ¬A → B; A ↔ B ⇒ (A → B) ∧ (B → A), then the ∧
   rule; ∃x A ⇒ ¬∀x¬A; a ≠ b ⇒ ¬(a ≡ b). Letters bound by a quantifier become
   Gothic; free letters stay Latin (Frege's generality over the whole judgement).
3. Lay out the diagram: the supercomponent (consequent) above, the subcomponent
   (antecedent) below, joined by the condition stroke; nested conditions step
   to the right; contents line up in one column at the ends of the strokes.
4. Read the tree back: literally (→, ¬, ∀, = only) and tidied (recognising
   ¬(A → ¬B) as A ∧ B, ¬∀x¬A as ∃x A, and converse conditions joined by ∧ as
   ↔). "If not A, then B" stays a conditional.
5. In the 1893 notation: identity is drawn `=`; A ↔ B becomes (—A) = (—B),
   each side a bracketed diagram; each value-range takes the next vowel of ε,
   α, η, ι, ο, υ, ω with a smooth breathing. In the 1879 notation a value-range
   is an error that points at it.
6. Edits apply to the tree, then the tidied reading of the new tree replaces
   the formula text (it lowers to the same tree). The edited part stays
   selected and focused. Keys on a selected part: N negate, U remove negation,
   G generalise (over the first free object letter; the toolbar lets you pick
   another), C add a condition with a fresh sentence letter, S swap the
   subcomponents of nested conditions (proposition 8), Delete or Backspace
   remove a stroke and keep what it governs (a component under a condition
   collapses the condition to the other component), Enter or E retype the
   part, Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo. Typing in the formula box is
   one undo step per visit.
7. LaTeX pasted into the formula box, or entered under "Read a formula from
   LaTeX", is read back: prefix commands (`\BGnot`, `\BGquant{…}`) govern the
   rest of their group, `\BGconditional{antecedent}{consequent}`; `\GG…`
   commands switch the notation to 1893.
8. Part II data comes from the "Propositions from Begriffsschrift" section of
   Metamath's set.mm (public domain): statements, pages and the two premises
   of each derivation. Letters are renamed in order of use (a, b, c, d, e, g,
   h), so they may differ from Frege's. 52 to 68 use set.mm's class versions,
   written with names c, d, e, function letters f, g, h and the Gothic 𝔞.
   Tables apply all rows at once; f(Γ) rows replace a function letter; a name
   replaced by a content turns c ≡ d into an identity of content (68 from 57).
   A derivation checks when the major premise's instance is exactly
   "minor instance → proposition". The view opens from `#p=<n>`; the left and right arrow keys move
   to the next and previous proposition.
9. Spoken reading of the whole judgement and of each node, in Frege's terms
   ("Subcomponent, negation stroke: not b"). On screen, "Gothic a" is shown
   as 𝔞 and value-range vowels in Greek; screen readers keep the words.
10. Selection: nothing is selected at first. Clicking or focusing a part
   selects it; it stays outlined (and its reading highlighted) until Escape,
   the clear button, or a new formula. The toolbar shows the selected part in
   Frege's letters and only the edits that apply to it.
11. The translation is shown in three steps, side by side from the md
   breakpoint and stacked on phones: in words, with Frege's primitives (→, ¬,
   ∀ and Gothic letters), and in modern notation. The rewrites behind step 3
   sit behind an info button.
12. Three tabs, in order: "Learn" (the default), "Translate" (`#translate`,
   the older `#write`, or any share link) and "Read" (`#p=<n>`). The Learn tab is a step-by-step course
   (judgement and content strokes, conditions, nested conditions, negation,
   or/and, generality and scope, some, identity of content, Grundgesetze) with
   live diagrams that open in the editor, then further reading (marked
   "coming soon" for now). Formulas in the lesson text are set off. Each example
   shows its modern formula above the diagram, a literal reading below, and,
   where the formula was rewritten into Frege's primitives, the rules used.
   Examples shown together are numbered (i), (ii) so the text never relies on
   left and right. On phones the tabs use short names and never scroll.
13. LaTeX is copied with an icon on the LaTeX field. SVG and PNG downloads are
   hidden for now (the engine still exports SVG).

Limits: none needed; formulas are typed by hand.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| `b → a` | a above, b below, one condition stroke | Frege's order |
| `a ∧ b` | ¬(a → ¬b) | No sign for "and" |
| `a ∨ b` | ¬a → b | No sign for "or" |
| `∃x Fx` | ¬∀𝔵¬F(𝔵) | No existential |
| `∀a f(a) → f(c)` | Proposition 58, concavity over 𝔞 | Axiom |
| `c ≡ d` | content `(c ≡ d)` | Identity of content |
| `∃x(Px ∧ Wx)` | literal ¬∀x¬¬(Px → ¬Wx); tidied ∃x(Px ∧ Wx) | Readings |
| `a → (b → a)` | LaTeX `\BGassert \BGconditional{\BGterm{a}}{\BGconditional{\BGterm{b}}{\BGterm{a}}}` | begriff export |
| `(b → a) → (¬a → ¬b)` | spoken "if (if b, then a), then if not a, then not b" | Accessibility |
| `{x : F(x)} = {y : G(y)}` (1893) | ἐF(ε) = ἀG(α) | Value-ranges |
| `p ↔ q` (1893) | (—p) = (—q) | Truth-values |
| `a = {x : Fx}` (1879) | error at column 5: value-ranges belong to Grundgesetze | Profiles |
| `d → (b → a)`, swap at the root | `b → d → a` | Proposition 8 |
| `c → (b → a)`, delete b | `c → a` | Edits |
| `\BGassert \BGconditional{\BGterm{b}}{\BGterm{a}}` | `b → a`, asserted | LaTeX import |

All 59 derivations in Part II check, and the nine axiom presets match
set.mm's statements up to the names of letters.

Every preset, and every edit at every node of every preset, round-trips
through the text box; every preset's begriff and grundgesetze export reads
back to the same formula.

The nine axioms (propositions 1, 2, 8, 28, 31, 41, 52, 54, 58) are presets;
their formulas follow Frege's letters. Propositions 1 and 2 are checked against
the SEP entry on Frege's logic; the other seven are from standard secondary
presentations and should be checked against a translation of Part II.

## Edge cases and errors
- Empty input: "Type a formula." The last valid diagram stays on screen.
- Any parse error: the message and column, with the last valid diagram kept.
- `F = a`: identity is between lower-case names.
- Unknown characters: named in the error.

## Saved item
Nothing is saved on a server. Share links carry the formula and the
judgement-stroke setting and the notation in the URL fragment:
`#f=<base64url(deflate-raw(JSON {f, j, p}))>`. Links without `p` open in 1879.

## Done when
- Engine tests cover every example and edge case above (coverage floor 90%).
- e2e: load the page, see Proposition 58, type a formula and see the diagram
  and readings update, see an error with its column, highlight by focus, open
  a share link, copy LaTeX; edit from the keyboard with undo; edit from the
  toolbar and retype a part; switch to 1893 and compare; read LaTeX; open
  a Part II proposition from a link, step through its derivation, follow a
  premise, move with the arrow keys, open a proposition in the editor.
- Works on a phone, in light and dark, with the keyboard alone.
