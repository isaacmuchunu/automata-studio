# 11 · Infinite words, Büchi automata and linear temporal logic

[Contents](README.md) · Previous: [Mathematical logic](mathematical-logic.md) · Prerequisite: [Formal verification](formal-verification.md) · Next: [Fairness and liveness](fairness-and-liveness.md)

## 11.1 From a completed word to an ongoing system

A finite automaton judges a word after its last symbol. A scheduler, server or controller may run indefinitely, so there is no last symbol at which to make that decision. Instead, we study infinite sequences of observations. If the state labels are sets of atomic propositions, each execution induces an infinite word over the alphabet of possible label sets.

For example, an idle controller might eventually grant a request and then stay in a served state. Another execution might remain idle forever. We want a precise language in which to express the difference.

## 11.2 Linear temporal logic

LTL evaluates a formula at a position on one infinite execution. Atomic propositions refer to the labels at that position; Boolean connectives combine statements. Temporal operators refer to later positions.

| Syntax | Meaning |
|---|---|
| X p | p holds at the next position |
| F p | p holds at some present or future position |
| G p | p holds at every present and future position |
| p U q | q eventually holds and p holds at each earlier position |
| p R q | q holds until and including the first p, or forever if p never occurs |
| p W q | p holds until q, or p holds forever |

The strong until operator requires its right operand eventually to occur. Weak until does not. Release is the dual of until:

$$
p R q\equiv\neg(\neg p U\neg q).
$$

An infinite trace with no grant satisfies G !grant but violates F grant. By contrast, G (request -> F grant) expresses a response guarantee for every request along that trace.

### 11.2.1 Universal model semantics

A finite transition system satisfies an LTL property when every infinite execution from every initial state satisfies it. A deadlock receives an implicit stutter self-loop, as in [Chapter 6](formal-verification.md). This makes the meaning of next and eventually unambiguous at deadlocks.

## 11.3 Büchi acceptance

A nondeterministic Büchi automaton reads an infinite word. Its accepting set must be visited infinitely often along an accepting run. A generalized Büchi automaton has several accepting sets, each of which must be visited infinitely often. The accepting sets need not all occur at the same position.

Why is this useful? For F grant, a machine can defer the grant obligation, but it must not defer forever. Büchi acceptance rules out exactly that form of infinite postponement.

For an until subformula u = p U q, the generalized acceptance set contains tableau states in which u is not pending, or q holds now. Repeated visits to that set ensure that every indefinitely recurring obligation has a discharge.

### 11.3.1 Standalone automata laboratory

The Büchi automata panel accepts an explicit alphabet, initial states, symbol-labeled edges and a list of acceptance sets. Its emptiness algorithm finds a reachable cyclic SCC meeting every acceptance set. The witness consists of actual transitions and their symbols, giving a finite prefix followed by a nonempty repeating word. Unlike a Kripke system, an automaton dead end is not totalized: a finite run cannot accept an infinite word.

## 11.4 Tableau construction

The checker negates the desired property and pushes negation to atoms. The resulting core syntax includes X, U, R and Boolean connectives. The remaining operators reduce to these. In particular,

$$
p U q\equiv q\ \mathrm{or}\ (p\ \mathrm{and}\ X(p U q)).
$$

The tableau branches between satisfying q now and satisfying p now while deferring the until formula. Release branches according to its dual expansion. Conjunction requires both operands; disjunction requires one alternative. Contradictory literals discard a branch.

Each tableau node records its currently required formulas and its next-position obligations. Its atomic requirements must agree with the system state's label. The engine creates the reachable synchronous product directly instead of constructing the entire property automaton first.

### 11.4.1 Why SCCs are sufficient

Every infinite execution of a finite graph eventually visits some states infinitely often. Those recurring states lie in a strongly connected component (SCC). A generalized Büchi accepting execution exists exactly when a reachable cyclic SCC intersects every accepting set. Within such a component, paths can connect representatives from all acceptance sets and return to the start.

The engine uses iterative Kosaraju SCC construction. It retains discovery parents for a prefix and finds connecting paths inside the chosen SCC for the cycle. This produces a lasso rather than an arbitrary finite prefix.

$$
s_0s_1\cdots s_{k-1}(s_k\cdots s_m)^\omega.
$$

The prefix leads to the recurring cycle; the final displayed state repeats the loop entry. A separate evaluator checks temporal truth on the finite representation, using least fixed points for until and greatest fixed points for release. The evaluator independently checks actual model edges and the loop closure.

## 11.5 Worked laboratory: starvation

Open **Formal methods laboratory**, choose the starvation example and enter F grant. The idle state has a self-loop and a transition to served. The property fails because remaining idle forever is an allowed execution. Play the counterexample: the state and transition highlight changes as the lasso is replayed.

Now try G (grant -> X grant). The served state loops to itself, so this property holds. Try p U q or a nested formula with parentheses and compare the results.

The textual parser supports !, &, |, ->, X, F, G, U, R and W, as well as true and false. Quote a proposition name containing spaces or reserved operator names. Temporal binary operators bind more tightly than conjunction, disjunction and implication; parentheses are recommended for clarity.

## 11.6 Complexity and limits

The product may grow exponentially in formula size. SCC processing itself takes linear time in product vertices and edges; tableau construction is the expensive part. Limits on expansions, product vertices and edges return limit, not a claim that the property holds. The checker covers future-time LTL on finite explicit models; past-time logic, full CTL-star, and proof of the implementation are not included.

**Exercise.** Explain the difference between F G grant and G F grant. Construct a two-state system satisfying the second but not the first.

[Engine](../src/engine/ltl.js) · [Differential tests](../tests/formal-methods.test.js) · [Workbench](../src/FormalMethodsWorkbench.tsx)

Further reading: Gerth, Peled, Vardi and Wolper, [Simple On-the-fly Automatic Verification of Linear Temporal Logic](https://cris.biu.ac.il/en/publications/simple-on-the-fly-automatic-verification-of-linear-temporal-logic/), 1995. This chapter describes the implementation's own tableau and product construction.
