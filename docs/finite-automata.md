# 01 · Finite automata: computation with finite memory

[Contents](README.md) · Previous: [Introduction to automata theory](introduction-to-automata.md) · Next: [Regular languages](regular-languages.md)

If states, transitions, alphabets, acceptance or the five-tuple notation are new to you, complete the six [foundational lessons](introduction-to-automata.md) first. This chapter extends those ideas to nondeterminism, conversion, minimization and language equivalence.

## 1.1 Why state matters

Imagine reading a binary number one digit at a time and deciding whether it contains an even number of ones. You do not need to remember the entire number. You only need to remember whether the count so far is even or odd. This small observation is the essence of a finite automaton: a machine that compresses the relevant history into a finite state.

A **language** is a set of words over an alphabet. If the alphabet is $\Sigma=\{0,1\}$, then $\Sigma^*$ contains every finite binary word, including the empty word $\varepsilon$. The parity language is a subset of this universe:

$$
L=\{w\in\{0,1\}^* : |w|_1\equiv 0\pmod 2\}.
$$

Here $|w|_1$ counts occurrences of the symbol 1. This notation describes the language; a finite automaton gives a computational procedure for recognizing it.

## 1.2 The deterministic finite automaton

A DFA is a five-tuple

$$
M=(Q,\Sigma,\delta,q_0,F),\qquad
\delta:Q\times\Sigma\to Q.
$$

The finite set $Q$ contains the possible memory states, $\Sigma$ the input symbols, $\delta$ the total transition function, $q_0$ the initial state, and $F\subseteq Q$ the accepting states. Totality means that every state-symbol pair has exactly one destination.

For parity, take $Q=\{E,O\}$, start at $E$, and accept only at $E$.

| State | Read 0 | Read 1 |
|---|---|---|
| E | E | O |
| O | O | E |

### Worked example: reading 1011

Starting from E, the successive states are E, O, O, E, O. The final state is O, so the word is rejected. The machine has remembered exactly the information it needed, not the four input symbols.

We extend the transition function to words recursively:

$$
\widehat\delta(q,\varepsilon)=q,\qquad
\widehat\delta(q,wa)=\delta(\widehat\delta(q,w),a).
$$

The recognized language is $L(M)=\{w:\widehat\delta(q_0,w)\in F\}$. The simulator records this entire state sequence. A symbol outside the declared alphabet is reported as invalid input rather than being confused with rejection.

## 1.3 Nondeterminism and epsilon

Suppose we want to recognize binary words ending in 01. A nondeterministic machine can stay in a scanning state and simultaneously guess that a particular 0 is the beginning of the final two-character suffix. A branch that guesses incorrectly dies; the word is accepted if at least one branch succeeds.

An NFA replaces the deterministic function by a set-valued relation,

$$
\delta:Q\times(\Sigma\cup\{\varepsilon\})\to 2^Q.
$$

An epsilon edge changes state without consuming a symbol. Define $\mathrm{cl}(S)$ to be every state reachable from $S$ along zero or more epsilon edges. The implementation uses a visited set, so even a cycle of epsilon transitions terminates.

For an input $a_1\cdots a_n$, the active sets evolve as

$$
S_0=\mathrm{cl}(\{q_0\}),\qquad
S_{i+1}=\mathrm{cl}\left(\bigcup_{q\in S_i}\delta(q,a_{i+1})\right).
$$

An induction on the consumed prefix shows that $S_i$ contains exactly the states reachable after that prefix. The acceptance test is $S_n\cap F\ne\varnothing$.

## 1.4 Determinization: turning alternatives into states

A deterministic machine can simulate the entire set of active NFA states. Its new states are subsets of $Q$. Its initial state is $S_0$ above, and the next-state function is the same closure-and-move operation. The empty subset is a rejecting sink.

A machine with $n$ original states has at most $2^n$ subsets. This does not mean every subset is reachable: breadth-first construction visits only those reachable from the initial subset. Automata Studio caps conversion at 100 states in the editor. Exceeding the cap is a resource outcome, not evidence of rejection.

## 1.5 Minimization and distinguishability

Two states are indistinguishable if every continuation is accepted from both or rejected from both. Formally,

$$
p\sim q\iff
\forall w\in\Sigma^*,\
[\widehat\delta(p,w)\in F]\Leftrightarrow
[\widehat\delta(q,w)\in F].
$$

The reference implementation first removes unreachable states, then partitions the remaining states into accepting and rejecting blocks. It repeatedly splits a block when two members lead to different successor blocks under some symbol. Once no block splits, the quotient is stable under transitions and respects acceptance. This is the minimal reachable DFA.

The algorithm is iterative partition refinement, not Hopcroft's faster refinement algorithm. For comparison of two machines, a breadth-first search through their product finds a pair whose acceptance differs, yielding a shortest distinguishing word. Absence of such a reachable pair proves equivalence. Symbols missing from an operand alphabet lead to an implicit rejecting sink.

## 1.6 Try it yourself

Open the DFA laboratory, set up the parity machine and run the words 11, 1011 and the empty word. Then add an unreachable state, minimize and compare against your original machine. In the NFA laboratory, explore epsilon closure and subset construction.

**Exercise.** Design a machine accepting binary words divisible by three. Hint: the state can represent the remainder modulo three, updated by $r'=(2r+a)\bmod 3$.

## 1.7 Implementation and further reading

The [DFA engine](../src/engine/dfa.js), [NFA engine](../src/engine/nfa.js) and [tests](../tests/dfa.test.js) implement these constructions; the [NFA tests](../tests/nfa.test.js) enumerate small epsilon-NFAs. Unicode code points are atomic input symbols, and null denotes an epsilon edge. The [native chapter](native-engine.md) explains the Rust port. The next chapter asks how to describe regular languages without drawing a graph first.
