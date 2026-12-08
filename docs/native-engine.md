# 08 · Native computation: from specifications to Rust

[Contents](README.md) · Previous: [Neural automata](neural-automata.md) · Next: [Desktop integration](desktop.md)

## 8.1 Why keep two implementations?

A mathematically correct algorithm can still be implemented incorrectly. Rather than discarding the browser engines while migrating to Rust, we keep them as executable reference implementations. This lets us compare results on the same models and inputs and detect changes in semantics. Rust provides a separate native execution path with explicit ownership and typed structures; performance improvements must be measured, not assumed.

## 8.2 The native workspace

The root Cargo workspace contains [automata-core](../crates/automata-core/Cargo.toml). The [library](../crates/automata-core/src/lib.rs) has no filesystem or network operations. Its separate JSON-lines adapter is for differential tests. The Tauri host uses the same dispatcher.

The implemented Rust kernels cover complete DFA simulation, reachability, minimization, equivalence, NFA simulation, epsilon closure, subset construction, elementary cellular steps and Life-like steps. The regex, context-free, PDA, parser, Turing, CTL and inference engines still run in the browser reference layer. This is an incremental migration, not full parity across all laboratories.

### 8.2.1 Dense and sparse representations

A validated DFA maps string state IDs and symbols to integer indices. The dense transition table has $|Q||\Sigma|$ entries. Following a transition then requires a symbol lookup and indexed access rather than scanning transition records. NFA edges use sparse adjacency keyed by source and optional symbol; a visited set bounds epsilon traversal. Cellular updates allocate a new row or grid to enforce synchronous semantics.

## 8.3 A shared language contract

Both implementations use the same serialized machine fields. The dispatcher accepts a closed enumeration of operations, e.g.:

~~~json
{"op":"elementary","row":[0,0,1,0,0],"rule":90,"periodic":false}
~~~

The result is [0,1,0,1,0]. The adapter wraps each response as either an ok/value envelope or an error. The desktop IPC returns the value or an explicit error. Bounds limit request size in the CLI, model state count, subset size, product exploration and input lengths. Rejection and invalid inputs retain their distinct meanings where the typed operation supports them.

## 8.4 Differential validation

The relevant invariant is semantic agreement, not identical state names or layouts. For minimization, compare the state count and check language equivalence:

$$
L(M_{\mathrm{Rust}})=L(M_{\mathrm{JS}}).
$$

For runs and cellular steps, compare exact outputs; for subset construction, compare reachable-subset mappings and equivalence. The [parity driver](../scripts/native-parity.mjs) creates deterministic cases for small DFAs and NFAs, all elementary rules on three-bit rows, and Life-like grids under both boundaries. It sends them to a single native process and verifies each result against the JavaScript reference.

Run from the repository root:

~~~sh
cargo test --workspace
cargo build --workspace
node scripts/native-parity.mjs
~~~

Rust toolchain and dependency resolution are required. CI is the evidence source for the tested revision.

## 8.5 Using the desktop path

The [native bridge](../src/native.ts) exposes typed calls. The neural laboratory has an explicit DFA trace comparison diagnostic; the regular workbenches still use JavaScript. This avoids falsely attributing a browser result to Rust. The native port can later become the default per operation after parity and latency checks.

**Exercise.** Add a differential case with a Unicode input symbol and different operand alphabets. Explain why a rejecting sink is necessary for equivalence.

## 8.6 Migration plan

Port the remaining algorithms independently, retain reference tests, add property-based and malformed-input tests, and measure native versus browser throughput on representative models. The native path must not silently change resource-limit semantics. Full parity, optimized Hopcroft minimization, and performance benchmarks remain outstanding.

[Architecture](architecture.md) · [Verification plan](verification-plan.md) · [Roadmap](roadmap.md).
