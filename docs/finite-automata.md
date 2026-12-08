# 01 · Finite automata

[Documentation index](README.md) · [Architecture](architecture.md) · Next: [Regular languages](regular-languages.md)

## 1. Mathematical model

A complete DFA is a tuple (Q, Σ, δ, q₀, F), with finite state and symbol sets and a total function δ: Q × Σ → Q. An NFA replaces the function by a relation with potentially many targets; ε-NFA additionally permits transitions consuming no input. Acceptance is existential over NFA paths. The engine uses single Unicode code points as symbols and null for an epsilon edge, distinct from the literal character ε.

## 2. Algorithms and invariants

### 2.1 Validation and simulation

Validation checks state references, symbol membership, duplicate edges and DFA totality. DFA simulation records the initial state and one transition per input symbol. A symbol outside the alphabet returns invalid-input rather than rejection. NFA simulation maintains the complete set of states reachable after each consumed prefix.

### 2.2 Epsilon closure and subset construction

Closure is graph reachability along epsilon edges, using a visited set to terminate on cycles. At input position i, the active set equals all states reachable by a path labelled by the first i symbols, ignoring epsilon edges. Moving on a symbol and closing again preserves this invariant.

The equivalent DFA starts at closure({q₀}); each state represents a canonical sorted subset. BFS constructs only reachable subsets; the empty subset is a rejecting sink. A subset accepts when it intersects F. Worst-case state count is 2^|Q|. The UI caps conversion at 100 states and returns no partial result on exhaustion.

### 2.3 Minimization

Remove unreachable states, initialize accepting and rejecting partitions, and repeatedly split blocks according to successor-block signatures. Equivalent states remain together; a stable partition is a right congruence respecting acceptance. The reachable quotient is minimal. This is iterative partition refinement, not an optimized Hopcroft implementation.

### 2.4 Equivalence and counterexamples

Explore the product automaton by BFS, using a rejecting sink for symbols absent from an operand alphabet. A pair with different acceptance is a distinguishing configuration. Parent pointers reconstruct a shortest distinguishing word in symbol count. Exhaustion without a mismatch proves language equivalence for these finite models.

## 3. Workbench usage

The DFA and NFA workbenches support graph editing, initial/accepting states, transition tables, simulation traces, undo/redo, zoom and versioned JSON import/export. The NFA lab exposes epsilon closure and subset mappings and transfers an equivalent machine to the DFA editor after confirmation.

## 4. Validation and limitations

The [DFA tests](../tests/dfa.test.js) enumerate all 64 complete two-state binary DFAs, while the [NFA tests](../tests/nfa.test.js) enumerate 1,024 two-state epsilon-NFAs over one symbol. Finite regression tests do not replace the correctness arguments above. The engine is JavaScript with typed TypeScript contracts. Browser end-to-end testing and the Rust migration remain on the [roadmap](roadmap.md).

## 5. Source map

- [DFA engine](../src/engine/dfa.js) and [contract](../src/engine/dfa.d.ts)
- [NFA engine](../src/engine/nfa.js) and [contract](../src/engine/nfa.d.ts)
- [DFA workspace](../src/main.tsx), [NFA workspace](../src/NfaWorkbench.tsx)
- [Regular language algebra and regex conversion](regular-languages.md)
