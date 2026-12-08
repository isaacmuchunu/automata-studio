# 14 · Automated reasoning: SAT and integer difference logic

[Contents](README.md) · Previous: [Symbolic checking](symbolic-model-checking.md) · Next: [Termination analysis](termination-analysis.md)

## 14.1 A language for constraints

A propositional variable is either true or false. A literal is a variable or its negation. A clause is a disjunction of literals; conjunctive normal form (CNF) is a conjunction of clauses. Satisfiability asks whether there is an assignment making the entire formula true.

For example, the constraints

$$
(p\ \mathrm{or}\ q)\ \mathrm{and}\ \neg p\ \mathrm{and}\ \neg q
$$

cannot all hold. The final two constraints force both variables false, contradicting the first.

The SAT laboratory encodes this as [[1,2],[-1],[-2]]. The positive integer denotes a variable and its negative denotes the negation. An empty clause is false; an empty conjunction is true.

## 14.2 DPLL

The Davis–Putnam–Logemann–Loveland procedure searches Boolean assignments. Unit propagation first assigns a literal when it is the only remaining way to satisfy a clause. A falsified clause eliminates that branch. If all clauses are satisfied, a model is returned. Otherwise choose an unassigned variable and recursively explore both truth values.

The engine uses deterministic variable ordering and counts its work. It does not implement conflict-driven clause learning (CDCL), watched literals or an independently checkable UNSAT proof format. SAT answers include an assignment; the tests validate the assignment against the original clauses. UNSAT requires complete search without resource pruning.

## 14.3 From Boolean propositions to theories

SAT treats propositions as unrelated Boolean values. Arithmetic constraints can impose relationships between them. Satisfiability modulo theories (SMT) combines Boolean reasoning with the semantics of a background theory.

The implemented fragment is integer difference logic. Its atoms have the form

$$
x-y\leq c,
$$

where c is an integer. The negation is the equivalent integer inequality $y-x\leq -c-1$. The strict-to-nonstrict conversion relies on integrality.

### Worked example

Suppose x must be at most one greater than y, while y must be at least two smaller than x. In the lab's default example, the conjunction is

$$
x-y\leq1,\qquad y-x\leq-2.
$$

Adding the inequalities yields $0\leq-1$, a contradiction.

### 14.3.1 Negative cycles

Represent x-y <= c by an edge from y to x with weight c. Every solution is a potential function satisfying the edge constraints. A negative directed cycle is impossible because summing its inequalities cancels every variable and leaves zero bounded above by a negative number.

Conversely, if no negative cycle exists, shortest-path distances from an implicit zero-cost super-source satisfy every edge constraint. Bellman–Ford relaxations construct these distances or detect inconsistency. Exact integer arithmetic is implemented with BigInt; model values are serialized as decimal strings.

The small lazy theory solver enumerates Boolean assignments with clause pruning, checks the selected signed difference constraints, and returns the first feasible model. This is a complete procedure for the supported finite Boolean combination when the work bound is not exhausted. It is not a general arithmetic, array, bit-vector or quantified SMT solver.

## 14.4 Laboratory and extensions

Try the default unsatisfiable example, then remove one required clause. Inspect the model and manually substitute its values into the inequalities. For SAT, try [[1,2],[-1]] and confirm the satisfying assignment.

**Exercise.** Encode the scheduling constraints that task B starts at least three units after A and that C starts at most five units after B. Add a constraint that makes the set infeasible.

General first-order reasoning beyond the [finite-domain evaluator](mathematical-logic.md), a general SMT backend, SAT-based bounded model checking, clause learning and UNSAT proof certificates are further development directions, not features of this release.

[Boolean solver](../src/engine/reasoning.js) · [Difference solver](../src/engine/theory.js) · [Theory tests](../tests/theory.test.js).
