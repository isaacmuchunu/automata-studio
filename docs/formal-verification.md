# 06 · Formal verification and temporal logic

[Documentation index](README.md) · Previous: [Cellular automata](cellular-automata.md) · [Verification plan](verification-plan.md)

## 1. Model and semantics

A finite Kripke structure consists of states S, nonempty initial set I, transition relation R and atomic-proposition labeling L. A state with no original outgoing edges is a deadlock. For temporal semantics the checker totalizes R by inserting an implicit self-loop at each deadlock, ensuring infinite paths exist. Reachability and deadlock diagnostics retain the original relation's deadlock classification. There are no fairness assumptions. A model satisfies a property iff every initial state satisfies it.

### 1.1 Formula AST contract

The checker accepts JSON trees with op equal to true, false, atom (name), not (arg), and/or/implies (left,right), EX/AX/EF/AF/EG/AG (arg), EU/AU (left,right). For example:

```json
{"op":"AG","arg":{"op":"implies","left":{"op":"atom","name":"request"},"right":{"op":"AF","arg":{"op":"atom","name":"grant"}}}}
```

This asserts that every reachable request state guarantees eventual grant on all paths. Missing labels are false. This is a structured CTL syntax, not a textual temporal-language parser.

## 2. CTL operators

| Operator | Meaning |
|---|---|
| EX p / AX p | Some / all immediate successors satisfy p |
| EF p / AF p | Some / all paths eventually reach p, including the current state |
| EG p / AG p | Some / all infinite paths satisfy p at every position |
| E[p U q] / A[p U q] | Some / all paths reach q with p holding at each earlier position |

Until is strong: q must eventually occur. Nested state formulas are evaluated bottom-up.

## 3. Model-checking algorithms and invariants

Define PreE(X) as states with a successor in X and PreA(X) as states whose every successor lies in X.

### 3.1 Least fixed points

EU(p,q) = μX.(q ∪ (p ∩ PreE(X))). AU uses PreA. Seed the worklist with q. For the existential case, any winning successor can admit a p-state. In the universal case a counter tracks successors not yet winning; admit a p-state only once its counter reaches zero. Membership is monotone and each state enters at most once. EF and AF use p = S.

### 3.2 Greatest fixed points

EG(p) = νX.(p ∩ PreE(X)). Start with p; remove states outside it and recursively remove surviving predecessors that lose their final surviving successor. Remaining states have a successor in the remaining set and therefore an infinite p-path in the finite model. AG(p) = ¬EF(¬p).

### 3.3 Witnesses and counterexamples

BFS constructs finite reachability paths. EG witnesses and AF counterexamples follow successors within a greatest fixed-point set until a state repeats; the result is a lasso. For a failing AU formula, either a finite path reaches a state satisfying neither operand before q, or an infinite path avoids q. The engine returns a certificate for selected top-level operators. Arbitrary nested CTL formulas may require branching proof trees; the satisfaction set is returned without fabricating a single-path explanation.

## 4. Restricted universal LTL patterns

The checker supports G p, F p, GF p and FG p for a propositional operand p. G and F reduce to AG and AF; GF reduces to AG AF. FG fails exactly when a reachable cycle can revisit a ¬p state. A finite path to such a state plus a nonempty return path provides a lasso counterexample. This is not a full LTL checker: arbitrary temporal nesting, LTL until, Büchi translation and fairness constraints remain unimplemented.

## 5. Complexity and limits

With adjacency lists, a CTL fixed-point subformula takes O(|S|+|R|); bottom-up evaluation takes O(|φ|(|S|+|R|)) for the formula tree, with O(|φ||S|+|R|) stored satisfaction sets. Certificate extraction adds graph searches. The restricted FG implementation uses repeated BFS and is less efficient than SCC-based detection on large models. Bounds are 1,000 states, 20,000 explicit transitions and 512 formula nodes with depth ≤64. Checking the finite model is exact within these bounds, but a model is not a proof that an external system is faithfully represented.

## 6. Workbench and example

Open Computation lab → Formal verification. The example has idle, busy, done and fault states, where fault is an original deadlock. AG safe fails via idle → busy → fault; EF grant holds from idle; AF grant fails because the fault branch can stutter forever. The model graph highlights selected certificates, and the textual trace retains full state identifiers. Reachability and original deadlock counts are available independently of property evaluation.

## 7. Validation and future work

The [test suite](../tests/computability.test.js) compares all two-state directed graphs and all assignments of two propositions against an independent bit-mask fixed-point oracle, checks certificate edges and lasso closure, and tests restricted LTL recurrence. Further work includes full LTL, SCC optimization, symbolic representation, fairness, transition-system extraction from programs and machine-checked correctness.

[Engine](../src/engine/verification.js) · [Type contract](../src/engine/verification.d.ts) · [UI](../src/ComputationWorkbench.tsx) · [Roadmap](roadmap.md)
