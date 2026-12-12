# Syllogistic  (slug: syllogistic)

Proposal: "Aristotelian logic tool: proposed feature set" (Claude Doc, Dec 2026).
This spec covers its first version. Decisions Brendan took on 12 Dec 2026:
the default assumptions are non-empty terms, with the other two verdicts always
shown; the O form is worded by the assumptions ("Not all S are P" on the
medieval reading); both SaP and Aab letters are read, and SaP is printed by
default; the fourth figure is on, with a switch for Aristotle's three figures;
English is standard forms only; the name is "Syllogistic".

## Purpose
Students and teachers of logic check a categorical argument and see why it is
valid or invalid, and how the answer depends on what is assumed about empty
terms. They move between the traditional form and predicate logic.

## Scope
In: arguments of categorical propositions (A, E, I, O) with up to four terms;
three sets of assumptions; figure, mood and medieval name; counterexamples; the
traditional rules; a Venn diagram of the premises and of a counterexample;
printing in words, letters (SaP or Aab) and predicate logic (Unicode, ASCII,
LaTeX); reading monadic predicate logic and recognising categorical
propositions in it; a table of the 24 moods; share links; examples; a Learn
tab (a concise review with examples to open in the checker, and further
reading), which the page opens on (#check opens the checker).

Out (not in this version): the square of opposition and immediate inferences
as a mode, proofs and reduction to the first figure, Euler diagrams, term
negation (non-S), singular and modal propositions, idioms such as "Only S are
P", sorites of more than four terms, a custom set of assumptions.

## Assumptions
| Name | Empty terms | Truth conditions |
| --- | --- | --- |
| Non-empty terms (default) | Not allowed: every term in the argument denotes something | Boolean |
| Modern | Allowed | A: S ⊆ P. E: S ∩ P = ∅. I: S ∩ P ≠ ∅. O: S ⊄ P |
| Medieval | Allowed | Boolean, except A adds "some S exists" and O ("Not all S are P") is also true when S is empty |

## Input and notation
One proposition per line. The conclusion is the line marked with ∴, ⊢, So,
Therefore, Hence or Thus, or else the last line. "Aab, Abc ⊢ Aac" on one line
also works. List numbering ("1.", "-") and a final full stop are ignored.

| Form | Words | Letters (textbook) | Letters (Aristotle) |
| --- | --- | --- | --- |
| A | All/Every/Each S are/is P | SaP | Aps |
| E | No S are/is P | SeP | Eps |
| I | Some S are/is P | SiP | Ips |
| O | Some S are/is not P, Some S aren't P, Not all/every S are/is P | SoP | Ops |

Words split at the last "are"/"is", so "All men who are wise are happy" keeps
the relative clause in the subject. Terms match across lines ignoring case,
an article before a predicate ("is a man"), and number: the head word (the
last word, or the word before who/that/which) is put in the singular by rule
(-s, -es, -ies) or from a short list of irregular plurals (men, people,
children…). Standard form prints terms in the plural ("Every man is mortal"
prints as "All men are mortal"); adjectives stay as written. "All S are not P" is ambiguous: the tool offers "No S are
P" and "Not all S are P" and never guesses.

Predicate logic: one-place predicates (capitals), variables s–z, ¬ ~ ! not,
∧ & ^ and, ∨ | v or, → -> => ⊃ >, ↔ <-> <=> iff, ∀x all x forall x,
∃x some x exists x, and the LaTeX the tool prints. A quantifier takes the
narrowest scope; → groups to the right. Up to four predicate letters.

## Behaviour
- Validity is decided by checking every model: for n terms, every choice of
  which of the 2^n Venn regions are inhabited. Counterexamples are the
  smallest such model, preferring one where something exists.
- The modern verdict names the smallest sets of terms whose non-emptiness
  would make the argument valid ("valid only if there are unicorns").
- The traditional rules (distribution of the middle, illicit major and minor,
  exclusive premises, the two quality rules, and on the modern reading the
  existential fallacy) are explanations; tests check they agree with the model
  search on all 256 mood-figure combinations for every set of assumptions.
- Predicate logic to categorical: a formula matches a categorical proposition
  when they are true in exactly the same models (with S and P non-empty, for
  the non-empty assumptions). Formulas are checked for first-order validity
  over non-empty domains.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| All men are mortal / All Greeks are men / ∴ All Greeks are mortal | Valid on all three; first figure, AAA, Barbara | Barbara |
| All unicorns are horned / All unicorns are horses / ∴ Some horses are horned | Valid (non-empty, medieval), invalid (modern); needs unicorns | Darapti needs its middle term |
| All dogs are mammals / All cats are mammals / ∴ All cats are dogs | Invalid; undistributed middle | |
| Every man is mortal / All Greeks are men / ∴ All Greeks are mortal | Barbara; prints "All men are mortal" | man and men are one term |
| Eab / Abc / ∴ Eac | Celarent | Aristotle's order |
| Each of the 24 moods | Valid with non-empty or medieval assumptions | |
| The 15 moods without subaltern or existential conclusions | Valid on the modern reading; the other 9 need one named term | |
| ¬∃x(Mx ∧ ¬Px) | All M are P | Recognised by meaning |
| ∀x Rxy | Error: relates 2 things | Not monadic |

## Edge cases and errors
Empty input, one line, a conclusion marker on two lines or not on the last,
unreadable lines, ambiguous "All S are not P", and singular propositions each
get a message with its line number. More than four terms: a message and no
verdict. A non-standard argument (two premises sharing no middle term, one or
three premises, four terms) is still checked for validity, with a note saying
why it is not a standard syllogism. Inconsistent premises: the Venn caption
says so.

## Saved item
Nothing is saved. Share links carry the text and the settings in the URL
fragment.

## Done when
- Engine tests cover every example and edge case
- e2e: load, change assumptions, see the verdict change; ambiguity; moods;
  predicate logic; share link
- Works on a phone, in light and dark
