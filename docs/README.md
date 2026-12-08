# Automata Studio — Technical Documentation

[Project home](../README.md) · [Architecture](architecture.md) · [Roadmap](roadmap.md) · [Verification and reproducibility](verification-plan.md)

This manual is the canonical technical record of the project. It separates mathematical definitions, implementation choices, correctness arguments, validation evidence and outstanding work. Read the chapters in order or navigate directly to a laboratory.

## 1. Foundations and language recognition

| Chapter | Subject | Implementation |
|---|---|---|
| [01 · Finite automata](finite-automata.md) | DFA, NFA, ε-closure, subset construction, minimization, equivalence | [DFA](../src/engine/dfa.js), [NFA](../src/engine/nfa.js) |
| [02 · Regular languages](regular-languages.md) | Regex grammar, Thompson construction, product algebra, GNFA | [Regex](../src/engine/regex.js), [Language](../src/engine/language.js) |
| [03 · Context-free computation](context-free.md) | CFG, CNF/GNF, NPDA, Earley/CYK and LL/LR parsers | [CFG](../src/engine/cfg.js), [PDA](../src/engine/pda.js), [Parsing](../src/engine/parsing.js) |

## 2. General computation and verification

| Chapter | Subject | Implementation |
|---|---|---|
| [04 · Turing machines](turing-machines.md) | Sparse multi-tape interpreter, nondeterminism, bounded enumeration | [Engine](../src/engine/turing.js) |
| [05 · Cellular automata](cellular-automata.md) | Elementary rules, Life-like dynamics, finite recurrence, measurements | [Engine](../src/engine/cellular.js) |
| [06 · Formal verification](formal-verification.md) | Kripke structures, CTL, temporal patterns, witnesses and deadlocks | [Engine](../src/engine/verification.js) |

## 3. Engineering and research

- [System architecture and interfaces](architecture.md)
- [Implementation roadmap and acceptance criteria](roadmap.md)
- [Testing strategy, reproducibility and known limitations](verification-plan.md)
- [Repository engineering and documentation rules](../AGENTS.md)

## 4. Reading conventions

Each chapter specifies its computational model, input contract, algorithm, invariant or correctness argument, complexity, examples, validation and limitations. The term *tested* means executable regression evidence, not a formally verified implementation. A limit outcome is distinct from rejection or property violation. Version numbers identify development previews, not certified production releases.

## 5. Related models

Finite automata recognize regular languages. Context-free grammars and pushdown automata describe a strictly larger language class. Turing machines provide a general computation model. Cellular automata implement local, synchronous dynamics and can exhibit computation. Finite-state model checking decides temporal properties of an explicit finite transition system; it does not solve the unrestricted halting problem. These models share an emphasis on explicit state, transitions and mathematical semantics but have different decidability and complexity boundaries.
