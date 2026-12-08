# Automata Studio

An open-source computational theory and formal languages laboratory.

**Browser development preview v0.5.0** — React, TypeScript, JavaScript reference engines, SVG and Canvas.

## 1. Laboratories

| Laboratory | Capabilities | Technical chapter |
|---|---|---|
| Finite automata | DFA, ε-NFA, simulation, minimization, equivalence, subset construction | [01 · Finite automata](docs/finite-automata.md) |
| Regular languages | Regex parsing, Thompson compilation, Boolean algebra, GNFA elimination | [02 · Regular languages](docs/regular-languages.md) |
| Context-free computation | CFG analysis, CNF/GNF, NPDA, Earley/CYK, LL(1), LR(0), SLR(1), LR(1), LALR(1) | [03 · Context-free computation](docs/context-free.md) |
| Turing machines | Sparse multi-tape interpreter, bounded nondeterministic search, loop detection, word enumeration | [04 · Turing machines](docs/turing-machines.md) |
| Cellular automata | Elementary and Life-like rules, editable seeds, boundaries, recurrence and metrics | [05 · Cellular automata](docs/cellular-automata.md) |
| Formal verification | CTL, reachability/deadlocks, selected universal LTL patterns, certificates | [06 · Formal verification](docs/formal-verification.md) |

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

## 3. Technical documentation

The [documentation index](docs/README.md) is the main entry point for mathematical foundations, algorithms, correctness arguments, complexity, examples, implementation details and limitations.

- [System architecture](docs/architecture.md)
- [Implementation roadmap and acceptance criteria](docs/roadmap.md)
- [Verification and reproducibility](docs/verification-plan.md)
- [Engineering instructions](AGENTS.md)
- [GitHub Actions](https://github.com/isaacmuchunu/automata-studio/actions)

## 4. Development status

The current browser implementation is a reference laboratory, not a certified production release. Resource exhaustion is inconclusive, not rejection. CTL checking covers finite explicit models under documented semantics; LTL support is restricted to G/F/GF/FG with propositional operands. Full LTL, an encoded universal Turing machine, neural automata, browser end-to-end testing, Rust migration and Tauri desktop packaging are future work.

## 5. License

MIT — see [LICENSE](LICENSE).
