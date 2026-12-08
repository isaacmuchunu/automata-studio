# Project engineering instructions

Implement formal algorithms as pure, independently testable functions. Distinguish invalid input, invalid machines, rejection and resource limits. Never claim unsupported modules are implemented.

Run npm test and npm run build before release. Rust and Tauri are planned; the browser core is the current reference implementation. Keep machine JSON versioned. Preserve accessibility and avoid external network calls in simulation.

Use conventional commit messages. Verify Git author and committer resolve to repository owner isaacmuchunu, do not add automated co-author trailers, and stop if identity differs. Never force-push.
