# Context-free computation laboratory

[Documentation index](README.md) · Previous: [Regular languages](regular-languages.md) · Next: [Turing machines](turing-machines.md) · [Architecture](architecture.md)

## Data model and contracts

A CFG is (V, Σ, P, S), represented by disjoint arrays of nonempty symbol
strings, a distinguished start variable and productions with token-array
right-hand sides. An empty RHS denotes epsilon; null denotes the end marker
in parser tables. Multi-character tokens are atomic. The UI takes JSON
rather than inferring token boundaries from text.

The three result categories rejected, conflicting and resource-limited are
distinct. An exhausted search budget is not a negative membership proof.
A conflicting deterministic parsing table does not imply rejection by the CFG.

## Grammar analysis and transformations

Nullable, productive, reachable, FIRST and FOLLOW are monotone least fixed
points over finite sets. Nullability of a sequence requires every member
to be nullable; productivity allows terminals and productive variables.
FIRST propagates through nullable prefixes; FOLLOW propagates FIRST of
suffixes and the LHS FOLLOW when the suffix is nullable.

Simplification first removes nonproductive symbols, then unreachable ones.
For CNF, introduce a fresh start, enumerate nullable-deletion variants,
eliminate unit chains by graph reachability, lift terminals in long RHSs
and split long productions into binary chains. The fresh start may derive
epsilon and never occurs on a RHS. Each transformation preserves the
terminal language: nullable deletion encodes the omitted epsilon derivations;
unit closure encodes all finite chains of unit productions; lifting and
binarization replace production fragments by equivalent derivations.

Left recursion elimination first removes epsilon and unit productions
(except fresh-start epsilon). Process variables in a fixed order, substituting
earlier leading variables. For direct recursion A -> A alpha | beta, use
A -> beta | beta R and R -> alpha | alpha R with all alternatives, encoding
zero or more repetitions without introducing a nullable helper.
The transformation preserves language, not parse trees or associativity.
Left factoring extracts shared prefixes and introduces a suffix variable;
it does not guarantee that the resulting grammar is LL(1).

GNF uses the left-recursion-free grammar, expands leading variables with
memoized substitution and lifts terminals in suffix positions. The final
invariant is A -> a V* or fresh-start epsilon. A residual leading cycle or
expansion-budget breach is reported rather than returning an invalid GNF.
The implementation is a bounded transformation, not an unrestricted
normal-form theorem prover. Nullable deletion and substitution may have
exponential output. Each transformation phase caps intermediate expansions.

## Pushdown automata

A configuration is (state, input position, stack). The stack is represented
bottom-to-top. Each transition matches the top symbol, consumes either one
terminal token or epsilon, pops that symbol, then replaces it with a list
whose first symbol becomes the top. No transition can fire on an empty
stack in this model. Acceptance requires all input consumed and the selected
criterion: empty stack, final state, or both.

The CFG-to-NPDA construction has one control state and initializes the
stack with S. Each grammar rule yields an epsilon replacement A -> alpha;
each terminal yields a consuming pop rule. The stack represents the
unprocessed suffix of a leftmost derivation, so accepting executions
correspond to terminal derivations, and vice versa.

BFS deduplicates complete configurations. A finite accepting path is a
certificate of membership; queue exhaustion with no pruned configuration
certifies rejection. If a configuration is pruned by the stack or queue
budget, failure to find acceptance is inconclusive. BFS reconstructs a
shortest accepting path in transition count among explored configurations.
Worst-case reachable configuration count grows exponentially with the stack
bound; unrestricted epsilon stack growth can make naive exploration infinite.

## Parsing

### Earley

An item [A -> alpha . beta, i] in chart j represents a partial derivation
whose recognized prefix spans input positions i..j. Prediction, scanning and
completion saturate the chart. Same-position completed nullable items are
considered from both arrival orders. Item identity is production, dot and
origin; a single finite derivation witness is retained, not a packed forest.
For fixed grammar, classical Earley recognition is cubic in input length
in the general case; this implementation uses straightforward list scans
and stores witness references, so constants and grammar-dependent costs
differ from optimized recognizers. An item budget bounds chart storage.

### CYK

Convert to CNF; record variables deriving each nonempty substring, using
terminal productions on length one and binary production joins across every
split. The inductive invariant is exact substring derivability. Empty
input is handled separately. A backpointer yields one parse tree in the
CNF grammar, not in the original grammar. Classical CYK is cubic in input
length for fixed grammar; this sparse implementation joins variable sets,
and bounds chart entries and combinations.

### LL(1)

For A -> alpha, add the production to cells for FIRST(alpha), and if alpha
is nullable, FOLLOW(A). Multiple distinct productions are retained as
conflicts. The predictive parser expands the stack top or matches a
terminal. It refuses conflicting tables rather than silently choosing a rule.

### LR family

Augment the grammar with a fresh start. LR(0) closure adds productions
for a variable after the dot; GOTO advances matching items and closes.
LR(1) closure propagates FIRST(beta a) to predicted items. Canonical item
sets are deduplicated by sorted item identities. LR(0) reduces on all
terminals and EOF; SLR reduces on FOLLOW(lhs); LR(1) reduces on the item's
lookahead. LALR merges canonical LR(1) states with identical LR(0) cores,
unioning lookaheads and checking consistency of remapped transitions.

ACTION cells preserve competing shifts/reductions. GOTO maps state and
variable to state. During a reduce, pop the RHS length from the state and
tree stacks, form the parent witness, then follow GOTO. Accept is the
completed augmented item on EOF. Canonical LR(1) can be exponentially
larger than LR(0); state and closure-item budgets bound construction.
The LALR implementation builds canonical LR(1) first and therefore is not
the more scalable direct-lookahead-propagation algorithm.

## Verification and limitations

Regression tests check production validity and yield of parse witnesses,
Earley/CYK/NPDA agreement, finite-language oracles, transformation
preservation, nullable cycles, LR(1)-not-SLR and LR(1)-not-LALR examples,
conflicts and budget outcomes. These tests and invariants are evidence,
not a machine-checked proof. No parse forest, GLR parser, precedence
resolution, PDA-to-CFG conversion or unrestricted PDA decision algorithm
is implemented. The browser workbench limits input to 100 tokens and
offers configurable PDA bounds. Rust and Tauri remain future work.

## Source and verification links

[CFG engine](../src/engine/cfg.js) · [PDA engine](../src/engine/pda.js) · [Parsing engine](../src/engine/parsing.js) · [Workbench](../src/ContextWorkbench.tsx) · [Cross-model tests](../tests/context-free.test.js) · [Verification plan](verification-plan.md) · [Roadmap](roadmap.md)
