# Automata Studio — A textbook of formal computation

[Project home](../README.md) · [Architecture](architecture.md) · [Roadmap](roadmap.md) · [Verification plan](verification-plan.md)

## Preface

What can a machine compute, how much memory does it need, and how can we know that it behaves correctly? These questions connect automata theory, programming languages, discrete dynamics, formal methods and machine learning. This book follows that connection from simple finite-state machines through general computation and learning.

You do not need prior expertise in formal languages to begin. Each chapter introduces a computational problem, explains the intuition, develops mathematical notation, works through examples and connects the result to an executable laboratory. Experienced readers can move directly to algorithms, invariants, complexity and implementation links. The chapters form a sequence, but can also serve as a reference.

## Start here · Foundations (no prior automata knowledge required)

[**Chapter 00 — Introduction to automata theory**](introduction-to-automata.md) is a six-lesson introductory course. Begin with everyday state machines and progress through alphabets, strings, languages, state diagrams, transition tables, mathematical notation, first DFA designs and the broader theory of computation. Each lesson includes worked examples or checkpoints; a review section provides exercises and answers.

Read Chapter 00 before Chapter 1 if this is your first encounter with automata. Experienced readers can use it as a notation and terminology refresher.

## Part I · Languages and memory

| Chapter | Guiding question |
|---|---|
| [01 · Finite automata](finite-automata.md) | What can finite memory recognize? |
| [02 · Regular languages](regular-languages.md) | How do algebraic expressions become machines? |
| [03 · Context-free computation](context-free.md) | How do stacks and grammars express recursion? |

## Part II · Computation and verification

| Chapter | Guiding question |
|---|---|
| [04 · Turing machines](turing-machines.md) | What is general computation, and what cannot be decided? |
| [05 · Cellular automata](cellular-automata.md) | How does complex behavior emerge from local rules? |
| [06 · Formal verification](formal-verification.md) | Can we reason about every possible behavior of a finite system? |
| [07 · Neural automata](neural-automata.md) | Can a machine learn a language rather than being given one? |

## Part III · Engineering a computational laboratory

| Chapter | Guiding question |
|---|---|
| [08 · Native engine](native-engine.md) | How can we validate a second implementation of the same mathematics? |
| [09 · Desktop integration](desktop.md) | How do we expose native computation without unnecessary privileges? |
| [10 · Browser testing](browser-testing.md) | How do we test real user workflows? |

## Part IV · Formal methods and automated reasoning

| Chapter | Guiding question |
|---|---|
| [10A · Mathematical logic](mathematical-logic.md) | How do statements and quantifiers describe finite structures? |
| [11 · Infinite words and LTL](linear-temporal-logic.md) | How do we verify arbitrary future-time temporal formulas? |
| [12 · Fairness and liveness](fairness-and-liveness.md) | Which infinite executions should be considered? |
| [13 · Symbolic model checking](symbolic-model-checking.md) | How can Boolean diagrams represent sets of states? |
| [14 · SAT and SMT](sat-and-smt-solving.md) | How do solvers reason about Boolean and arithmetic constraints? |
| [15 · Termination certificates](termination-analysis.md) | How can a particular termination or nontermination claim be justified? |
| [16 · Mechanized correctness](mechanized-correctness.md) | How does a proof assistant check a mathematical argument? |

## Reading the mathematics

The alphabet of a language is usually denoted by $\Sigma$. The expression $\Sigma^*$ means all finite words over that alphabet. For example, the number of binary words of length exactly n is

$$
|\{0,1\}^n|=2^n.
$$

This simple exponential will reappear in subset construction, search and learning. Equations use standard LaTeX delimiters. GitHub renders mathematical Markdown; the built textbook renders the same source using KaTeX with bundled fonts, so it works offline.

## Using the live laboratories

The application replays actual computed traces: DFA and NFA graph transitions, Thompson fragments, PDA stack configurations, parsing steps or chart entries, Turing tape snapshots, cellular generations, and temporal certificates. Press Run or Play, pause at a frame, move backward or forward, adjust speed, or drag the timeline. Finite automata also support Run instantly. Editing a model invalidates its old trace; leaving a laboratory pauses playback. The animation is a visualization of bounded computation, not a claim of unlimited execution or real-time neural training.

## Companion reference

- [System architecture](architecture.md)
- [Implementation roadmap and acceptance criteria](roadmap.md)
- [Verification strategy and reproducibility](verification-plan.md)

Build the textbook with the application using npm run build, then open Technical textbook in the navigation. To read it during development, npm run dev builds the manual before starting the server. The Markdown files remain the canonical source.

The terms *implemented*, *tested* and *proved* are not interchangeable. Regression evidence covers tested domains; correctness arguments rely on stated assumptions; machine-checked abstract theorems are now available in the Lean workspace, but concrete implementation refinement remains an open obligation. Resource limits are not negative membership proofs. The current application is a development preview, with outstanding work documented in the roadmap.
