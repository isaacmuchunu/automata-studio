# 06 · Formal verification: reasoning about every possible future

[Contents](README.md) · Previous: [Cellular automata](cellular-automata.md) · Next: [Neural automata](neural-automata.md)

## 6.1 Testing versus verification

Imagine a controller that receives a request, grants it, and returns to idle. Testing ten successful runs does not establish that an eleventh run cannot enter a fault state. Model checking asks a stronger question: does a specified property hold across every relevant behavior of a formal model?

The distinction matters. A model checker can produce a proof-like result for a finite mathematical model, but that does not establish that the model captures every behavior of the real system.

## 6.2 Kripke structures

We represent a finite system by

$$
K=(S,I,R,L),
$$

where S is a set of states, I a nonempty initial set, $R\subseteq S\times S$ the transition relation, and L labels states with atomic propositions such as safe, request and grant. For temporal logic we assume infinite paths. The checker adds an implicit self-loop to any state with no outgoing edge, while separately reporting the original deadlock.

The model satisfies a state formula $\varphi$ if every initial state satisfies it:

$$
K\models\varphi\iff I\subseteq\mathrm{Sat}(\varphi).
$$

### 6.2.1 Branching time

CTL distinguishes existence of a path (E) from universality over paths (A). X means next, F eventually, G always and U until.

| Formula | Interpretation |
|---|---|
| EX p | Some immediate successor satisfies p |
| AX p | Every immediate successor satisfies p |
| EF p | Some path eventually reaches p |
| AF p | Every path eventually reaches p |
| EG p | Some infinite path stays in p |
| AG p | Every reachable state satisfies p |
| E[p U q] | Some path reaches q, with p true beforehand |
| A[p U q] | Every path reaches q, with p true beforehand |

Eventually includes the present state, and until is strong: its right operand must eventually hold. There are no fairness assumptions.

### Worked example: a request controller

Use the default system with idle, busy, done and fault. From busy the controller may reach either done or fault. The fault state has no original successor, so its totalized path stutters forever.

The property EF grant holds from idle because a successful path exists. AF grant fails because the fault branch never grants. AG safe fails when the fault is reached. The same graph therefore distinguishes possibility from guarantee.

## 6.3 Fixed points as algorithms

Let $\mathrm{Pre}_E(X)$ be the states with at least one successor in X, and $\mathrm{Pre}_A(X)$ the states whose successors all belong to X. Compute existential until as a least fixed point:

$$
\mathrm{Sat}(E[p\,U\,q])=
\mu X.\bigl(Q\cup(P\cap\mathrm{Pre}_E(X))\bigr),
$$

where P and Q are the satisfaction sets of p and q. Start with Q; repeatedly add states satisfying p that can reach a winning successor in one step. The process stops because the state space is finite. For universal until, substitute $\mathrm{Pre}_A$; the implementation counts remaining nonwinning successors.

For existential always, use a greatest fixed point:

$$
\mathrm{Sat}(EG\,p)=
\nu X.\bigl(P\cap\mathrm{Pre}_E(X)\bigr).
$$

Begin with P and remove states that lack a successor within the current set. The survivors can remain in P indefinitely. Universal always follows from the duality

$$
AG\,p\equiv\neg EF\,\neg p.
$$

The predecessor worklists implement these operations in $O(|S|+|R|)$ time per temporal subformula. Bottom-up evaluation of a formula tree therefore has the classical bound $O(|\varphi|(|S|+|R|))$, apart from certificate extraction and implementation constants.

## 6.4 Counterexamples and lassos

A safety violation can often be explained by a finite path to a bad state. A liveness violation may require an infinite execution. In a finite graph, an infinite witness can be represented by a finite prefix followed by a repeating cycle:

$$
s_0s_1\cdots s_{k-1}(s_k\cdots s_m)^\omega.
$$

This representation is called a lasso. The checker returns finite paths or lassos for selected top-level operators. Arbitrary nested CTL formulas may require branching proof trees, so the implementation returns satisfaction sets rather than pretending every violation has a single-path explanation.

## 6.5 Linear-time patterns

The original computation laboratory retains a compact LTL-pattern checker for universal G p, F p, GF p and FG p over propositional p. The v0.7 [full future-time LTL checker](linear-temporal-logic.md) supports nested formulas and [fairness](fairness-and-liveness.md). The first two reduce to AG and AF; GF p means that p occurs infinitely often on every path and reduces to AG AF p. FG p means that eventually p holds forever on every path. Its negation has a reachable cycle that revisits a state satisfying not-p.

The implementation detects such a cycle using repeated reachability searches. It is not a complete LTL checker and does not implement arbitrary temporal nesting, fairness, Büchi translation or symbolic model checking.

## 6.6 Laboratory and further study

Open **Formal verification**, edit the transition-system JSON and choose a CTL formula. Check a safety property, then a progress property, and compare the satisfying state sets and certificate. The graph distinguishes original deadlocks from implicit stutter edges.

**Exercise.** Add a transition from fault back to idle. Does AF grant now hold? Consider a path that always chooses the fault branch. What fairness assumption would be necessary to exclude it?

[Verification engine](../src/engine/verification.js) · [Tests and independent oracle](../tests/computability.test.js) · [Verification plan](verification-plan.md). Model checking is exact for the supported finite model and semantics, within input bounds. Full future-time LTL and symbolic CTL are implemented in the new laboratory. [Lean abstract theorems](mechanized-correctness.md) are checked separately; full implementation correctness remains unproved.
