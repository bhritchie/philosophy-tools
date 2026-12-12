/**
 * Turing's skeleton tables (1936, §4), in this tool's Turing-table syntax.
 *
 * Capital letters are m-configuration variables (Turing's German capitals);
 * Greek letters are symbol variables. A Greek letter in the symbol column that
 * is not a parameter (β in c1, γ in cp1) stands for whatever non-blank symbol
 * is scanned, as Turing explains under c1.
 *
 * Checked against the paper's §4 as transcribed at abelard.org, and against
 * Petzold, The Annotated Turing (2008), ch. 9.
 */
export const SKELETON_TABLES = `# Turing 1936, §4: skeleton tables
# f: find the leftmost α; then C, or B if there is none
f(C, B, α)      | ə      | L       | f1(C, B, α)
                | not ə  | L       | f(C, B, α)
f1(C, B, α)     | α      |         | C
                | not α  | R       | f1(C, B, α)
                | None   | R       | f2(C, B, α)
f2(C, B, α)     | α      |         | C
                | not α  | R       | f1(C, B, α)
                | None   | R       | B

# e: erase the first α (then C), or every α (then B)
e(C, B, α)      |        |         | f(e1(C, B, α), B, α)
e1(C, B, α)     |        | E       | C
e(B, α)         |        |         | e(e(B, α), B, α)

# pe: print β at the end of the sequence of figures
pe(C, β)        |        |         | f(pe1(C, β), C, ə)
pe1(C, β)       | Any    | R, R    | pe1(C, β)
                | None   | Pβ      | C

# l, r: move left or right; f′, f″: find α, then move
l(C)            |        | L       | C
r(C)            |        | R       | C
f'(C, B, α)     |        |         | f(l(C), B, α)
f''(C, B, α)    |        |         | f(r(C), B, α)

# c: copy the first symbol marked α to the end
c(C, B, α)      |        |         | f'(c1(C), B, α)
c1(C)           | β      |         | pe(C, β)

# ce: copy and erase the mark; with two arguments, all of them
ce(C, B, α)     |        |         | c(e(C, B, α), B, α)
ce(B, α)        |        |         | ce(ce(B, α), B, α)

# re: replace the first α (or every α) by β
re(C, B, α, β)  |        |         | f(re1(C, B, α, β), B, α)
re1(C, B, α, β) |        | E, Pβ   | C
re(B, α, β)     |        |         | re(re(B, α, β), B, α, β)

# cr: copy and re-mark
cr(C, B, α)     |        |         | c(re(C, B, α, α), B, α)
cr(B, α)        |        |         | cr(cr(B, α), re(B, α, α), α)

# cp: compare the first symbols marked α and β: alike C, unlike U, neither E
cp(C, U, E, α, β) |      |         | f'(cp1(C, U, β), f(U, E, β), α)
cp1(C, U, β)    | γ      |         | f'(cp2(C, U, γ), U, β)
cp2(C, U, γ)    | γ      |         | C
                | not γ  |         | U

# cpe: compare and erase; with four arguments, compare whole sequences
cpe(C, U, E, α, β) |     |         | cp(e(e(C, C, β), C, α), U, E, α, β)
cpe(U, E, α, β) |        |         | cpe(cpe(U, E, α, β), U, E, α, β)

# q: find the end of the tape; q(C, α): the last α
q(C)            | Any    | R       | q(C)
                | None   | R       | q1(C)
q1(C)           | Any    | R       | q(C)
                | None   |         | C
q(C, α)         |        |         | q(q1(C, α))
q1(C, α)        | α      |         | C
                | not α  | L       | q1(C, α)

# pe2: print α then β at the end; ce2, ce3: copy several kinds of marks
pe2(C, α, β)    |        |         | pe(pe(C, β), α)
ce2(B, α, β)    |        |         | ce(ce(B, β), α)
ce3(B, α, β, γ) |        |         | ce(ce2(B, β, γ), α)

# e(C): erase every mark
e(C)            | ə      | R       | e1(C)
                | not ə  | L       | e(C)
e1(C)           | Any    | R, E, R | e1(C)
                | None   |         | C
`;
