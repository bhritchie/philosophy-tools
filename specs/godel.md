# Gödel numbering  (slug: godel)

Drafted by Claude from the proposal Brendan approved on 2026-12-12
(proposal: https://claude.ai/artifact/AnKSbNu7hD9AWbvfUhjC6i). This is the MVP.

## Purpose
Students and philosophers see how a formula, and then a proof, becomes a single
number and back again, and how that lets a sentence of arithmetic talk about its
own number (the diagonal lemma).

## Scope
In:
- A toy first-order arithmetic language (below) with a parser and a canonical printer.
- Four codings: prime powers with this tool's table; two-digit codes (positional);
  Nagel and Newman's table (1958); Gödel's own table for his system P (1931),
  with its own small grammar.
- Encode a formula; decode a number (or a product of prime powers) back into a
  formula, a term, an ill-formed string or a proof, or say why it is not a code.
- Proofs: a small Hilbert system, every line checked, every line numbered, and
  the proof numbered.
- The diagonal lemma in five steps for any property P(x).
- Learn tab; state in the URL fragment for sharing.

Out (later stages): proof checking as arithmetic, Gödel/Löb/Tarski presets,
the Turing bridge, quines, a full treatment of system P, user-defined codings.

## Input and notation

### Toy arithmetic
Terms: decimal numerals (0, 1, 2, … as primitive terms, so a sentence can
contain the numeral of a large number), variables `x y z` followed by any number
of primes (`x′`, ASCII `'`), `S t`, `t + s`, `t × s` (ASCII `*`), `d(t)`.
`d` is a primitive function symbol for the diagonal function (below).
Formulas: `t = s`, predicate letters `P Q R` (with primes) applied to terms
`P(t, s)`, `¬A` (ASCII `~` `!`), `A ∧ B` (`&`), `A ∨ B` (`|`), `A → B` (`->`),
`A ↔ B` (`<->`), `∀x A` (`Ax`), `∃x A` (`Ex`). Precedence from tightest: ¬ and
quantifiers, ∧, ∨, →, ↔; → groups to the right; × binds tighter than +.

The canonical string (the one that is coded) brackets every binary connective,
`+` and `×`: `(0 = 0 → S0 = S0)`, `S(x + y)`. Spaces are not symbols.

The finite alphabet: `¬ ∧ ∨ → ↔ ∀ ∃ = ( ) , S + × d 0 1 2 3 4 5 6 7 8 9 x y z ′ P Q R`.
A variable such as `x′′` is three symbols.

### Gödel's system P
Signs `0 f ~ ∨ Π ( )` (ASCII `|` for ∨, `P` for Π) and variables `x y z u` with a
type subscript (`x₁`, ASCII `x1`). Signs of type 1: `f…f0` or `f…f` before a
type-1 variable; signs of type n > 1: variables of type n. Formulas: `a(b)` with
a of type n+1 and b of type n; `~(A)`; `(A)∨(B)`; `xΠ(A)`.

## Behaviour

### Codings
| Coding | Symbol codes | Packing |
| --- | --- | --- |
| Prime powers | ¬ 1, ∧ 2, ∨ 3, → 4, ↔ 5, ∀ 6, ∃ 7, = 8, ( 9, ) 10, `,` 11, S 12, + 13, × 14, d 15, digits 0–9 → 16–25, x 26, y 27, z 28, ′ 29, P 30, Q 31, R 32 | 2^c₁ × 3^c₂ × 5^c₃ × … |
| Two-digit codes | the same table plus 9 (¬ 10 … R 41) | the codes written one after another in decimal |
| Nagel and Newman | ~ 1, ∨ 2, ⊃ 3, ∃ 4, = 5, 0 6, s 7, ( 8, ) 9, `,` 10, + 11, × 12; numerical variables x, y, z, x′, … → primes from 13 (13, 17, 19, 23, …); predicate letters P, Q, R, P′, … → their cubes | prime powers |
| Gödel 1931 | 0 1, f 3, ~ 5, ∨ 7, Π 9, ( 11, ) 13; the variable with letter index i and type n → pᵢⁿ, where p₁ = 17, p₂ = 19, … | prime powers |

Nagel and Newman's table has no ∀, ∧, ↔, d or digits other than 0: a formula
using one is refused with a message naming the sign.

### Decoding
Prime powers: divide out 2, 3, 5, … in order; each exponent must be a symbol's
code; a prime that does not divide while the remainder is above 1 is a gap
(not a code). Two-digit: an even number of digits, each pair a code; a `00` pair
separates proof lines. 1 is the empty string. The symbols are then parsed; a
string that parses but is not in canonical form, or does not parse, is reported
as "a string of symbols, not a formula" with the reason; a term is reported as a term.

### Proofs
Axiom schemas: A1 `(A → (B → A))`, A2 `((A → (B → C)) → ((A → B) → (A → C)))`,
A3 `((¬A → ¬B) → (B → A))`, Refl `t = t`. Rule: modus ponens. Each line is
justified automatically (first match). Prime-power proof number:
2^(line 1) × 3^(line 2) × …, shown as its structure and its approximate size
(the number is never built). Two-digit proof number: the lines' numbers joined by `00`.

### Diagonal function and lemma
diag(n) = the number of F(n̄), where F is the formula numbered n and n̄ replaces
the free occurrences of x; diag(n) = 0 if n numbers no formula.
For P(x) (x free, no other free variable):
1. P and its number p.
2. Warm-up: P(p̄) and its number, which is diag(p).
3. B(x) = P(d(x)) and its number b.
4. D = B(b̄) = P(d(b̄)) and its number.
5. diag(b), computed from b alone, equals D's number, so d(b̄) names D and D
   says that its own number has property P. Where the property can be decided
   (presets, and quantifier-free formulas without predicate letters), say
   whether D is true.
Not available in Nagel and Newman's coding or for system P.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| `0 = 0`, Nagel and Newman | 243000000 | 2⁶ × 3⁵ × 5⁶, their worked example |
| `x2(0)`, Gödel 1931 | 2^289 × 3^11 × 5^1 × 7^13, 104 digits | x₂ = 17² |
| `~(x2(0))`, Gödel 1931 | 250 digits | |
| `0 = 0`, prime powers | 2^16 × 3^8 × 5^16 | |
| `0 = 0`, two-digit codes | 251725 | 25 17 25 |
| decode 10 | gap: not divisible by 3 | 2¹ × 3⁰ × 5¹ |
| decode 2^12 × 3^16 | the term S0 | |
| decode 251725 (two-digit) | 0 = 0 | |
| proof of `(0 = 0 → 0 = 0)` | 5 lines: A1, A2, MP, A1, MP | the classic proof |
| diagonal lemma, `∃y x = y + y`, prime powers | diag(b) = ⌜D⌝, D true | every prime-power code is even |

## Edge cases and errors
Empty input: a prompt, no error. Parse errors give the column. Numbers over
100,000 digits are refused. A property with the wrong free variables is refused
with the reason.

## Saved item
None in the MVP. The URL fragment carries the tab, the coding and the inputs.

## Done when
- Engine tests cover every example and edge case
- e2e: encode, decode, a proof and the diagonal lemma
- Works on a phone, in light and dark
