# Turing machine  (slug: turing-machine)

Drafted by Claude from the feature proposal Brendan approved on 2026-12-11
(proposal: https://claude.ai/artifact/DYcjtkppVA44oEnbq9qV2g). This is the MVP.

## Purpose
Philosophers and students write, run and compare Turing machines in Turing's own
1936 notation and in the later textbook notations. It shows how the notations
translate into one another, down to Turing's standard description and
description number.

## Scope
In:
- One canonical machine model; every notation is a parser and a printer over it.
- Editable notations: Turing's m-configuration table, quintuples, transition grid.
- Interchange formats: turingmachine.io YAML (also used by the Open Logic
  Project simulator) and Morphett's format, in and out.
- Derived views: Turing's standard form, standard description (S.D.) and
  description number (D.N.).
- Runner: step, step back, run, reset, step limit, one-way or two-way tape,
  F-squares and E-squares, the sequence computed so far, complete configurations.
- Presets (listed under Examples).
- Sharing: the URL fragment carries the machine. Nothing is stored on a server.

Out (later stages): m-functions and skeleton tables, the universal machine,
quadruples, bbchallenge and JFLAP formats, D.N. decoding, state diagram, fast
mode in a Web Worker, space-time diagram, LaTeX/SVG export, multi-tape.

## Input and notation

### Canonical model
- A machine has a start state, an ordered list of rules, an optional initial
  tape, a tape model (`one-way`, Turing's, or `two-way`) and an F/E-square flag.
- A rule has a state, a symbol condition, a sequence of operations and a next state.
- Symbol conditions: a symbol; `None` (the blank); `Any` (any non-blank symbol,
  as in Turing); `not x`; `x or y`; and an empty condition (any symbol, blank
  included).
- Operations: `P<symbol>` (print), `E` (erase), `L`, `R`, and `N` (no move).
- Matching precedence when several rules of a state match: exact symbol (or
  `None`, or a listed alternative) first, then `not x`, then `Any`, then the
  empty condition. Two rules of the same precedence matching the same symbol is
  an error.
- A machine halts when no rule matches. On a one-way tape, moving left from the
  first square stops the machine with an error.

### Turing's m-configuration table (default)
One row per line, four columns separated by `|`:
`m-config | symbol | operations | final m-config`.
- An empty first column continues the previous m-configuration.
- Lines starting with `#` are comments. Optional header lines before the rows:
  `input: <tape>`, `tape: one-way|two-way`, `squares: F/E|plain`.
- The first m-configuration is the start state. Default tape: one-way, F/E on.
- ASCII aliases, always displayed in Turing's notation:
  - m-configuration letters are typed in ASCII and displayed in Fraktur
    (`b` displays as 𝔟). Fraktur input is also accepted.
  - `@` for ə. `None` or `_` for the blank.
- Operations are comma-separated.

### Quintuples
One rule per line: `state symbol write move next`, whitespace-separated.
`_` is the blank, moves are `L`, `R` or `N`. `#` comments. Optional
`start: <state>` and `input: <tape>` headers; otherwise the first rule's state
starts. Two-way tape.

### Transition grid
Header row: `state |` then one column per symbol. Each cell is
`<write><move> <next>` (e.g. `1R B`) or `-` for no rule. `_` is the blank.

### turingmachine.io YAML
Keys `input`, `blank`, `start state`, `table`. A state maps symbols (or lists of
symbols) to `L`, `R`, `{L: next}`, `{R: next}` or `{write: s, L|R: next}`. A
state with no entries halts. Exported machines load on turingmachine.io.

### Morphett
One rule per line: `state symbol new-symbol direction new-state`. `_` blank;
`*` as symbol is a wildcard, as new symbol or new state means "unchanged", as
direction means no move; `l`/`r` directions; `;` comments; a trailing `!`
(breakpoint) is ignored; the start state is `0`; states beginning `halt` halt.

### Translations
- Standard form (Turing §5): every rule becomes lines `q S_j S_k M q'` that print
  exactly one symbol and make one move (`L`, `R` or `N`). Compound operations
  become chains through new m-configurations named `<state>.1`, `<state>.2`, ….
  Erase prints the blank. A condition covering several symbols becomes one line
  per symbol of the alphabet.
- Numbering: q1 is the start state, then states in order of first appearance.
  S0 is the blank, S1 is `0`, S2 is `1`, then other symbols in order of first
  appearance.
- S.D.: `q_i` is `D` followed by i `A`s, `S_j` is `D` followed by j `C`s; lines end with `;`.
- D.N.: A=1, C=2, D=3, L=4, R=5, N=6, ;=7.
- To quintuples and the grid: via standard form. To YAML: via standard form, with
  `N` moves replaced by a right-then-left pair through an extra state. To
  Morphett: via standard form, with the start state renamed `0`.
- A target that can't express a machine says why (e.g. a symbol with a space).

## Behaviour
- One step applies one rule (all of its operations). Stepping by operation
  performs one print, erase or move at a time; the step completes (m-config
  changes, step count increases) after the row's last operation.
- Stepping by row animates rows with several operations, one operation about
  every 180 ms (not under reduced motion). Pressing Step again finishes the row.
- The page always says what comes next ("In 𝔠, scanning None: move right, then
  go to 𝔢.") and what the last step did ("In 𝔟, scanning None: printed 0, moved
  right, and went to 𝔠."). The table marks both rows; the tape marks squares
  the last step wrote, slides the head, and labels it with the next operation.
- Step back restores the previous configuration exactly; mid-row, it returns to
  the start of the row.
- The sequence computed so far: with F/E on, the figures (`0`, `1`) on the
  F-squares (even squares from the start), left to right, skipping squares
  holding other symbols, up to the first blank F-square.
- Complete configuration: the tape with the m-configuration written immediately
  before the scanned square.
- Limits: Run stops at 100,000 steps by default and reports "stopped after N
  steps; the machine may not halt".

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| Turing's first example | Tape after 8 steps `0 1 0 1` on F-squares; sequence `0101` | §3 |
| Turing's first example, standard description | `DADDCRDAA;DAADDRDAAA;DAAADDCCRDAAAA;DAAAADDRDA;` | §5 |
| Turing's first example, description number | `31332531173113353111731113322531111731111335317` | §5 |
| Turing's first example, compact one-m-config version | Same sequence `0101…` | §3 |
| Turing's second example | Sequence begins `001011011101111` | §3 |
| Binary increment on `1011` | `1100`, halts | textbook |
| Unary addition on `111_11` | `11111`, halts | textbook |
| Unary doubling on `111` | `111111`, halts | textbook |
| Palindrome on `10101` / `1011` | accept / reject | textbook |
| BB(2), BB(3), BB(4) | Halt after 6, 21, 107 steps with 4, 5, 13 ones | busy beaver |
| Every preset | Parse, print, parse again gives the same machine | round trip |
| Every preset, translated to each notation | Same tape as the original for 200 steps | translation |

## Edge cases and errors
- Syntax errors: message with the line number; the last valid machine stays loaded.
- Unknown next state: allowed (the machine halts on reaching it), with a warning.
- Unreachable states: warning.
- Empty source: "no rules yet"; nothing to run.
- Non-halting machines: Run stops at the step limit with the message above.
- Head falls off the left end of a one-way tape: stops with that error.
- A format that can't express the machine: the export panel shows the reason
  instead of output.

## Saved item
Not in this version (accounts deferred). Sharing is by URL fragment:
`#m=<deflate-raw, base64url of {notation, source}>`.

## Done when
- Engine tests cover every example and edge case
- e2e: load, run Turing's first example, see `0101`; translate to S.D.; load a
  preset; paste a YAML machine; share link round-trips
- Works on a phone
