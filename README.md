# Automata Studio

An open-source computational theory and formal languages laboratory.

**Browser development preview v0.6.0** — React, TypeScript, JavaScript reference engines, SVG and Canvas.

## 1. Laboratories

| Laboratory | Capabilities | Technical chapter |
|---|---|---|
| Finite automata | DFA, ε-NFA, simulation, minimization, equivalence, subset construction | [01 · Finite automata](docs/finite-automata.md) |
| Regular languages | Regex parsing, Thompson compilation, Boolean algebra, GNFA elimination | [02 · Regular languages](docs/regular-languages.md) |
| Context-free computation | CFG analysis, CNF/GNF, NPDA, Earley/CYK, LL(1), LR(0), SLR(1), LR(1), LALR(1) | [03 · Context-free computation](docs/context-free.md) |
| Turing machines | Sparse multi-tape interpreter, bounded nondeterministic search, loop detection, word enumeration | [04 · Turing machines](docs/turing-machines.md) |
| Cellular automata | Elementary and Life-like rules, editable seeds, boundaries, recurrence and metrics | [05 · Cellular automata](docs/cellular-automata.md) |
| Formal verification | CTL, reachability/deadlocks, selected universal LTL patterns, certificates | [06 · Formal verification](docs/formal-verification.md) |
| Neural automata | L-star inference, differentiable stochastic models, held-out accuracy and exact extraction checks | [07 · Neural automata](docs/neural-automata.md) |

## Formal methods (v0.7)

Open Formal methods laboratory for full future-time LTL and fairness, symbolic CTL, DPLL SAT, integer difference-logic SMT, finite ranking and cycle certificates, animated lasso witnesses and a Lean proof workspace. The Lean build checks abstract theorems, not the entire browser implementation. See [Chapter 11](docs/linear-temporal-logic.md) and [Chapter 16](docs/mechanized-correctness.md). Resource limits remain inconclusive.

## Live execution

The laboratories include trace playback with speed selection, timeline scrubbing, pause and stepping. DFA/NFA transitions highlight the actual consumed-symbol moves, and the stack, tape, construction, chart, generation and certificate views replay computed frames. Browser motion preferences suppress decorative movement without changing the algorithm.

## 2. Run locally

Prerequisites: Node.js 20 or newer (22 recommended), npm and Git.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. To run the tests and compile a production bundle:

```sh
npm test
npm run build
npm run preview
```

### Native and desktop development

Install Rust and [Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/), then run:

```sh
npm run test:native
npm run desktop:dev
npm run desktop:build
```

For browser tests, build the application, install Playwright browsers and run npm run test:e2e. See [browser verification](docs/browser-testing.md).

## 3. Technical documentation

New to the subject? Start with [Chapter 00 — Introduction to automata theory](docs/introduction-to-automata.md), a six-lesson primer with everyday state machines, formal notation, worked DFA examples and exercises.

The [textbook](docs/README.md) introduces the theory progressively with KaTeX-compatible equations, worked examples, exercises, correctness arguments and source links. The application build generates an offline KaTeX HTML edition accessible through Technical textbook.

- [System architecture](docs/architecture.md)
- [Implementation roadmap and acceptance criteria](docs/roadmap.md)
- [Verification and reproducibility](docs/verification-plan.md)
- [GitHub Actions](https://github.com/isaacmuchunu/automata-studio/actions)

## 4. Development status

The current browser implementation is a reference laboratory, not a certified production release. Resource exhaustion is inconclusive, not rejection. CTL checking covers finite explicit models under documented semantics; LTL support is restricted to G/F/GF/FG with propositional operands. Full future-time LTL is implemented in the formal methods laboratory; an encoded universal Turing machine remains future work. The Rust migration covers DFA/NFA and cellular kernels only. Tauri hosting and Playwright tests are implemented; consult CI for verified builds and tests. Native runtime smoke tests, complete Rust parity and production release certification remain outstanding.

## 5. License

MIT — see [LICENSE](LICENSE).
