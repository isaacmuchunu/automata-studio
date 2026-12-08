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
| v0.6 | Exact and differentiable inference, partial Rust port, Tauri host, browser test suite and textbook | Implemented foundations; verify CI and platform artifacts; [learning](neural-automata.md), [native](native-engine.md), [desktop](desktop.md), [browser testing](browser-testing.md) |
| v0.7 | Full future-time LTL, fairness, symbolic CTL, DPLL, integer difference logic, finite termination certificates, Lean abstract proofs | [Formal methods](linear-temporal-logic.md); initial proof CI passed; integration verification separate |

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
- Support full future-time LTL with generalized Büchi product emptiness and explicit fairness; report limits and vacuity.
- Validate finite and lasso witness edges; preserve satisfying state sets.

## 3. Remaining development plan

### 3.1 Algorithms and formal coverage

- Hopcroft refinement and efficient NFA closures; differential tests against the reference engines.
- PDA-to-CFG conversion, generalized parsing and shared packed parse forests.
- Explicit encoded universal TM and unbounded dovetailing enumerator design.
- Multistate and higher-radius cellular rules, spatial metrics and performance benchmarks.
- Extend LTL fairness to CTL where appropriate; extend standalone generalized Büchi emptiness to graphical editing and infinite-word membership, compact symbolic program inputs, full CTL-star and branching proof trees.
- Extend finite-domain predicate logic; add SAT-based bounded model checking, general SMT, abstract interpretation, invariant and lexicographic ranking synthesis.
- Extend Lean proofs to determinization, Thompson compilation, minimization minimality, parsing, BDD and LTL correctness; prove refinement to executable implementations.

### 3.2 Neural automata

The CPU-first learner now supports L-star and differentiable stochastic automata with held-out length partitions, gradient checks and exact extracted-DFA equivalence. Remaining work includes external query teachers, pretrained recurrent-network extraction, additional baselines and measured multi-seed benchmarks.

### 3.3 Native migration

The Rust workspace and Tauri host now exist, with finite-state and cellular kernels and a differential test driver. Port the remaining computational domains, integrate native execution into regular workbenches, and validate actual installed desktop runtimes before claiming platform support.

### 3.4 Release readiness

The Playwright suite defines cross-browser workflow and textbook checks. Expand mobile/accessibility coverage, collect actual performance profiles, lock dependency resolution, add a release checklist and versioned migration tests. Do not publish a production-ready claim until acceptance criteria are measured.

## 4. Documentation maintenance

Update chapter semantics, source links, correctness arguments, bounds and tests in the same development cycle as code. Keep implementation status and future plans separate. Record actual evidence in the [verification plan](verification-plan.md); update the [architecture](architecture.md) if module contracts change.

### 3.5 Textbook editorial standard

Use KaTeX-compatible LaTeX math in Markdown, introduce symbols before using them, and teach through narrative, worked examples, exercises, algorithmic reasoning and explicit limitations. Keep chapter navigation and source references current.
