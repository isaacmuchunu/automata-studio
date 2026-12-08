# 16 · Mechanized correctness with Lean 4

[Contents](README.md) · Previous: [Termination analysis](termination-analysis.md) · [Verification plan](verification-plan.md)

## 16.1 What is a machine-checked proof?

A test evaluates a finite collection of inputs. A theorem quantifies over mathematical objects and states a property that must hold for all objects satisfying its hypotheses. A proof assistant checks the argument with a small trusted kernel.

Lean represents propositions as types and proofs as terms inhabiting those types. Tactics help construct proof terms; the kernel checks them. A failed tactic is not a counterexample to the theorem, and a successful build proves only the stated formal propositions.

## 16.2 Executable word semantics

The proof workspace defines run recursively on a word, following the same abstract transition-function idea as Chapter 1. Consider the composition property

$$
\widehat\delta(q,uv)=\widehat\delta(\widehat\delta(q,u),v).
$$

The proof is by induction on u. When u is empty, both sides are identical. If u begins with a, consume that symbol and apply the inductive hypothesis to the remaining suffix, starting from the new state.

Lean formalizes this argument in the theorem run_append. The product theorem establishes that running a product machine on a word gives the pair of runs of its components.

## 16.3 Language preservation under morphisms

A map f between machine state sets preserves transitions when

$$
f(\delta_A(q,a))=\delta_B(f(q),a).
$$

By induction, this commutation extends to entire words. If f also preserves and reflects acceptance, the two initial states recognize the same language. The theorem morphism_language establishes that implication.

This is a useful foundation for minimization and equivalence transformations. It is not a complete proof that the particular minimization implementation computes a stable quotient or that the quotient has minimal cardinality. Those obligations remain.

## 16.4 Ranking termination

If a natural-number sequence strictly decreases at each step, then after n steps its initial value is at least its current value plus n. Formally,

$$
r(n)+n\leq r(0).
$$

Choosing n greater than r(0) contradicts nonnegativity. Lean proves this argument using induction and arithmetic reasoning. The ranking_termination theorem then applies it to a transition relation whose edges decrease a rank.

## 16.5 Reproduce the proof checks

Install [Lean 4](https://lean-lang.org/install/manual/) and its Lake build tool. The repository pins the toolchain, uses no third-party theorem-library dependencies and stores the abstract specification in [proofs/AutomataProofs.lean](../proofs/AutomataProofs.lean).

~~~sh
lake build
~~~

The [proof workflow](../.github/workflows/proofs.yml) builds the library and rejects explicit admitted declarations. Its first attempt failed during configuration because the manifest was absent; the corrected workflow succeeded. Inspect the workflow results for the revision you are studying.

## 16.6 The refinement gap

A theorem about a Lean function does not automatically certify a JavaScript or Rust implementation. The implementation might mishandle validation, overflow, resource limits, Unicode, or its serialization contract. Establishing correspondence requires a verified implementation, extraction, or a refinement proof relating each concrete algorithm to the abstract specification.

The initial proof workspace contains six theorem declarations covering word concatenation, product execution, morphism execution, morphism language preservation, natural descent and ranking termination. It does not yet prove subset construction, Thompson compilation, parser correctness, minimization minimality, BDD operations or LTL tableau correctness. These are explicit future obligations.

**Exercise.** Extend the abstract model with an acceptance predicate and prove that complementing it complements the recognized language over the same alphabet.

[Proof source](../proofs/AutomataProofs.lean) · [Lean CI](https://github.com/isaacmuchunu/automata-studio/actions/workflows/proofs.yml) · [Roadmap](roadmap.md).
