# 12 · Fairness: which infinite executions should count?

[Contents](README.md) · Previous: [Linear temporal logic](linear-temporal-logic.md) · Next: [Symbolic model checking](symbolic-model-checking.md)

## 12.1 Starvation is not always a fault

Consider a scheduler that is able to serve a pending request but repeatedly chooses another action. Without an assumption about scheduling, starvation is a genuine allowed execution. A liveness property can therefore fail even if the scheduler can make progress at every moment.

Fairness restricts the set of executions under consideration. It does not repair a system or insert missing transitions. A result under fairness is conditional on the stated assumptions.

## 12.2 Justice, weak and strong fairness

Justice requires a condition to recur infinitely often:

$$
GF\,p.
$$

Weak action fairness says that an action continuously enabled from some point onward must be executed infinitely often. With state propositions e and a recording enabled and executed:

$$
FG\,e\to GF\,a.
$$

Strong action fairness requires execution infinitely often if the action is enabled infinitely often, even intermittently:

$$
GF\,e\to GF\,a.
$$

Compassion is the same implication between recurrence of two conditions. In the workbench, execution is represented by a state label. If actions are originally edge events, encode them using suitable state splitting or event-recording states before checking. Labeling a state executed without preserving the action semantics would make the model misleading.

### Worked example

The starvation example has idle and served states. Both are labeled enabled, but only served is labeled executed and grant. Idle can loop indefinitely. Check F grant without fairness, then add the justice condition executed. The first check fails; the second holds because the idle-only path is no longer fair.

## 12.3 Reduction to ordinary LTL

Let A be the conjunction of fairness constraints and p the property. We want every execution satisfying A to satisfy p, so we search for a trace satisfying

$$
A\ \mathrm{and}\ \neg p.
$$

The same generalized Büchi product handles both fairness and the negated property. This avoids a separate ad hoc fairness filter on counterexamples. If no accepting SCC exists, there is no violating fair execution within the specified model.

If there are no fair executions at all, every universal fair-path property is vacuously true. The workbench separately tests for the existence of a fair execution by searching for a fair counterexample to false. It reports absence or an inconclusive existence check explicitly.

## 12.4 Exercises

1. Draw a path that enables an action at alternate positions but never executes it. Which fairness assumptions reject it?
2. Add justice for a label that no reachable state contains. Explain why a universal property then holds vacuously.
3. Remove the scheduler's transition to served. Does adding fairness demonstrate that the scheduler is correct?

The new engine supports fairness for LTL. Fairness-aware branching-time CTL is a separate extension; the explicit and symbolic CTL checkers continue to use all paths.

[Implementation](../src/engine/ltl.js) · [Tests](../tests/formal-methods.test.js) · [Verification plan](verification-plan.md).
