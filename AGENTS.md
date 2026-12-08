# Project engineering instructions

Implement formal algorithms as pure, independently testable functions. Distinguish invalid input, invalid machines, rejection and resource limits. Never claim unsupported modules are implemented.

Run npm test and npm run build before release. Rust and Tauri foundations are implemented; preserve the browser reference engines until native parity is established. Keep machine JSON versioned. Preserve accessibility and avoid external network calls in simulation.

Use conventional commit messages. Verify Git author and committer resolve to repository owner isaacmuchunu, do not add automated co-author trailers, and stop if identity differs. Never force-push.

Comment code where it clarifies algorithmic intent, invariants, complexity, resource bounds, state changes and non-obvious decisions. Use clear names and avoid comments that merely restate syntax. Keep exported algorithm contracts documented and update comments alongside implementation.

## Documentation contract

The canonical technical manual is [docs/README.md](docs/README.md). Put detailed mathematical explanations, specifications, algorithms, invariants, complexity analysis, implementation decisions, usage examples, tests, limitations and development plans in Markdown under docs/. Give each chapter numbered sections and subsections, link to relevant chapters, source files and test suites, and update the documentation index, architecture and roadmap when features change. Chat summaries should point to the repository rather than substitute for its documentation. Separate actual verification evidence from planned work and avoid percentage claims without measured criteria.

### Textbook style and mathematics

Write chapters as an accessible, progressive textbook, not a disconnected API dump. Open with motivation and intuition, introduce notation before formulas, use inline dollar and display double-dollar LaTeX math compatible with KaTeX, explain every important equation in prose, and include worked examples and exercises. Distinguish beginner explanations from advanced correctness arguments and complexity bounds. Maintain previous/next chapter links and source/test references. Run the offline KaTeX build and browser checks after changing the book. Do not use remote CDN math assets.

For mathematical Markdown, preserve compatibility with both the repository viewer and KaTeX. Use standard upright notation such as `\mathrm{cl}`, `\mathrm{Sat}` and `\mathrm{Pre}` instead of `\operatorname`; do not define custom macros. Use unescaped subscripts inside math, and escape braces only for literal set delimiters. The documentation build checks the reviewed macro set, validates each expression and compares source and rendered formula counts. Review new macros before extending that set.
