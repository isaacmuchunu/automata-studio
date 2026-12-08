# 05 · Cellular automata and discrete dynamics

[Documentation index](README.md) · Previous: [Turing machines](turing-machines.md) · Next: [Formal verification](formal-verification.md)

## 1. Mathematical model

A cellular automaton evolves a lattice of finite-state cells synchronously according to a local transition rule. The current implementation supports binary cells, one-dimensional radius-one elementary automata and two-dimensional outer-totalistic Life-like rules on finite rectangular domains. Fixed-zero boundaries treat missing cells as dead; periodic boundaries wrap coordinates. On degenerate periodic grids each neighborhood offset counts separately even if offsets reference the same cell.

## 2. Elementary automata

### 2.1 Wolfram rule encoding

For left, center and right bits (l,c,r), set index j = 4l + 2c + r. Rule R ∈ [0,255] maps the neighborhood to bit j of R. This is the conventional order 111 through 000 when reading the rule as a binary string. A new row is computed exclusively from the old row, avoiding sequential update artifacts.

### 2.2 Examples

- Rule 30: a well-known complex aperiodic-looking spacetime pattern on a single-cell seed.
- Rule 90: XOR of left and right neighbors; a single-cell seed generates a Sierpiński-like pattern before boundary effects.
- Rule 110: known for computational universality on appropriate infinite configurations; the finite simulator does not prove that theorem.

## 3. Life-like dynamics

### 3.1 Outer-totalistic rule

The Moore neighborhood has eight offsets. If a cell is dead, it becomes alive when its neighbor count lies in the birth set B; a live cell survives when the count lies in S. Conway's Game of Life is B3/S23. The parser accepts unique counts 0–8. Synchronous double buffering enforces the local-rule definition.

### 3.2 History and recurrence

The state space of an h × w binary grid has at most 2^(hw) states. Deterministic synchronous evolution must eventually repeat on a fixed finite domain. An exact whole-grid key, rather than a probabilistic hash, detects first recurrence and reports the transient length and period. Failure to see a recurrence within the selected generation count proves nothing about the eventual period. A translating pattern on the infinite plane is not necessarily periodic under a finite boundary.

### 3.3 Population statistics

Population is the count of live cells. Density p is population/(hw). Binary marginal entropy is H(p) = −p log₂p − (1−p) log₂(1−p), with endpoint values zero. It measures the empirical binary distribution, not spatial entropy rate, algorithmic complexity or a Wolfram class. A deterministic seeded linear congruential generator creates reproducible initial conditions; it is not cryptographic randomness.

## 4. Complexity and resource bounds

Each elementary step takes O(w) time and each 2D step O(hw), with fixed neighborhood size. Retaining T generations costs O(Thw) space for 2D and O(Tw) for 1D; recurrence keys add O(Thw) worst-case storage. The engine caps total spacetime cells at two million. The UI renders logical cells via Canvas with nearest-neighbor CSS scaling and bounded precomputed playback.

## 5. Workbench and experiments

Select Elementary or Life-like, choose boundary and generation count, edit the seed by clicking cells, or use the deterministic random seed. Generate history; view spacetime rows or play 2D frames. The latter includes population, density, binary entropy, exact recurrence and a population history chart. For a reproducible experiment record rule, boundary, dimensions, seed/initial grid and horizon.

## 6. Verification and future work

The [test suite](../tests/computability.test.js) compares all 256 elementary rules on all 3-bit rows under both boundaries against an independent truth-table oracle. It checks still-life and oscillator periods, density-derived entropy and seeded repeatability. Larger benchmark suites, multistate and higher-radius rules, spatial correlation metrics and GPU acceleration are future enhancements.

[Engine](../src/engine/cellular.js) · [Type contract](../src/engine/cellular.d.ts) · [UI](../src/ComputationWorkbench.tsx) · [Verification plan](verification-plan.md)
