# Automata Studio — Architecture

Automata Studio is a computational theory laboratory for constructing, simulating, transforming and verifying formal machines.

## Architecture

- Rust workspace: deterministic computational core, independent of UI and storage.
- React and TypeScript: graph editor, execution traces, grammar workbench and accessible controls.
- Tauri: desktop host with narrowly scoped IPC commands.
- SVG: interactive state diagrams; Canvas for high-density cellular automata.

## Initial delivery

1. DFA validation, execution traces, reachability, equivalence with counterexamples, and minimization.
2. NFA and epsilon closure, subset construction, regular expressions.
3. Pushdown automata, grammars and parsing.
4. Turing machines, cellular automata and model checking.

## Engineering requirements

Pure deterministic algorithms; explicit resource limits for nondeterministic and potentially nonterminating simulations; versioned JSON machine interchange; tests for language equivalence and edge cases; no network access required for core execution.

The UI must distinguish rejection, invalid machine definitions and execution limits. A limit is not a proof of rejection.
