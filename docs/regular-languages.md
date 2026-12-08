# Regular language laboratory — design and correctness notes

[Documentation index](README.md) · Previous: [Finite automata](finite-automata.md) · Next: [Context-free computation](context-free.md) · [Architecture](architecture.md)

## Syntax and semantics

The alphabet consists of Unicode code points. The grammar (postfix binds tighter
than concatenation, which binds tighter than union) is:

    union  ::= concat ("|" concat)*
    concat ::= repeat+
    repeat ::= atom ("*" | "+" | "?")*
    atom   ::= literal | "ε" | "∅" | "(" union ")"

Backslash quotes the next code point. Whitespace is literal. Empty source,
empty groups, and empty alternatives are syntax errors; write ε explicitly.
An escaped ε is a literal, whereas unescaped ε denotes the empty word.
Unescaped ∅ denotes the empty language. There are no backreferences,
lookaround, character classes, anchors or JavaScript RegExp dependencies.

For languages X and Y, concatenation is {xy : x ∈ X, y ∈ Y}; X* is the union
of X^k over k ≥ 0; X+ = XX*; X? = X ∪ {ε}.
The parser tracks code-point offsets and emits ordered n-ary AST nodes.

## Thompson compilation

Inductive invariant: each fragment has an entry and an exit. A word labels
a path from entry to exit iff it belongs to the fragment language, ignoring
epsilon edges. Literal, epsilon and empty-language fragments establish the
base cases. Concatenation links fragments serially; union creates epsilon
branches; repetition introduces the necessary bypass and/or feedback edges.
Only the final fragment exit is accepting.

For an AST of n nodes this implementation allocates exactly 2n states and
O(n) edges; compilation itself is linear apart from diagnostic expression
serialization and the final alphabet ordering. The editor caps allocation at
100 states. The event log records cumulative graph sizes after each completed
fragment and can replay the construction prefix.

## Determinization and minimization

The initial DFA state is the epsilon closure of the NFA start. For any subset S
and symbol a, delta_D(S,a) = closure(move(S,a)). A subset is accepting iff
it intersects the NFA final set. Induction on input length proves that the
active NFA set equals the reached DFA subset. BFS generates only reachable
subsets; the empty subset is a rejecting sink. In the worst case 2^n subsets
are reachable. The editor limits determinization to 100 states and emits no
partial DFA on failure. Minimization uses partition refinement, not Hopcroft's
algorithm, and removes unreachable states first.

## Language algebra

The product state (p,q) stores the states reached by both operands on the same
word. Its acceptance predicate is respectively OR, AND, left AND NOT right,
or XOR. This gives union, intersection, difference and symmetric difference
by induction on input length. The default universe is the union of operand
alphabets. An explicit universe must contain all operand symbols.
Missing native transitions lead to an implicit rejecting sink. Complement
first completes the DFA over the selected universe, then flips acceptance.
For operand sizes m and n, at most (m+1)(n+1) product states exist; the
implementation explores reachable pairs and caps them at 100 in the UI.

## GNFA elimination

Fresh source and sink states are introduced. Transition labels are expressions,
parallel labels are unioned, and absent edges denote ∅. Eliminating k updates
each surviving pair by R_ij ← R_ij | R_ik (R_kk)* R_kj.
Invariant: R_ij represents paths from i to j whose internal vertices are
among already-eliminated states. The update partitions paths according to
whether they visit k. At termination the source-to-sink label denotes the
original language. A sparse adjacency map and degree-product ordering reduce
practical blowup, but expression growth can remain exponential.

The implementation bounds input states (32), expanded expression size per
label (4,096 AST nodes), depth, and output parser length (2,048 code points).
A bound breach is an inconclusive conversion, not a language decision.

## Verification

Tests include independent AST denotational evaluation over finite input
offsets, comparison with Thompson simulation, syntax-error cases, exhaustive
two-state complete binary DFA elimination, exhaustive Boolean product
identities for all 4,096 ordered pairs of such DFAs, extended alphabets,
epsilon cycles, and resource-limit behavior. Finite test sets are regression
evidence, not a machine-checked proof of correctness. The invariants above
provide the correctness arguments; no formal verification claim is made.

## Source and verification links

[Regex engine](../src/engine/regex.js) · [Language algebra](../src/engine/language.js) · [Workbench](../src/RegexWorkbench.tsx) · [Regex tests](../tests/regex.test.js) · [Algebra tests](../tests/language.test.js) · [Verification plan](verification-plan.md) · [Roadmap](roadmap.md)
