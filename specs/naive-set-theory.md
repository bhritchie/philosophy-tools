# Illustrations to accompany *Halmos' Naive Set Theory*  (slug: naive-set-theory)

## Purpose
A companion to Paul Halmos' *Naive Set Theory* (1960) for students reading it
alone or in a course: one long, scrolling page of diagrams and small
experiments, chapter by chapter, to look at beside the book.

## Scope
In: one section per chapter, numbered and titled as in the book, each with a
short original introduction and a few numbered figures. A table of contents
that jumps to any chapter (a sticky sidebar on wide screens, a sticky
"Chapter" menu on phones) and shows where you are.

Out (not in this version): the book's text, definitions or exercises
(copyrighted; every word and picture here is original), proofs, saved work,
chapters 7–25.

Copyright rule: chapter numbers and titles are facts and can be used; nothing
else may be quoted or closely paraphrased from the book.

## Layout (variant on this branch: points)
Each chapter is a numbered list of points in the book's order: a few bold
words and a sentence on the left, a picture on the right (stacked on
phones). Wide pictures such as step strips go under their point. Each
chapter ends with an "In short" box of two to four lines.

## Stages
1. Mock-up (this PR): chapters 1–6, engine for finite sets and Venn regions.
2. Chapters 7–10: relations as arrow diagrams and grids, functions, families,
   inverses and composites.
3. Chapters 11–14: von Neumann numerals as nested boxes, induction, order.
4. Chapters 15–25: choice, Zorn, well ordering, ordinals (the ω ladder),
   Schröder–Bernstein, countability (Cantor's zigzag and diagonal), cardinals.

## Input and notation
Two small input languages, both in the engine (`packages/engines/naive-set-theory`):

- Sets: `{a, {b, c}, ∅}`. `{}` and `∅` are the empty set; any run of letters,
  digits, `'` or `′` is an atom (urelement, for pictures only). Order and
  repeats are ignored.
- Venn expressions over A, B, C and the universe E: `∪ ∩ − △` and postfix `′`,
  with ASCII `| & - \ ^ '`. Brackets group. One operation may repeat left to
  right (`A ∪ B ∪ C`), but mixing two without brackets is an error.

## Behaviour
- Sets are kept canonical (sorted, no repeats), so equality is extensional.
- Operations: membership, inclusion, union, intersection, difference,
  symmetric difference, power set (≤ 10 members), unordered pair, Kuratowski
  pair and its coordinates, Cartesian product, successor, numerals 0–8.
- Venn: an expression shades a set of regions (bitmasks over A, B, C); two
  circles unless C appears.
- Hasse layout for the power set of up to 5 letters.

## Figures in the mock-up
| Ch. | Figure | Kind |
| --- | --- | --- |
| 1 | 1.1 Belonging and inclusion | static |
| 1 | 1.2 Same members, same set | type two sets, see boxes and a verdict |
| 1 | 1.3 Belonging is not inclusion | computed table |
| 2 | 2.1 Carving out a subset | pick a condition on 1–12 |
| 2 | 2.2 Nothing contains everything | static (Russell) |
| 3 | 3.1 Sets from nothing | nested boxes |
| 3 | 3.2 Pairing | pick two things |
| 4 | 4.1 Regions of a Venn diagram | type an expression |
| 4 | 4.2 Distributive law | step strips |
| 4 | 4.3 Union and intersection of a collection | boxes |
| 5 | 5.1 Difference and complement | diagrams |
| 5 | 5.2 De Morgan | step strips |
| 5 | 5.3 The power set | Hasse diagram, pick a subset |
| 6 | 6.1 Pairs that remember order | Kuratowski boxes |
| 6 | 6.2 A Cartesian product | pick a cell |

## Step strips
When a figure introduces how operations combine (a law, an identity, a
construction), show each side as a step strip: one small diagram per
operation, inner brackets first, the last step emphasised, each with a
plain-words label. Not for every figure; a single result needs one diagram.
(Chosen by Brendan over layered hatching and a step-through animation.)

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| `{a, b, c}` vs `{c, a, b, a}` | same set | extension |
| `∅` vs `{∅}` | differ; witness ∅ on the right | ∅ ≠ {∅} |
| (a, b) | `{{a}, {a, b}}` | Kuratowski |
| (a, a) | `{{a}}` | pair collapses |
| power set of {a, b} | `{∅, {a}, {b}, {a, b}}` | 2ⁿ |
| `A ∩ (B ∪ C)` | regions 3, 5, 7 | |
| `(A ∪ B)′` vs `A′ ∩ B′` | same regions | De Morgan |
| `A ∪ B ∩ C` | error, asks for brackets | ambiguity |

## Edge cases and errors
Unclosed braces or brackets, stray text, unknown set names: the message names
the column, the field is marked invalid, and the Venn diagram keeps its last
good drawing.

## Saved item
None. Nothing is saved.

## Done when
- Engine tests cover every example and edge case
- e2e: load, jump to a chapter, use each interactive figure
- Works on a phone, keyboard usable, light and dark
