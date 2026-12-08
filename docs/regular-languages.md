# 02 · Regular languages: from expressions to machines

[Contents](README.md) · Previous: [Finite automata](finite-automata.md) · Next: [Context-free computation](context-free.md)

## 2.1 A language is not a machine

The previous chapter showed how a graph can recognize a language. But sometimes an algebraic description is easier. The expression $(0\mid1)^*01$ says: choose any finite binary prefix, then append 01. It describes exactly the language of words ending in 01, regardless of which machine recognizes them.

Three basic operations suffice to build regular languages from finite alphabets:

$$
A\cup B,\qquad AB=\{xy:x\in A,y\in B\},\qquad
A^*=\bigcup_{k\geq0}A^k.
$$

The zero-fold concatenation is $A^0=\{\varepsilon\}$, which explains why Kleene star always includes the empty word. The empty language $\varnothing$ contains no words; it is not the same as $\{\varepsilon\}$.

## 2.2 Reading an expression

The formal expression dialect uses union, implicit concatenation, grouping and postfix repetition. A backslash quotes the next Unicode code point. Whitespace is literal. The special characters epsilon and empty-set denote their mathematical meanings unless escaped.

Postfix operators bind most tightly, followed by concatenation and then union. Thus a|bc* means either a or b followed by zero or more c characters, not (a|b)c*.

The grammar is:

~~~ebnf
union  ::= concat ("|" concat)*
concat ::= repeat+
repeat ::= atom ("*" | "+" | "?")*
atom   ::= literal | "ε" | "∅" | "(" union ")"
~~~

A recursive descent parser turns the tokens into an abstract syntax tree (AST). The AST records the intended structure independently of the original parentheses. Empty alternatives and groups are rejected; use explicit epsilon. This is not PCRE: no backreferences, lookaround, anchors or character classes.

## 2.3 Thompson's construction

Rather than invent a new NFA for every expression, construct a small graph for each AST node and combine these graphs. Every fragment has an entry and exit. The essential invariant is:

> A word belongs to the expression if and only if it labels a path from its fragment's entry to its exit, ignoring epsilon edges.

The literal fragment contains one labeled edge. Epsilon contains an epsilon edge, whereas the empty language has no connecting path. Concatenation links fragment exits to entries in series. Union places alternative fragments in parallel. A star adds a bypass for zero repetitions and a feedback path for another repetition.

### Worked example: (a|b)c

First build the fragments for a and b. Add a common entry and exit, connecting the alternatives by epsilon edges. Then connect the common exit to the entry of the c fragment. Every path through the resulting machine consumes exactly ac or bc; no other path can reach the final exit.

An induction on the AST proves the fragment invariant. For $n$ AST nodes this implementation allocates exactly $2n$ states and $O(n)$ edges. Diagnostic serialization can add further work. Subset construction and minimization from [Chapter 1](finite-automata.md) turn this NFA into a compact DFA.

## 2.4 Regular language algebra

What if we want a word to satisfy two expressions simultaneously? Run the corresponding DFAs together. A state in the product records the pair of their current states:

$$
Q_P=Q_A\times Q_B,\qquad
\delta_P((p,q),a)=(\delta_A(p,a),\delta_B(q,a)).
$$

For intersection, both component states must accept. Union requires either; difference requires the first but not the second; symmetric difference requires exactly one. Complement flips acceptance after completing a machine over the chosen universe $\Sigma^*$.

### Worked example: intersection

Let $A$ recognize words ending in 01 and $B$ words beginning with 1. The word 1101 lies in their intersection; 001 lies in A but not B; 111 lies in B but not A. A product machine tracks both facts without storing the word.

The engine lifts different alphabets to their union using rejecting sinks. Explicit universes must contain all operand symbols. Reachable products have at most $(|Q_A|+1)(|Q_B|+1)$ states.

## 2.5 From a machine back to an expression

State elimination reverses the construction. Add a fresh start and final state, label edges with expressions, and let absent edges denote the empty language. Eliminating state k updates the label from i to j by

$$
R'_{ij}=R_{ij}\cup R_{ik}(R_{kk})^*R_{kj}.
$$

The first term describes paths avoiding k. The second describes paths entering k, looping there any finite number of times, and leaving. After every elimination, the labels describe paths whose internal states have already been eliminated. Once only the fresh start and final state remain, their connecting expression describes the original language.

A sparse matrix and degree-product elimination heuristic reduce practical growth, but expressions can still grow exponentially. The editor limits elimination to 32 input states and 4,096 expanded AST nodes per expression; Thompson and subset construction each have a 100-state bound. A limit is an inconclusive conversion, not a changed language.

## 2.6 Laboratory and exercises

Enter (0|1)*01 in the regular expression laboratory, inspect the tokens and tree, step through Thompson fragments, and open the minimized DFA. Use the algebra panel to intersect it with 1(0|1)*. Eliminate the resulting DFA and compare the language of the generated expression with the original.

**Exercise.** Explain why $(a^*)^*=a^*$ as languages. Then compare $a^*b^*$ with $(ab)^*$ by finding a shortest distinguishing word.

## 2.7 Implementation and verification

[Regex engine](../src/engine/regex.js) · [Language algebra](../src/engine/language.js) · [Regex tests](../tests/regex.test.js) · [Algebra tests](../tests/language.test.js) · [Verification plan](verification-plan.md).

The tests compare Thompson construction with an independent denotational evaluator and check elimination and Boolean identities across small exhaustive DFA domains. These are regression evidence, not machine-checked proofs. The next chapter introduces languages for which finite memory is insufficient.
