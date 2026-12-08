# 13 · Symbolic model checking and binary decision diagrams

[Contents](README.md) · Previous: [Fairness](fairness-and-liveness.md) · Next: [SAT and SMT](sat-and-smt-solving.md)

## 13.1 Why represent sets symbolically?

A system with n Boolean state variables can have as many as $2^n$ configurations. Explicitly listing them is sometimes wasteful because a large set may be described by a small Boolean formula. Symbolic model checking represents state sets and transition relations by Boolean functions.

The current laboratory begins with an explicit finite model, encodes its state indices as binary variables, and computes CTL operations symbolically. This demonstrates the algorithms but does not yet accept a compact symbolic program whose explicit state space would be too large to enumerate.

## 13.2 Reduced ordered BDDs

A binary decision diagram represents a Boolean function as a directed acyclic graph. Each internal node tests a variable and branches on its Boolean value. Leaves 0 and 1 are false and true.

A reduced ordered BDD fixes a variable order, merges identical nodes and removes a node whose two successors coincide. With the same ordering and reduction rules, equivalent Boolean functions have the same canonical root.

The unique table interns triples (variable, low, high). The Apply algorithm recursively chooses the earliest variable in two operands and combines their low and high cofactors. A memo table avoids recomputing identical subproblems. Negation uses XOR with true. Existential quantification combines the low and high branches with disjunction.

### Worked example

The Boolean expression (a AND b) OR (a AND NOT b) simplifies to a. In the BDD, the branch below a collapses to true when the two possible values of b are combined. The other branch is false. Canonical reduction turns both formulas into the same root.

## 13.3 Symbolic transition relation

Encode current states with bits x and next states with bits y. The transition relation R(x,y) is a Boolean function. For a target set T, existential predecessors are

$$
\mathrm{Pre}_E(T)(x)=\exists y\,[R(x,y)\ \mathrm{and}\ T(y)].
$$

The implementation renames the target set to next-state variables, conjoins it with the transition relation, then existentially abstracts those variables. Universal predecessors follow by complementing existential predecessors of the relative complement. Complements are restricted to valid state indices so unused bit patterns cannot introduce fictional states.

## 13.4 Symbolic fixed points

The CTL algorithms from Chapter 6 carry over directly. For existential eventually,

$$
X_0=\varnothing,\qquad X_{i+1}=P\cup\mathrm{Pre}_E(X_i).
$$

For existential globally, start with the entire valid universe and repeatedly intersect with P and its existential predecessor. Universal operators use universal predecessors. The fixed point is detected by equality of canonical BDD roots instead of comparing enumerated sets.

The workbench displays the root for each subformula, allocated BDD nodes, iteration counts and satisfying states. The allocation count includes intermediate and retained nodes; it is not the size of the final reduced graph.

## 13.5 Practice and engineering limitations

Run the symbolic checker on the default controller and compare with explicit CTL in the computation laboratory. The differential tests compare every directed graph on two states and proposition assignments against the explicit checker. Variable order matters; the current encoding groups current bits before next bits and does not dynamically reorder them. BDDs may grow exponentially, and budget exhaustion is inconclusive.

**Exercise.** Explain why the identity relation is easy to encode with paired current/next bits but can be expensive when all current bits precede all next bits.

[Symbolic engine](../src/engine/reasoning.js) · [Tests](../tests/formal-methods.test.js) · [Architecture](architecture.md).
