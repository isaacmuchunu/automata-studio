# 03 · Context-free computation: when memory must grow

[Contents](README.md) · Previous: [Regular languages](regular-languages.md) · Next: [Turing machines](turing-machines.md)

## 3.1 The limits of finite memory

Consider balanced parentheses. To recognize arbitrarily deep nesting, a machine must remember how many opening parentheses have not yet been matched. No fixed finite collection of states suffices for unbounded nesting. A context-free grammar describes recursive structure directly; a pushdown automaton provides the stack memory needed to recognize it.

The classic example is

$$
L=\{a^n b^n:n\geq0\}.
$$

A grammar generates this language with $S\to aSb\mid\varepsilon$. Each application wraps one a and b around a smaller valid word. The derivation

$$
S\Rightarrow aSb\Rightarrow aaSbb\Rightarrow aabb
$$

illustrates recursion without any machinery for counting explicitly.

## 3.2 Context-free grammars

A grammar is $G=(V,\Sigma,P,S)$, where variables $V$ and terminal tokens $\Sigma$ are disjoint, $P$ contains rules $A\to\alpha$ with $A\in V$ and $\alpha\in(V\cup\Sigma)^*$, and $S$ is the start variable. A word is generated if $S\Rightarrow^*w$ for a terminal word w.

The engine uses arrays of tokens, so id is a single terminal rather than two characters. An empty RHS denotes epsilon, and null is reserved for end of input (EOF) in parsing tables.

### 3.2.1 Fixed-point analysis

A nullable variable can derive the empty word; a productive variable can derive some terminal word; a reachable variable occurs in a sentential form derived from the start. These properties propagate monotonically through rules until no set grows.

For nullable variables, initialize $N_0=\varnothing$ and iterate

$$
N_{i+1}=N_i\cup\{A:A\to\alpha,\ \alpha\in N_i^*\}.
$$

Because V is finite, iteration reaches the least fixed point. FIRST records the terminals that can begin a derived word, with nullability tracked separately. FOLLOW records what may appear immediately after a variable, including EOF after the start.

For $S\to AB$, $A\to a\mid\varepsilon$, $B\to b$, FIRST(S) contains both a and b: A may disappear, exposing B. FOLLOW(A) contains b.

### 3.2.2 Normal forms

Chomsky normal form (CNF) uses $A\to BC$ or $A\to a$, with a possible epsilon rule at a fresh start. Introduce that start, remove nullable variants and unit chains, remove useless symbols, lift terminals in long rules, and binarize long right-hand sides. Each step preserves the terminal language even though the derivation structure changes.

For example, $S\to aSb$ becomes binary by introducing variables for a and b and an auxiliary variable for the suffix. This restriction makes substring dynamic programming possible.

Greibach normal form (GNF) requires $A\to aA_1\cdots A_k$ (and the permitted start epsilon). The engine eliminates left recursion and expands leading variables, then lifts suffix terminals. Residual cycles or budget exhaustion are reported rather than emitting invalid GNF.

### 3.2.3 Preparing a predictive grammar

Left recursion such as $A\to A\alpha\mid\beta$ is problematic for naive recursive descent. The implementation uses ordered substitution for indirect recursion and a helper variable R for the direct case:

$$
A\to\beta\mid\beta R,\qquad R\to\alpha\mid\alpha R.
$$

This encodes zero or more alpha repetitions without a nullable helper. It preserves language, not necessarily parse trees or associativity. Left factoring extracts a shared prefix into a rule and introduces a variable for the alternative suffixes. Neither transformation alone guarantees LL(1).

## 3.3 Pushdown automata

A PDA is a finite control with a stack. Its transition relation has the form

$$
\delta:Q\times(\Sigma\cup\{\varepsilon\})\times\Gamma
\to 2^{Q\times\Gamma^*}.
$$

A rule examines the top stack symbol, consumes one input token or epsilon, pops that symbol and pushes a replacement sequence. The implementation stores stacks bottom-to-top and treats the first symbol of the replacement as the new top. Acceptance requires all input consumed and the chosen criterion (empty stack, final state, or both).

