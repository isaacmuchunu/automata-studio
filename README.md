# Automata Studio

An advanced computational theory and formal languages laboratory.

## Browser workbench — v0.2 preview

The initial vertical slice implements deterministic finite automata (DFA). Edit the alphabet, initial state, accepting states and complete transition table. Drag nodes on the SVG canvas, run or step through input, minimize the machine and compare it to a saved baseline. Comparison returns a shortest distinguishing string when languages differ. Import/export uses versioned JSON.

## Run locally

Prerequisites: Node.js 20 or newer (Node.js 22 recommended) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite.

```sh
npm test
npm run build
npm run preview
```

The engine test suite runs on Node without third-party libraries. It covers validation, epsilon, invalid input, reachability, minimization, counterexamples and all 64 two-state complete binary DFAs. The NFA suite enumerates all 1,024 two-state epsilon-NFAs over one input symbol and compares their converted DFA languages on words of length zero through four.

## Architecture

- `src/engine/dfa.js`: deterministic, UI-independent formal algorithms.
- `src/engine/dfa.d.ts`: TypeScript engine contract.
- `src/engine/nfa.js`: epsilon closure, nondeterministic execution and bounded subset construction.
- `src/NfaWorkbench.tsx`: NFA graph editor and conversion workspace.
- `src/main.tsx`: React graph editor, simulator and inspector.
- `tests/dfa.test.js`: algorithm regression tests.
- `docs/architecture.md`: long-term design.

The NFA / ε-NFA workbench supports zero-input epsilon edges, multiple targets, active-state-set traces, epsilon closure, a subset-to-state mapping and conversion into the DFA editor. Conversion is limited to 100 reachable subsets and explicitly reports a limit without returning a partial DFA. NFA JSON uses kind nfa and null for epsilon; a literal Greek epsilon in the alphabet remains an ordinary input symbol.

The current browser engine is JavaScript with TypeScript bindings. Rust and Tauri are planned, not yet implemented. PDA, Turing machines, grammar processing, cellular automata and model checking are future modules. The project is a development preview, not a production release.

## Semantics

The DFA is complete and deterministic. Each state has one transition per alphabet symbol. Symbols are single Unicode code points. Empty input is epsilon. Input outside the alphabet is reported separately from rejection. Equivalence over different alphabets treats missing symbols as transitions to an implicit rejecting sink. Minimization removes unreachable states and refines partitions of equivalent states.

## License

MIT — see LICENSE.
