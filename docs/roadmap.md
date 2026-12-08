# Implementation roadmap and acceptance criteria

[Documentation index](README.md) · [Architecture](architecture.md) · [Verification plan](verification-plan.md)

## 1. Engineering milestones

| Release | Scope | Evidence / status |
|---|---|---|
| v0.1 | DFA simulation, minimization, equivalence, editor | Implemented; [finite automata](finite-automata.md) |
| v0.2 | ε-NFA, subset construction, conversion | Implemented; [finite automata](finite-automata.md) |
| v0.3 | Regex, Thompson, Boolean algebra, GNFA | Implemented; [regular languages](regular-languages.md) |
| v0.4 | CFG, PDA, Earley/CYK, LL/LR family | Implemented with explicit bounds; [context-free computation](context-free.md) |
| v0.5 | Multi-tape TM, elementary/Life-like CA, CTL and LTL patterns | Implemented as browser development preview; [TM](turing-machines.md), [CA](cellular-automata.md), [verification](formal-verification.md) |
| Future | Neural automata, optimization, native Rust and Tauri | Not implemented |

These are feature milestones, not claims of complete theoretical coverage or production certification.

## 2. Acceptance criteria by laboratory

### 2.1 Finite and regular languages

- Validate explicit automaton and expression contracts.
- Preserve language under conversion/minimization, with counterexamples for inequivalence.
- Test epsilon, empty language, invalid input and bounded conversions.
- Provide graph and construction views; keep algorithms UI independent.

### 2.2 Context-free computation

- Verify fixed-point analysis and normal-form structure.
- Cross-check Earley, CYK and bounded NPDA results where conclusive.
- Validate finite parse witnesses against production relations and terminal yield.
- Report conflicting deterministic tables without selecting arbitrary reductions.

### 2.3 General computation

- Implement single- and multi-tape transitions and sparse signed coordinates.
- Distinguish accepted, rejected, deterministic loop and limit outcomes.
- Provide bounded witness playback and shortlex enumeration.
- Test nondeterministic branches, tape content and limits.

### 2.4 Cellular dynamics

- Support all elementary rules and explicit outer-totalistic rules.
- Guarantee synchronous updates and document finite boundaries.
- Provide seed reproducibility, editable initial conditions, history and recurrence.
- Cross-check the elementary truth table and known 2D patterns.

### 2.5 Formal verification

- Define totalized Kripke semantics and retain original deadlock information.
- Evaluate all supported CTL operators exactly within model bounds.
- Support selected universal LTL patterns; label the fragment explicitly.
- Validate finite and lasso witness edges; preserve satisfying state sets.

## 3. Remaining development plan

### 3.1 Algorithms and formal coverage

- Hopcroft refinement and efficient NFA closures; differential tests against the reference engines.
- PDA-to-CFG conversion, generalized parsing and shared packed parse forests.
- Explicit encoded universal TM and unbounded dovetailing enumerator design.
- Multistate and higher-radius cellular rules, spatial metrics and performance benchmarks.
- Full LTL with Büchi emptiness, fairness, SCC-based optimization and proof trees.

### 3.2 Neural automata

Design a reproducible CPU-first laboratory for learning deterministic automata from membership/equivalence queries, extracting automata from sequential models and comparing learned languages. Define reference baselines, datasets, train/test partitions and exact language-equivalence checks where possible. Do not represent finite-sample accuracy as equivalence.

### 3.3 Native migration

Retain the JavaScript engines as reference implementations until Rust parity is established. Specify serialized contracts, golden fixtures and differential tests, port independently testable engines, then add Tauri IPC with narrowly scoped commands. Validate desktop packaging on Windows, Linux and macOS before claiming platform support.

### 3.4 Release readiness

Add automated browser tests for editing and navigation, accessibility checks, performance profiles on representative hardware, reproducible dependency installation, a release checklist and versioned migration tests. Do not publish a production-ready claim until acceptance criteria are measured.

## 4. Documentation maintenance

Update chapter semantics, source links, correctness arguments, bounds and tests in the same development cycle as code. Keep implementation status and future plans separate. Record actual evidence in the [verification plan](verification-plan.md); update the [architecture](architecture.md) if module contracts change.
