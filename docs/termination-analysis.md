# 15 · Termination and nontermination certificates

[Contents](README.md) · Previous: [SAT and SMT](sat-and-smt-solving.md) · Next: [Mechanized correctness](mechanized-correctness.md)

## 15.1 Why a running program is not necessarily a terminating program

Recall the halting problem from Chapter 4. A program may terminate after a very large number of steps, repeat a configuration forever, or continue without repeating any full configuration. A bounded simulation alone cannot separate these possibilities in general.

Rather than attempting an impossible universal decider, termination analysis seeks certificates that establish a result for a particular model or class of computations.

## 15.2 Ranking functions

Imagine an algorithm that removes one item from a finite list per iteration. The list length is a natural number, decreases on every iteration, and cannot decrease forever. This is a ranking function.

For a transition relation R, a natural-valued ranking r satisfies

$$
\forall s,t,\qquad R(s,t)\to r(t)<r(s).
$$

If every reachable nonterminal has a successor, terminal states have no outgoing edge, and every reachable transition strictly decreases the rank, every execution reaches a terminal. A starting rank k bounds the number of transitions by k.

The checker traverses reachable states of an explicitly supplied finite graph, verifies the terminal convention and all ranks, and reports offending edges. It does not infer a rank for an arbitrary Turing machine. The Lean theorem in Chapter 16 proves the underlying no-infinite-descent argument for the abstract specification.

### Worked example

The default model is start -> work -> done, with ranks 2, 1 and 0. The certificate establishes termination within two transitions. Add a self-loop to work: a strictly decreasing rank would require $r(\mathrm{work})<r(\mathrm{work})$, which is impossible. The certificate is now rejected, rather than being misreported as a proof of termination.

## 15.3 Nontermination certificates

A finite path that reaches a directed cycle and then repeats it indefinitely is a constructive witness of existential nontermination in a finite transition graph. The checker validates the initial state, every actual edge, the loop entry and final state, and exclusion of specified terminal states.

For nondeterministic systems this only proves that one nonterminating execution exists. It does not prove that all executions diverge. No implicit deadlock stutter is added for this certificate: a deadlock is not a genuine transition loop.

## 15.4 Scope and next steps

Finite graph ranking and cycle checks are exact for their certificate contracts. The Turing interpreter also detects full deterministic configuration recurrence. To reason about infinite-state programs, additional techniques are required: abstract interpretation, invariant synthesis, lexicographic ranking, recurrent sets and refinement arguments connecting the abstraction to the program. These are not implemented by the finite graph checker.

**Exercise.** Given a graph with a terminating branch and a cycle branch, construct a nontermination witness. Explain why no universal natural ranking exists for all its reachable edges.

[Ranking checker](../src/engine/reasoning.js) · [Cycle checker](../src/engine/theory.js) · [Turing machines](turing-machines.md).
