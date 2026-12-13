# Stoic logic  (slug: stoic-logic)

Draft written by Claude from Brendan's brief ("Stoic logic"); for his review.

## Purpose
Students and teachers of ancient philosophy and of logic: see how the Stoics
(chiefly Chrysippus) did propositional logic, in their own terms.

## Scope
In: arguments in English or symbols; recognising the five indemonstrables;
analysis into indemonstrables with the themata (Bobzien's reconstruction);
truth-table validity with counterexamples; redundant premisses; the argument as
mode, mode-argument and symbols; the test conditional; the ancient debate on
conditionals (Sextus' examples, and Philo against Diodorus over moments); a
Learn tab; share links.
Out (not in this version): Greek text; Chrysippean "conflict" as a semantics;
non-simple assertibles beyond conjunction, disjunction, conditional and
negation (causal, "since", comparative); modal logic; Stoic fallacies (the
Liar, the Sorites); exercises.

## Input and notation
Premisses one per line or separated by ";"; the conclusion on a line starting
"therefore", "so", "hence", "∴" or "⊢". "p → q, p ⊢ q" also works.
- English: "if A, B" / "if A then B"; "not: A", "not A", "it is not the case
  that A"; "both A and B (and C…)", "A and B"; "either A or B (or C…)", "A or B"
  (Stoic, exclusive); "either A or B or both" (inclusive). Anything else is a
  simple assertible; "the first", "the second" are just simple assertibles.
- Symbols: ¬ ~ !, ∧ &, ⊻ ⊕ (exclusive), ∨ | (inclusive), → -> ⊃, brackets.
- "and" and "or" may not be mixed without brackets or both/either.

## Behaviour
- Contradictory: "not: A" for A, and A for "not: A".
- Indemonstrables (either premiss order): 1 A→B, A ⊢ B; 2 A→B, B* ⊢ A*;
  3 ¬(A∧B), A ⊢ B*; 4 A⊻B, A ⊢ B*; 5 A⊻B, A* ⊢ B. Extended (flagged in the
  UI) to any conjunct, and to three or more conjuncts/disjuncts.
- Analysis: premisses as a set; thema 1 (Γ, A ⊢ C gives Γ, C* ⊢ A*); themata
  2–4 as one cut rule, named by whether the second argument reuses premisses of
  the first (2), adds external ones (3), or both (4). Forward chaining first,
  then iterative deepening up to 5 themata, with a step budget.
- Validity: truth tables with Philo's conditional and "exactly one" for ⊻;
  up to 12 simple assertibles.
- Verdicts: indemonstrable, syllogism, valid but unanalysed (incl. one
  premiss), redundant premiss, invalid (with a counterexample), too large.
- Diodorus over moments: false if any moment has a true antecedent and false
  consequent.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| If it is day, it is light; it is day; therefore it is light | first indemonstrable | |
| If not: it is day, it is night; not: it is night; therefore it is day | second indemonstrable | contradictory of a negation |
| p → q, q → r, p ⊢ r | syllogism, third thema | chain |
| If it is day, then if it is day, it is light; it is day; ∴ it is light | syllogism, second thema | premiss reused |
| Chrysippus' dog (three disjuncts) | syllogism: two fifth indemonstrables | |
| p → q, p → ¬q ⊢ ¬p | syllogism using the first thema | |
| p → q, q → r ⊢ p → r | valid, not analysed | no conditional proof |
| it is day and it is light ∴ it is light | valid, not analysed (one premiss) | |
| … ; virtue benefits ; … | redundant | |
| p → q, q ⊢ p | invalid, counterexample p false q true | |

## Edge cases and errors
Parse errors name the line. Missing conclusion, nothing after the conclusion,
empty conclusion, no premisses: each has its own message. More than 6 distinct
premisses or an exhausted search: "valid, not analysed" with a note.

## Saved item
None yet (share links in the URL fragment only).

## Done when
- Engine tests cover every example and edge case
- e2e: load, enter an example, see the expected result, share link reopens
- Works on a phone