### Worked example: aabb

A direct PDA pushes one marker for each a, switches to a popping phase upon reading b, and pops a marker for each b. After aabb, the two pushed markers have both been removed. An extra b cannot match a marker, and an extra a leaves an unmatched marker. The CFG-to-PDA construction is more general: place S on the stack; replace a variable by any of its production RHSs without consuming input; match and pop terminals against the input.

The unprocessed stack is the suffix of a leftmost derivation. This invariant explains why the construction recognizes the CFG's language.

The NPDA engine searches configurations $(q,i,\gamma)$ by breadth-first search. Identical configurations have identical futures, so deduplication is sound. A finite accepting witness proves membership. Exhausting all reachable configurations without pruning proves nonmembership; pruning due to a stack or configuration budget is inconclusive.

## 3.4 General parsing

A recognizer answers yes or no; a parser also explains structure with a derivation tree.

### 3.4.1 Earley chart parsing

The item $[A\to\alpha\mathbin{\bullet}\beta,i]$ in chart j says the recognized prefix alpha spans positions i through j. Prediction introduces rules for the variable after the dot; scanning consumes a matching terminal; completion advances items waiting for a completed constituent. Nullable completion works in both arrival orders. Item deduplication ensures a finite chart; the engine retains one finite tree witness, not every ambiguous parse.

### 3.4.2 CYK dynamic programming

First transform the grammar to CNF. Let $C_{i,j}$ contain variables deriving the substring from i to j (exclusive). Seed length-one cells with terminal productions, then compute

$$
C_{i,j}=\{A:\exists k,\ i<k<j,\ A\to BC,\
B\in C_{i,k},C\in C_{k,j}\}.
$$

Increasing substring length establishes the invariant by induction. A word is accepted exactly when S is in the full-span cell; empty input is handled separately. Backpointers yield a parse tree in the transformed grammar.

## 3.5 Predictive and shift-reduce parsing

LL(1) examines one lookahead token. Add a production to table cells for FIRST of its RHS, and if nullable, FOLLOW of its LHS. Multiple entries constitute a conflict. A predictive parser expands the stack top using the unique table entry or matches a terminal.

LR parsing works in the opposite direction: it shifts tokens and reduces recognized right-hand sides. An LR item marks how far a production has been recognized. Closure adds items for a variable after the dot, and GOTO advances and closes items. LR(0) reduces without lookahead, SLR uses FOLLOW, canonical LR(1) propagates explicit lookaheads via FIRST of the suffix plus lookahead, and LALR merges canonical states with equal LR(0) cores.

For the expression grammar $E\to E+T\mid T$, $T\to T*F\mid F$, $F\to id$, the parse of id+id*id groups the multiplication beneath T. The grammar itself expresses precedence; no arbitrary conflict resolution is necessary.

ACTION cells retain every competing action; GOTO chooses the state after a reduction. A conflicting deterministic parser refuses to run, which is distinct from the grammar rejecting the word.

## 3.6 Complexity, practice and limits

For fixed grammars, classical Earley and CYK recognition are cubic in input length in the general case; deterministic LL/LR execution is linear under standard assumptions. The current witness-building and chart scans have additional implementation costs. Canonical LR(1) and grammar normalization may grow exponentially. LALR is built from canonical LR(1) rather than direct lookahead propagation.

Open the context-free laboratory. Use the balanced-word grammar, run Earley and CYK, inspect the witness trees, then convert to PDA and follow the accepting stack trace. Compare the arithmetic and ambiguous concatenation examples in the LR table.

**Exercise.** Find FIRST and FOLLOW for $S\to aSb\mid\varepsilon$. Why is it LL(1)? Explain why a conflict in an LR table does not prove that a language is not context-free.

[CFG engine](../src/engine/cfg.js) · [PDA](../src/engine/pda.js) · [Parsers](../src/engine/parsing.js) · [Cross-model tests](../tests/context-free.test.js) · [Roadmap](roadmap.md).

PDA-to-CFG conversion, GLR and packed parse forests remain future work. The next chapter removes even the stack-access restriction by introducing general-purpose tapes.
