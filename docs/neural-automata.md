# 07 · Learning automata: from examples to machines

[Contents](README.md) · Previous: [Formal verification](formal-verification.md) · Next: [Native engine](native-engine.md)

## 7.1 What does it mean to learn a language?

So far, we have supplied a machine and asked what it recognizes. Now reverse the problem. Suppose a teacher answers whether a word belongs to an unknown regular language. Can a learner discover a finite automaton that makes the same decisions? This is grammatical inference, a meeting point between automata theory and machine learning.

There are two distinct notions of success. A model may predict unseen examples accurately, or it may recognize exactly the same language on every possible word. The second claim is much stronger. The workbench implements two learners so that we can investigate this difference experimentally.

## 7.2 Angluin's L-star algorithm

A membership query returns $T(w)=\mathbf{1}[w\in L]$. An equivalence query compares a proposed DFA with the teacher and returns either equivalence or a distinguishing word. In the laboratory the teacher is a known DFA; the learner uses the two query interfaces rather than directly copying its transition graph.

### 7.2.1 Observation tables

Let S be a prefix-closed collection of access words and E a suffix-closed collection of distinguishing experiments. Define the observation row of a prefix by

$$
\operatorname{row}(s)=(T(se))_{e\in E}.
$$

Initially both sets contain only $\varepsilon$. The table contains rows for S and the one-symbol extensions of S. It is **closed** when every extension has an equal row represented in S, and **consistent** when equal rows have equal successor rows under every symbol.

A closure violation adds an access word; a consistency violation adds a distinguishing suffix. Once both conditions hold, distinct rows form the hypothesis states. The initial row is that of the empty word, acceptance is its empty-suffix observation, and transitions follow extended rows.

### Worked example: parity

The language of binary words with an even number of ones accepts the empty word and rejects 1. The initial row cannot represent both observations; closure introduces a second access word. Reading 1 toggles the two rows, and reading 0 preserves them. The resulting hypothesis is the familiar two-state parity DFA.

An exact equivalence query either certifies the hypothesis or supplies a shortest counterexample. Adding all prefixes of that word exposes missing distinctions. With an exact teacher, L-star terminates for regular languages under its usual assumptions; the laboratory also imposes explicit budgets for membership queries, prefix count and equivalence rounds.

## 7.3 A differentiable finite-state model

What if we cannot ask an exact equivalence oracle during training? We can still fit a model to labeled examples. Instead of a hard state, maintain a probability distribution over k latent states.

For each symbol a, learn a matrix of logits $Z_a$. Its row-wise softmax is a stochastic transition matrix:

$$
(T_a)_{ij}=
\frac{\exp((Z_a)_{ij})}{\sum_{\ell=1}^{k}\exp((Z_a)_{i\ell})}.
$$

Starting at the first state, let $h_0=e_1$ be a one-hot row vector. For $w=a_1\cdots a_n$,

$$
h_t=h_{t-1}T_{a_t},\qquad
p(w)=h_n f,\qquad f_i=\sigma(b_i).
$$

The vector f contains accepting probabilities, produced by sigmoid logits b. Every transition preserves nonnegative mass and total mass one. Hence p(w) is in the unit interval. This is a differentiable stochastic automaton, not an unrestricted recurrent neural network.

### 7.3.1 Objective and reverse-mode differentiation

Given labeled words $(w,y)$, optimize binary cross-entropy. An affine probability floor avoids evaluating the logarithm at zero:

$$
q=\epsilon+(1-2\epsilon)p(w),\qquad
\ell=-y\log q-(1-y)\log(1-q).
$$

The derivative with respect to p is

$$
\frac{\partial\ell}{\partial p}
=(1-2\epsilon)\frac{q-y}{q(1-q)}.
$$

Backpropagation through the recurrence sends the gradient through each transition matrix. For one occurrence of a, the gradient with respect to a row of logits is

$$
\frac{\partial\ell}{\partial z_{ij}}=
h_i T_{ij}\left(g_j-\sum_rT_{ir}g_r\right),
$$

where g is the adjoint of the next-state distribution. Repeated symbols accumulate gradient contributions across time. Acceptance logits use the sigmoid derivative $f_i(1-f_i)$.

The implementation performs full-batch Adam with deterministic seeded initialization. It tests these analytical derivatives against central finite differences, which are independent numerical approximations. Training minimizes empirical loss; nonconvex optimization does not guarantee recovery of the teacher.

## 7.4 Extraction and the difference between accuracy and equivalence

Make a hard DFA by selecting the largest transition probability in each row and accepting states whose probability is at least 1/2. This discretization can change the recognized language.

Training uses words up to a configured maximum length. The held-out set uses strictly longer words, so there is no overlap. Report neural accuracy and extracted-DFA accuracy separately. Finally run exact DFA equivalence checking from [Chapter 1](finite-automata.md). A single counterexample is sufficient to refute equivalence, even after perfect held-out accuracy.

## 7.5 Reproducible experiments

Open the inference laboratory and use the default parity teacher. Run L-star and inspect the observation-table statistics. Train the soft model with two or three latent states, then repeat with another seed. Observe the loss curve, held-out accuracy and exact equivalence result. Try the regex teacher (0|1)*01.

Record teacher definition, seed, latent state count, epochs, learning rate, training/test lengths and result. The tests enumerate all 64 complete two-state binary DFAs for exact inference, compare gradients numerically and verify repeatability and split size. Finite samples do not establish generalization to arbitrary lengths.

The cost of a forward pass is $O(nk^2)$, with a similar backward cost and $O(nk)$ stored activations. Full-batch training scales with the sum of word lengths and epoch count. Enumeration grows exponentially in alphabet size and word length. Both training and enumeration have explicit work limits.

**Exercise.** Compare two seeds with equal training accuracy but different exact-equivalence outcomes. Find the shortest counterexample and explain why it was absent from training.

[Inference engine](../src/engine/neural.js) · [Types](../src/engine/neural.d.ts) · [Tests](../tests/neural.test.js) · [Workbench](../src/NeuralWorkbench.tsx) · [Roadmap](roadmap.md).

Further reading: Dana Angluin, *Learning Regular Sets from Queries and Counterexamples* (1987); D. P. Kingma and J. Ba, *Adam: A Method for Stochastic Optimization* (2014). The present implementation is CPU-first; active learning from external services and extraction from arbitrary pretrained RNNs are not implemented.
