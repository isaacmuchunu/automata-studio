# Project engineering instructions

Implement formal algorithms as pure, independently testable functions. Distinguish invalid input, invalid machines, rejection and resource limits. Never claim unsupported modules are implemented.

Run npm test and npm run build before release. Rust and Tauri are planned; the browser core is the current reference implementation. Keep machine JSON versioned. Preserve accessibility and avoid external network calls in simulation.

Use conventional commit messages. Verify Git author and committer resolve to repository owner isaacmuchunu, do not add automated co-author trailers, and stop if identity differs. Never force-push.

Comment code where it clarifies algorithmic intent, invariants, complexity, resource bounds, state changes and non-obvious decisions. Use clear names and avoid comments that merely restate syntax. Keep exported algorithm contracts documented and update comments alongside implementation.
