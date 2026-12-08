# Verification, testing and reproducibility

[Documentation index](README.md) · [Roadmap](roadmap.md) · [Architecture](architecture.md)

## 1. Verification philosophy

Separate mathematical specifications, informal correctness arguments, executable regression evidence and machine-checked proofs. A large assertion count is not a proof or a coverage metric. Exhaustive tests over small finite domains establish the tested cases only. The application is a development preview.

## 2. Reproduce locally

Prerequisites: Node.js 20+ (22 recommended), npm and Git.

```sh
git clone https://github.com/isaacmuchunu/automata-studio.git
cd automata-studio
npm install
npm test
npm run build
npm run dev
```

The algorithm tests use Node's built-in test runner and deterministic enumeration. CI runs installation, tests and TypeScript/Vite production build. See [workflow](../.github/workflows/ci.yml) and [Actions history](https://github.com/isaacmuchunu/automata-studio/actions). CI is a build/test gate, not browser end-to-end evidence.

## 3. Test matrix

| Suite | Verification design | Source |
|---|---|---|
| DFA | Exhaustive 64 two-state complete binary machines; trace and minimal language preservation | [dfa.test.js](../tests/dfa.test.js) |
| NFA | 1,024 two-state epsilon-NFAs over one symbol; bounded subset construction and membership preservation | [nfa.test.js](../tests/nfa.test.js) |
| Regex | Independent AST denotation, Thompson comparison, GNFA round trips and malformed expressions | [regex.test.js](../tests/regex.test.js) |
| Language algebra | 4,096 ordered pairs of small DFAs, Boolean identities, different alphabets | [language.test.js](../tests/language.test.js) |
| CFG/PDA/parsing | Cross-model agreement, normal form shape, tree yield, conflict families and resource limits | [context-free.test.js](../tests/context-free.test.js) |
| Computability | Unary increment, two-tape copying, recurrence and bounded enumeration; elementary CA truth tables; CTL bit-mask oracle and certificates | [computability.test.js](../tests/computability.test.js) |

The v0.5 computability suite passed 10,303 local assertions at initial integration. Re-run the suite for the current revision rather than treating historical counts as a quality score.

## 3.1 Additional v0.6 verification

| Suite | Evidence |
|---|---|
| [Neural inference](../tests/neural.test.js) | Exact small-DFA learning, central finite-difference gradient checks, deterministic training and disjoint length splits |
| [Native parity](../scripts/native-parity.mjs) | Differential DFA/NFA and cellular kernels; run npm run test:native |
| [Browser scenarios](../e2e/studio.spec.mjs) | Chromium, Firefox and WebKit workflows, including real KaTeX markup; run npm run test:e2e |
| [Desktop workflow](../.github/workflows/desktop.yml) | Platform-specific build jobs; inspect artifact and runtime status separately |

## 3.2 Formal methods verification

The [formal methods suite](../tests/formal-methods.test.js) passed 10,686 equality assertions in the execution sandbox, comparing symbolic CTL with explicit CTL on exhaustive two-state models, checking LTL against shared CTL fragments, independently evaluating counterexamples and comparing SAT outcomes with truth tables. The [theory tests](../tests/theory.test.js) cover integer difference logic and concrete cycle certificates. Run npm test for the current commit. Run lake build and inspect [Lean CI](https://github.com/isaacmuchunu/automata-studio/actions/workflows/proofs.yml) for kernel-checked abstract theorems. Browser and full integration results must be checked separately.

## 4. Outcome contracts

- Invalid model/input: schema or alphabet violation.
- Rejected: the implemented recognition procedure establishes nonmembership under its semantics.
- Limit: incomplete bounded computation; not proof of rejection.
- Loop: exact deterministic TM configuration recurrence.
- Conflict: deterministic parser table contains competing actions; not proof of nonmembership.
- Property violated: a valid finite model fails a temporal formula under the documented deadlock and fairness conventions.

## 5. Planned verification increments

### 5.1 Algorithm correctness

Expand independent oracles, randomized reproducible grammars and machines, malformed-input tests, metamorphic relations, witness validators and budget boundaries. Compare Rust ports against the reference JavaScript implementation.

### 5.2 Performance

Record environment, input size, rule/model parameters, number of iterations, elapsed time and peak memory. Separate computational cost from rendering cost. Provide machine-readable benchmark output, fixed seeds and regression thresholds. Do not invent measurements.

### 5.3 Interface

Exercise navigation, state editing, import/export, keyboard controls, generated machine handoff, parser and temporal witness visualization and reset behavior in automated browser tests. Verify mobile layouts and accessibility. Initial cross-browser workflow tests are implemented; mobile, accessibility and expanded import/export coverage remain planned.

### 5.4 Release gate

Require green CI at the target commit, reproducible install, no unresolved critical defects, updated technical chapters and explicit limitations. Native releases additionally require platform-specific build and smoke tests.

## 6. Research boundaries

The v0.7 [Lean proof workspace](mechanized-correctness.md) contains six machine-checked theorems about abstract word semantics, acceptance-preserving morphisms and ranking termination. The corrected proof-check CI build passed. Concrete JavaScript/Rust implementation refinement and minimality proofs are not yet established. The Turing halting problem remains undecidable; bounded searches are not general deciders. [Full future-time LTL](linear-temporal-logic.md), [LTL fairness](fairness-and-liveness.md) and [symbolic CTL](symbolic-model-checking.md) are implemented for supplied finite models within explicit computational bounds. Fairness-aware CTL, compact symbolic program input and unrestricted SMT remain outside the implemented scope.

## 7. Documentation checks

Run npm run docs:build to render all chapters. The builder uses local KaTeX assets and checks chapter links and rendering errors. The browser suite checks the displayed mathematical HTML. Editorial quality still requires reading and review.
