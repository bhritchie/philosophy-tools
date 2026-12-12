# Begriffsschrift  (slug: begriffsschrift)

Proposal: "Begriffsschrift renderer: proposal" (Claude Doc, Dec 2026). This
spec covers its MVP: modern logic to Frege's 1879 notation and back.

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

Out (not in this version): *Grundgesetze* style (horizontal as a function,
value-ranges, the backslash, the definition stroke), editing the diagram
directly, Frege's derivations and substitution tables, the Part III signs,
LaTeX import, choosing between alternative rewrites, function terms such as
f(g(a)).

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
| iff | `↔` `<->` `<=>` `iff`, and `≡` between formulas |
| all | `∀x` `all x` `forall x` `(x)` (optional `.` or `:` after the variable) |
| some | `∃x` `some x` `exists x` `(∃x)` `(Ex)` |
| identity | `a = b` `a ≡ b`; `a ≠ b` `a != b` for its negation (lower-case names only) |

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
5. Spoken reading of the whole judgement and of each node, in Frege's terms
   ("Subcomponent, negation stroke: not b").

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
judgement-stroke setting in the URL fragment: `#f=<base64url(deflate-raw(JSON
{f, j}))>`.

## Done when
- Engine tests cover every example and edge case above (coverage floor 90%).
- e2e: load the page, see Proposition 58, type a formula and see the diagram
  and readings update, see an error with its column, highlight by focus, open
  a share link, copy LaTeX.
- Works on a phone, in light and dark, with the keyboard alone.
