# Project engineering instructions

Implement formal algorithms as pure, independently testable functions. Distinguish invalid input, invalid machines, rejection and resource limits. Never claim unsupported modules are implemented.

Run npm test and npm run build before release. Rust and Tauri are planned; the browser core is the current reference implementation. Keep machine JSON versioned. Preserve accessibility and avoid external network calls in simulation.

Use conventional commit messages. Verify Git author and committer resolve to repository owner isaacmuchunu, do not add automated co-author trailers, and stop if identity differs. Never force-push.

Comment code where it clarifies algorithmic intent, invariants, complexity, resource bounds, state changes and non-obvious decisions. Use clear names and avoid comments that merely restate syntax. Keep exported algorithm contracts documented and update comments alongside implementation.

## Documentation contract

The canonical technical manual is [docs/README.md](docs/README.md). Put detailed mathematical explanations, specifications, algorithms, invariants, complexity analysis, implementation decisions, usage examples, tests, limitations and development plans in Markdown under docs/. Give each chapter numbered sections and subsections, link to relevant chapters, source files and test suites, and update the documentation index, architecture and roadmap when features change. Chat summaries should point to the repository rather than substitute for its documentation. Separate actual verification evidence from planned work and avoid percentage claims without measured criteria.
