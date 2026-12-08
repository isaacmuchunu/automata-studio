# 04 · Turing machines: the limits of mechanical computation

[Contents](README.md) · Previous: [Context-free computation](context-free.md) · Next: [Cellular automata](cellular-automata.md)

## 4.1 From a stack to a tape

A pushdown automaton can read and modify only the top of its stack. Imagine instead a machine with a pencil, an indefinitely extensible strip of paper, and the ability to move left or right. It can revisit information it has already written. This is the central idea of a Turing machine, introduced by Alan Turing to make the intuitive idea of effective computation mathematically precise.

The machine is deliberately simple. Its power comes not from sophisticated instructions but from composing simple instructions with unbounded memory.

## 4.2 Formal model

The single-tape version can be described by

$$
M=(Q,\Sigma,\Gamma,\delta,q_0,q_{\mathrm{acc}},q_{\mathrm{rej}}).
$$

Here $Q$ is the finite control, $\Sigma$ the input alphabet, $\Gamma$ the tape alphabet containing a distinguished blank, and $\delta$ the transition function. The simulator generalizes to $k$ tapes and permits a stationary move:

$$
\delta:Q\times\Gamma^k\longrightarrow
2^{Q\times\Gamma^k\times\{-1,0,1\}^k}.
$$

For a deterministic machine there is at most one successor for every state and read vector. A nondeterministic machine may offer multiple choices. The implementation treats an absent transition as a rejecting halt; explicit accepting and rejecting states have no outgoing transitions.

### 4.2.1 Configurations

A complete configuration is

$$
C=(q,(h_1,\ldots,h_k),(T_1,\ldots,T_k)).
$$

Each head coordinate $h_i$ is an integer, and each tape function $T_i:\mathbb{Z}\to\Gamma$ is blank outside finitely many cells at any finite execution step. Instead of allocating an infinite array, the engine stores only nonblank cells in sparse maps. Writing blank removes an entry. The input occupies tape one starting at coordinate zero; all heads begin at zero.

## 4.3 Worked example: unary increment

Unary notation represents three by 111. To add one, scan right until the first blank, replace it with 1, and halt.

| Control | Read | Write | Move | Next |
|---|---|---|---|---|
| scan | 1 | 1 | +1 | scan |
| scan | blank | 1 | 0 | accept |

The machine consumes three scan transitions and one writing transition, leaving 1111. For an input of length n it executes $n+1$ transitions.

Open the Turing laboratory and select **Unary increment**. The tape view moves with the head, while the full sparse tape is retained internally. The two-tape copy example shows how a simultaneous read/write vector can transfer binary tokens to a second tape.

## 4.4 Search, halting and recurrence

For nondeterminism, breadth-first search explores complete configurations and stores parent pointers. An accepting branch proves membership; BFS finds a shortest accepting path among explored configurations. Identical configurations have identical possible futures, so deduplication is valid.

Suppose a deterministic computation reaches the same full configuration twice:

$$
C_i=C_j,\qquad i<j.
$$

Because its transition rule is deterministic, all later configurations repeat with period $j-i$. This is sufficient evidence of nonhalting. It is not sufficient merely to see the same state or the same visible tape window. Nor does a recurrence of one nondeterministic branch establish that every branch fails.

### 4.4.1 Why the halting problem is different

Assume a program could decide whether every program halts on every input. One could construct a program that, on its own description, runs forever when the supposed decider predicts halting, and halts otherwise. Either prediction contradicts the program's behavior. This diagonal argument is why a general halting decider cannot exist.

Automata Studio therefore distinguishes acceptance, rejection, exact deterministic recurrence and resource exhaustion. A computation that keeps moving right on a blank tape may never repeat a configuration, yet may also never halt. Reaching a step bound cannot settle its fate.

## 4.5 Complexity and bounded enumeration

With branching factor b and depth d, search can retain $O(b^d)$ configurations. If a configuration has at most c stored cells, its sparse-copy and canonicalization costs include $O(c\log c)$ coordinate sorting plus tape and head processing. These are structural bounds, not benchmark measurements.

The reported space metric is the sum of visited head spans:

$$
S_{\mathrm{span}}=\sum_{i=1}^{k}
(\max h_i-\min h_i+1).
$$

Unvisited preloaded cells do not count toward that metric. It is not the only convention for measuring Turing-machine space.

The shortlex enumerator tests words in order of nondecreasing length and then alphabet order. Each run is bounded, and unknown outcomes are retained. This is not an unrestricted dovetailing enumerator or an explicitly encoded universal Turing machine.

## 4.6 Exercises and engineering connections

1. Modify unary increment to erase one digit when the input is nonempty.
2. Compare a stationary loop with a machine that moves indefinitely to the right. Why can only the first be certified by exact recurrence?
3. Design a two-tape machine that copies a word and then returns both heads to the beginning.

The [interpreter](../src/engine/turing.js), [typed contract](../src/engine/turing.d.ts), [computability tests](../tests/computability.test.js) and [verification chapter](formal-verification.md) distinguish bounded simulation from exact finite-state model checking. An encoded universal machine and native TM port remain on the [roadmap](roadmap.md).
