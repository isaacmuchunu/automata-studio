# 04 · Turing machines and computability

[Documentation index](README.md) · Previous: [Context-free computation](context-free.md) · Next: [Cellular automata](cellular-automata.md)

## 1. Computational model

A k-tape Turing machine has a finite control Q, input alphabet Σ, tape alphabet Γ containing Σ and a distinguished blank not in Σ, start state, accepting and rejecting sets, and a transition relation. A transition reads a k-symbol vector, writes a k-symbol vector, changes state and moves each head by −1, 0 or +1. Determinism requires at most one transition per (state, read-vector). The machine accepts by reaching an accepting state; an explicit rejecting state or missing transition is a rejecting halt. Halting states have no outgoing rules.

### 1.1 Configuration and tape encoding

A configuration consists of control state, head coordinates and k tape functions from integers to Γ. Only nonblank cells are stored, using maps keyed by signed integer coordinates. Initially the input tokens occupy tape 1 starting at zero, all other cells are blank, and every head is at zero. Writing blank deletes the sparse entry. Canonical configuration identity serializes state, head coordinates and sorted nonblank entries; metrics and history do not affect the future.

### 1.2 Input schema

```json
{
  "states": ["scan", "accept"],
  "inputAlphabet": ["1"],
  "tapeAlphabet": ["1", "_"],
  "blank": "_",
  "tapes": 1,
  "start": "scan",
  "accept": ["accept"],
  "reject": [],
  "deterministic": true,
  "transitions": [
    {"from":"scan","read":["1"],"to":"scan","write":["1"],"move":[1]},
    {"from":"scan","read":["_"],"to":"accept","write":["1"],"move":[0]}
  ]
}
```

Input is a JSON token array, e.g. ["1","1","1"]. The machine appends one unary digit. The workspace also includes a two-tape copy example and an exact loop example.

## 2. Execution algorithms

### 2.1 Configuration-space search

Compile transitions by the pair (state, read-vector). BFS starts with the initial configuration, checks halting states, computes successors and deduplicates by complete configuration identity. Parent pointers reconstruct a shortest accepting path in transition count among explored configurations. Sparse tape copies ensure branching cannot mutate its siblings. BFS gives a finite accepting witness if one is found within limits.

### 2.2 Exact deterministic recurrence

If a deterministic computation repeats the identical configuration, its entire future repeats by determinism. This is sufficient evidence of nonhalting for that input. A repeated state alone, or the same local tape window, is not sufficient. A nondeterministic recurrence is only a redundant search configuration, since other branches may accept. If the entire reachable configuration graph is finite, fully explored and has no accepting state, the input is outside the recognized language even if some branches cycle.

### 2.3 Bounded halting analysis

The halting problem is undecidable for arbitrary machines and inputs. The implementation does not attempt to decide it. Bounds cover transition depth, number of retained configurations, visited tape span/nonblank cells and displayed trace length. Pruned computations produce a limit outcome when no accepting witness is found. Exact deterministic recurrence produces loop; this is not a universal nonhalting detector.

### 2.4 Shortlex enumeration

Enumerate input words in nondecreasing length and alphabet order, applying the bounded interpreter to each. Preserve accepted, rejected, loop and limit outcomes; do not infer nonmembership from exhaustion. This is bounded word enumeration, not an unbounded language enumerator.

## 3. Complexity and measurements

For a computation of depth d, branching factor b, k tapes and maximum c stored cells, BFS may retain O(b^d) configurations. Each successor copies sparse tape maps and canonicalization sorts cell coordinates, with a worst-case O(c log c + k) per successor plus serialization costs. Memory scales with retained configurations and their tape contents. The implementation reports transitions in the returned witness and the sum of visited head spans across tapes. This span metric excludes unvisited preloaded input cells; it is not a universal definition of Turing-machine space complexity.

## 4. Workbench

Open Computation lab → Turing machines. Edit the JSON, select an input and execution bound, execute, then inspect previous/next tape snapshots with head coordinates. Shortlex enumeration reports individual outcomes. The graphical tape shows a finite window around each head; the engine retains the complete sparse configuration.

## 5. Verification and limitations

The [computability tests](../tests/computability.test.js) check unary increment, binary copying across two tapes, negative coordinates, deterministic recurrence, nondeterministic acceptance despite a cycle, invalid inputs and bounds. The interpreter is a programmable simulator, not an explicitly encoded universal Turing machine construction. Multitrack encoding, an independent universal-machine tape program, reversible execution and complexity benchmarking remain future work.

[Implementation](../src/engine/turing.js) · [Type contract](../src/engine/turing.d.ts) · [UI](../src/ComputationWorkbench.tsx) · [Roadmap](roadmap.md)
