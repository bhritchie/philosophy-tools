import type { NotationId } from "./notations/common";

export interface Preset {
  id: string;
  title: string;
  group: "Turing 1936" | "Textbook" | "Busy beavers";
  notation: NotationId;
  source: string;
  /** One or two sentences shown with the preset. */
  note: string;
}

export const presets: readonly Preset[] = [
  {
    id: "turing-first",
    title: "Turing’s first example",
    group: "Turing 1936",
    notation: "turing",
    note: "Turing’s §3 machine computes the sequence 0 1 0 1 … on alternate squares, forever. It never halts: in Turing’s sense it is circle-free.",
    source: `# Turing 1936, §3: computes 0 1 0 1 0 1 …
b | None | P0, R | c
c | None | R     | e
e | None | P1, R | f
f | None | R     | b
`,
  },
  {
    id: "turing-first-compact",
    title: "Turing’s first example, one m-configuration",
    group: "Turing 1936",
    notation: "turing",
    note: "Turing’s compact version of the same machine, with compound operations. Compare its standard form with the four-m-configuration version.",
    source: `# Turing 1936, §3: the same sequence with one m-configuration
b | None | P0       | b
  | 0    | R, R, P1 | b
  | 1    | R, R, P0 | b
`,
  },
  {
    id: "turing-second",
    title: "Turing’s second example",
    group: "Turing 1936",
    notation: "turing",
    note: "Computes 0 0 1 0 1 1 0 1 1 1 0 1 1 1 1 …, with the ones growing by one each time. The E-squares carry x marks used to count; ə marks the start of the tape.",
    source: `# Turing 1936, §3: computes 001011011101111…
b |      | Pə, R, Pə, R, P0, R, R, P0, L, L | o
o | 1    | R, Px, L, L, L                   | o
  | 0    |                                  | q
q | Any  | R, R                             | q
  | None | P1, L                            | p
p | x    | E, R                             | q
  | ə    | R                                | f
  | None | L, L                             | p
f | Any  | R, R                             | f
  | None | P0, L, L                         | o
`,
  },
  {
    id: "turing-copy",
    title: "Copying marked figures (skeleton tables)",
    group: "Turing 1936",
    notation: "turing",
    note: "Turing’s §4 m-function 𝔠𝔢(𝔅, α) copies every figure marked α to the end of the tape, in order, erasing the marks. The table is one row; the rest comes from Turing’s skeleton tables by substitution.",
    source: `# Turing 1936, §4: copy every figure marked x to the end.
# use: turing loads Turing's skeleton tables (f, e, pe, c, ce, cp, cpe, …).
# Capitals are m-configuration variables; Greek letters are symbols.
use: turing
input: @@1x0x1x

b | | R | ce(done, x)
`,
  },
  {
    id: "turing-compare",
    title: "Comparing marked sequences (skeleton tables)",
    group: "Turing 1936",
    notation: "turing",
    note: "Turing’s §4 m-function 𝔠𝔭𝔢(𝔘, 𝔈, α, β) compares the figures marked α with those marked β, erasing the marks as it goes. It ends in 𝔈 if the sequences are the same and in 𝔘 if they differ. Try changing the input.",
    source: `# Turing 1936, §4: are the figures marked x the same as those marked y?
use: turing
input: @@1x0x1x1y0y1y

b | | R | cpe(different, same, x, y)
`,
  },
  {
    id: "binary-increment",
    title: "Binary increment",
    group: "Textbook",
    notation: "yaml",
    note: "Adds one to a binary number: scan to the right end, then carry leftwards.",
    source: `# Adds 1 to a binary number.
input: '1011'
blank: ' '
start state: right
table:
  right:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    [0, ' ']: {write: 1, L: done}
  done:
`,
  },
  {
    id: "unary-addition",
    title: "Unary addition",
    group: "Textbook",
    notation: "quintuples",
    note: "Adds two numbers written in unary and separated by a blank: 111_11 becomes 11111.",
    source: `# 3 + 2 in unary
input: 111_11
scan  1 1 R scan
scan  _ 1 R end
end   1 1 R end
end   _ _ L erase
erase 1 _ N done
`,
  },
  {
    id: "unary-doubling",
    title: "Unary doubling",
    group: "Textbook",
    notation: "quintuples",
    note: "Doubles a unary number: each 1 is marked x and a y is added at the end, then the marks become 1s.",
    source: `# n ones become 2n ones
input: 111
s   1 x R go
s   y 1 R fy
s   _ _ N done
go  1 1 R go
go  y y R go
go  _ y L ret
ret 1 1 L ret
ret y y L ret
ret x x R s
fy  y 1 R fy
fy  _ _ L fx
fx  1 1 L fx
fx  x 1 L fx
fx  _ _ R done
`,
  },
  {
    id: "palindrome",
    title: "Binary palindromes",
    group: "Textbook",
    notation: "quintuples",
    note: "A decider: halts in accept if the input reads the same both ways, and in reject otherwise.",
    source: `# Decides whether a binary string is a palindrome
input: 10101
start  0 _ R have0
start  1 _ R have1
start  _ _ N accept
have0  0 0 R have0
have0  1 1 R have0
have0  _ _ L match0
have1  0 0 R have1
have1  1 1 R have1
have1  _ _ L match1
match0 0 _ L back
match0 1 1 N reject
match0 _ _ N accept
match1 1 _ L back
match1 0 0 N reject
match1 _ _ N accept
back   0 0 L back
back   1 1 L back
back   _ _ R start
`,
  },
  {
    id: "bb2",
    title: "Busy beaver, 2 states",
    group: "Busy beavers",
    notation: "grid",
    note: "The 2-state champion: halts after 6 steps leaving four 1s, the most any 2-state, 2-symbol machine can.",
    source: `# BB(2): 1RB1LB_1LA1RH
state | _    | 1
A     | 1R B | 1L B
B     | 1L A | 1R H
`,
  },
  {
    id: "bb3",
    title: "Busy beaver, 3 states",
    group: "Busy beavers",
    notation: "grid",
    note: "A 3-state champion for steps: halts after 21 steps, the most any 3-state, 2-symbol machine can run and still halt.",
    source: `# BB(3): 1RB1RH_1LB0RC_1LC1LA
state | _    | 1
A     | 1R B | 1R H
B     | 1L B | _R C
C     | 1L C | 1L A
`,
  },
  {
    id: "bb4",
    title: "Busy beaver, 4 states",
    group: "Busy beavers",
    notation: "grid",
    note: "The 4-state champion (Brady 1983): halts after 107 steps leaving thirteen 1s.",
    source: `# BB(4): 1RB1LB_1LA0LC_1RH1LD_1RD0RA
state | _    | 1
A     | 1R B | 1L B
B     | 1L A | _L C
C     | 1R H | 1L D
D     | 1R D | _R A
`,
  },
];

export const DEFAULT_PRESET = "turing-first";

export function preset(id: string): Preset | undefined {
  return presets.find((p) => p.id === id);
}
