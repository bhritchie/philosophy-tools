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
- Editable notations: Turing's m-configuration table, quintuples, quadruples,
  transition grid, and Turing's S.D. or D.N. (read back into a machine).
- Interchange formats: turingmachine.io YAML (also used by the Open Logic
  Project simulator), Morphett's format and the bbchallenge string format, in
  and out.
- Derived views: Turing's standard form, standard description (S.D.) and
  description number (D.N.).
- Runner: step, step back, run, reset, step limit, one-way or two-way tape,
  F-squares and E-squares, the sequence computed so far, complete configurations.
- m-functions (§4): m-configurations with variables, and Turing's skeleton
  tables as a library (`use: turing`).
- Presets (listed under Examples).
- Sharing: the URL fragment carries the machine. Nothing is stored on a server.

Out (later stages): the universal machine, the JFLAP format, state diagram, fast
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

### m-functions (Turing's §4)
- An m-configuration may take arguments: `go(C, α) | | Pα, R | C`. Capital
  letters (any non-Greek name) are m-configuration variables; Greek letters are
  symbol variables. ASCII `alpha`, `beta`, … are accepted for Greek letters.
- A function is identified by name and number of arguments, so `e(C, B, α)`
  and `e(B, α)` are different, as in Turing.
- A Greek letter in the symbol column that is not a variable matches any
  non-blank symbol and binds it for the rest of the row (Turing's `c1`).
- `use: turing` loads Turing's skeleton tables (f, f1, f2, e, e1, pe, pe1, l,
  r, f′, f″, c, c1, ce, re, re1, cr, cp, cp1, cp2, cpe, q, q1, pe2, ce2, ce3,
  e(C), e1(C)). A table's own definition replaces a library one with the
  same name and arity.
- The start is the first row's m-configuration, which must have no variables,
  or `start: <expression>`.
- The machine is expanded by repeated substitution into an ordinary table,
  starting from the start and the table's own plain m-configurations.
  Expansion stops with an error past 2000 m-configurations (substitution need
  not terminate).
- Display: the table as written, followed by the skeleton-table rows it uses,
  with the row that produced the current rule highlighted. Expanded
  m-configurations are shown with labels like 𝔢₁(𝔠𝔢(𝔡𝔬𝔫𝔢, x), 𝔡𝔬𝔫𝔢, x).
- Translations use the expanded table. Turing's table prints the source as
  written; a machine with instance-like names but no source gets them renamed
  m1, m2, ….

### Quintuples
One rule per line: `state symbol write move next`, whitespace-separated.
`_` is the blank, moves are `L`, `R` or `N`. `#` comments. Optional
`start: <state>` and `input: <tape>` headers; otherwise the first rule's state
starts. Two-way tape.

### Transition grid
Header row: `state |` then one column per symbol. Each cell is
`<write><move> <next>` (e.g. `1R B`) or `-` for no rule. `_` is the blank.

### Quadruples
`state symbol action next`, one per line (Post 1947, Davis 1958, Boolos and
Jeffrey). The action is `L`, `R` or a symbol to write (`_` erases); `N` is
accepted for no action. Headers as for quintuples. Printing goes via standard
form: a line that both writes and moves becomes two quadruples through a new
state `<state>.<n>`. `L`, `R`, `N`, `_` and `@` can't be symbols.

### Standard description and description number
Turing's S.D. (`A C D L R N ;`) or D.N. (digits 1 to 7), whitespace ignored,
read back into a machine. m-configurations are named q1, q2, … (q1 starts).
S0 is the blank, S1 is 0 and S2 is 1 by Turing's convention; a `symbols:`
header names S1 onwards (`symbols: 0 1 ə x`), otherwise S3… are called S3….
Optional `input:`, `tape:` and `squares:` headers; the defaults are Turing's
(one-way tape, F/E squares). Printing emits headers only where the machine
differs from those defaults.

### bbchallenge
The busy-beaver community's one-line format, e.g. `1RB1LB_1LA1RZ`: one group
per state A, B, …, three characters per symbol read (digit to write, `L` or
`R`, next state), `0` for the blank, `---` for no rule; a next state with no
group (conventionally `Z`) halts. Printing goes via standard form without
stationary moves; it refuses symbols other than the digits 1 to 9 and more than
25 states. Optional `input:`, `tape:` and `squares:` headers (default two-way,
plain).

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
| `e(done, x)` on `əə1x0x1x` | `əə1_0_1`, ends in 𝔡𝔬𝔫𝔢 | §4 |
| `ce(done, x)` on `əə1x0x1x` | `əə1_0_1_1_0_1`, ends in 𝔡𝔬𝔫𝔢 | §4 |
| `cpe(different, same, x, y)` on `əə1x0x1x1y0y1y` / `əə1x0x1x1y1y1y` | same / different | §4 |
| Every skeleton table | Expands without ambiguity | §4 |
| D.N. `31332531173113353111731113322531111731111335317` | Turing's first example: sequence `0101…` | §5, decoding |
| bbchallenge `1RB1LB_1LA1RZ`, `1RB1RZ_1LB0RC_1LC1LA`, `1RB1LB_1LA0LC_1RZ1LD_1RD0RA` | Halt after 6, 21, 107 steps with 4, 5, 13 ones | busy beaver |
| BB(2) as quadruples | Each write-and-move line becomes two quadruples | Davis |
| Every preset | Parse, print, parse again gives the same machine | round trip |
| Every preset, translated to each notation | Same final tape and state (S.D. and bbchallenge renumber states, so only halting is compared), or the same figures printed for a machine that runs on; bbchallenge refuses non-digit symbols | translation |

## Edge cases and errors
- Syntax errors: message with the line number; the last valid machine stays loaded.
- Unknown next state: allowed (the machine halts on reaching it), with a warning.
- Unreachable states: warning.
- Empty source: "no rules yet"; nothing to run.
- Non-halting machines: Run stops at the step limit with the message above.
- Head falls off the left end of a one-way tape: stops with that error.
- m-functions: an unknown function or wrong number of arguments, a symbol
  where an m-configuration is expected (or the reverse), an unbound symbol
  variable, a repeated variable, a first row with variables and no `start:`,
  or substitution that runs past the limit: error with the line number.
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
