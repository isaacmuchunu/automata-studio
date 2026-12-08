# 05 · Cellular automata: complexity from local rules

[Contents](README.md) · Previous: [Turing machines](turing-machines.md) · Next: [Formal verification](formal-verification.md)

## 5.1 A different kind of computation

A Turing machine has a moving head and a centralized control state. A cellular automaton instead distributes computation across a grid. Every cell follows the same local rule, and all cells update simultaneously. Simple rules can produce oscillators, waves, intricate fractals and irregular-looking patterns.

This chapter begins with one-dimensional binary cells, then extends the idea to two-dimensional Life-like systems.

## 5.2 Elementary cellular automata

Let $x_i(t)\in\{0,1\}$ be cell i at generation t. A radius-one rule has the form

$$
x_i(t+1)=f(x_{i-1}(t),x_i(t),x_{i+1}(t)).
$$

There are eight possible three-bit neighborhoods. Each can independently produce 0 or 1, giving $2^8=256$ elementary rules. Wolfram numbering assigns neighborhood index $j=4l+2c+r$ and takes bit j of the rule number:

$$
f_R(l,c,r)=\left\lfloor\frac{R}{2^{4l+2c+r}}\right\rfloor\bmod2.
$$

### Worked example: Rule 90

Rule 90 computes XOR of the left and right neighbors:

$$
x_i(t+1)=x_{i-1}(t)\oplus x_{i+1}(t).
$$

From one live center cell, a five-cell fixed-boundary grid evolves as follows:

~~~text
00100
01010
10001
01010
00100
~~~

A larger grid exhibits a Sierpinski-like pattern before boundary effects. Try Rule 30 or 110 using the same seed and observe how different local rules produce different global behavior. Rule 110 has a known universality result under appropriate configurations; a finite simulation alone does not prove universality.

## 5.3 From a row to a plane

For a two-dimensional binary grid, the Moore neighborhood contains the eight surrounding offsets. Define the live-neighbor count

$$
n_{ij}(t)=
\sum_{\substack{u,v\in\{-1,0,1\}\\(u,v)\ne(0,0)}}
x_{i+u,j+v}(t).
$$

A Life-like rule is specified by birth set B and survival set S. A dead cell becomes alive when its count lies in B; a live cell remains alive when its count lies in S. Conway's Game of Life is B3/S23.

### 5.3.1 Synchronous updates and boundaries

All new values must be computed from the old grid. Updating in place would let earlier changes affect later cells and make the result depend on traversal order. The engine uses independent next-generation storage.

Fixed-zero boundaries treat outside cells as dead. Periodic boundaries wrap both coordinates, forming a finite torus. On very small periodic grids, distinct neighbor offsets may refer to the same cell; the implementation counts offsets, not distinct cells.

### Worked example: the blinker

Three adjacent horizontal live cells become three vertical live cells, then return to the horizontal configuration. The blinker has period two. A two-by-two block has period one: it is a still life. The glider seed in the workbench lets you observe translation over generations.

## 5.4 Measuring dynamics

For an h by w finite grid, define live population and density:

$$
P(t)=\sum_{i,j}x_{ij}(t),\qquad p(t)=\frac{P(t)}{hw}.
$$

Binary marginal entropy measures the distribution of cell values:

$$
H(p)=-p\log_2p-(1-p)\log_2(1-p),
$$

with $0\log 0=0$. Entropy is maximal at p=1/2, but a checkerboard and a random balanced grid have the same marginal entropy. It does not measure their spatial structure or algorithmic complexity.

A finite binary grid has at most $2^{hw}$ possible states. Deterministic evolution must eventually enter a cycle, but that cycle may be astronomically long. The implementation compares exact whole-grid identities and records the first repeated generation. Absence of a repeat within the selected horizon is not evidence of aperiodicity.

## 5.5 Laboratory experiments

Choose a rule, boundary condition, seed, and generation count. Click cells to edit the seed or generate a reproducible pseudorandom grid. For elementary rules, the spacetime diagram stacks successive rows. For Life-like rules, use frame playback and population history. Record the initial condition as well as the rule: changing either can change the observed dynamics.

Each elementary step requires $O(w)$ work; a Life step requires $O(hw)$ work. Storing T generations requires $O(Thw)$ space in two dimensions. The two-million-cell spacetime cap bounds history storage; the engine renders through Canvas rather than allocating a DOM element per cell.

**Exercise.** Compare Rule 90 under fixed and periodic boundaries. Explain why two finite grids can diverge after the expanding pattern first reaches an edge. Then construct a still life and a blinker and verify their periods.

[Cellular engine](../src/engine/cellular.js) · [Native kernels](native-engine.md) · [Tests](../tests/computability.test.js) · [Roadmap](roadmap.md).

The finite model checker in the next chapter also studies graph evolution, but it asks whether temporal statements hold rather than simply displaying trajectories.
