# Automata Studio — System architecture

[Documentation index](README.md) · [Roadmap](roadmap.md) · [Verification plan](verification-plan.md)

## 1. Purpose and system boundaries

Automata Studio is an offline-capable browser laboratory for formal languages, general computation, discrete dynamics and finite-state verification. The current preview is React and TypeScript with JavaScript reference engines. A separate Rust workspace implements selected finite-state and cellular kernels; a Tauri 2 host exposes a narrow native IPC command. Other engines still use JavaScript.

## 2. Layered design

```mermaid
flowchart TD
    UI[React laboratory views] --> API[Typed engine contracts]
    UI --> IPC[Tauri native bridge]
    IPC --> RUST[Rust computational kernels]
    BOOK[Markdown source] --> HTML[Offline KaTeX textbook]
    API --> FA[DFA and NFA]
    API --> RE[Regex and language algebra]
    API --> CFG[CFG PDA and parsers]
    API --> TM[Turing machine interpreter]
    API --> CA[Cellular dynamics]
    API --> MC[Finite model checker]
    RE --> FA
    CFG --> CFG2[Normal forms and parse tables]
    TEST[Node regression suites] --> FA
    TEST --> RE
    TEST --> CFG
    TEST --> TM
    TEST --> CA
    TEST --> MC
```

### 2.1 Presentation

The workbench uses React state for editable models, independent execution snapshots and explicit conversion handoffs. SVG renders finite automata, derivation trees and model graphs; Canvas renders cellular grids. Navigation preserves mounted editor state. The interfaces do not implement the mathematical algorithms themselves.

### 2.2 Computational layer

| Domain | Engine | Specification |
|---|---|---|
| Finite state | [dfa.js](../src/engine/dfa.js), [nfa.js](../src/engine/nfa.js) | [Finite automata](finite-automata.md) |
| Regular languages | [regex.js](../src/engine/regex.js), [language.js](../src/engine/language.js) | [Regular languages](regular-languages.md) |
| Context-free | [cfg.js](../src/engine/cfg.js), [pda.js](../src/engine/pda.js), [parsing.js](../src/engine/parsing.js) | [Context-free computation](context-free.md) |
| General computation | [turing.js](../src/engine/turing.js) | [Turing machines](turing-machines.md) |
| Discrete dynamics | [cellular.js](../src/engine/cellular.js) | [Cellular automata](cellular-automata.md) |
| Learning and inference | [neural.js](../src/engine/neural.js) | [Neural automata](neural-automata.md) |
| Temporal properties | [verification.js](../src/engine/verification.js) | [Formal verification](formal-verification.md) |

Each engine has a TypeScript declaration file and uses explicit models, deterministic data structures where appropriate, and no network-dependent computation.

### 2.3 Contracts and outcome semantics

Finite automata use Unicode code points. CFG, PDA and TM use token arrays to support multi-character symbols. Epsilon and EOF are represented structurally rather than conflated with literal strings. The model checker takes labeled finite graphs and formula ASTs.

Validated models precede computation. A limit outcome is distinct from rejection, a parser conflict from nonmembership, and a temporal counterexample from an implementation error. Resource budgets are chapter-specific and documented.

## 3. Data and execution flow

1. Edit or select an example model.
2. Validate schema and semantic constraints.
3. Compile internal adjacency or transition indices.
4. Execute a bounded algorithm or exact finite-state computation.
5. Return structured outcomes, traces, tables or witnesses.
6. Visualize results without redefining their semantics.

Converters return independent models. Replacing a DFA/NFA workspace requires explicit confirmation. Finite automata support versioned JSON files; newer laboratories currently expose JSON source editors rather than a shared persistence layer.

## 4. Verification and evolution

The Node test runner exercises engine contracts, small exhaustive domains, independent reference algorithms and counterexamples. GitHub Actions executes tests and production builds. See [verification plan](verification-plan.md).

The [native workspace](native-engine.md) preserves shared serialized contracts and defines differential tests against the browser engines. The [desktop integration](desktop.md) exposes a narrowly scoped command. The remaining migration and runtime verification are tracked in the roadmap. See [roadmap](roadmap.md).

## 5. Documentation conventions

The [technical index](README.md) is the entry point. Each chapter links to related chapters, code, tests, resource limits and future work. Maintain the documentation with every feature change rather than relying on transient chat summaries.

## 6. Companion textbook

The [contents](README.md) link the chapters in a progressive teaching order. The [KaTeX publishing script](../scripts/build-docs.mjs) renders local HTML and math assets; the source remains standard Markdown. The [browser scenarios](browser-testing.md) include a rendered-mathematics check.

## 7. Formal methods subsystem

The [formal methods workbench](../src/FormalMethodsWorkbench.tsx) shares the trace playback controls. Independent engines implement [predicate and Büchi foundations](../src/engine/formal-foundations.js), [LTL tableau and fairness](../src/engine/ltl.js), [symbolic CTL, SAT and rankings](../src/engine/reasoning.js), and [difference logic and cycles](../src/engine/theory.js). The [Lean workspace](../proofs/AutomataProofs.lean) is a separate proof-checking target; it does not run in the browser. See [the new textbook chapters](README.md) and [verification plan](verification-plan.md) for scope and evidence.
