# 10A · Mathematical logic: statements, predicates and quantifiers

[Contents](README.md) · Next: [Infinite words and LTL](linear-temporal-logic.md) · Related: [SAT and SMT](sat-and-smt-solving.md)

## 10A.1 From statements to predicates

A proposition is a statement with a truth value. A predicate depends on an object: "x is accepting" is not a complete statement until x is specified. Logic gives us precise rules for combining statements and quantifying over objects.

Suppose a finite machine has two states a and b, and only a is accepting. Interpret the predicate P as the set containing a. Then P(a) is true and P(b) is false. The sentence "some state is accepting" becomes

$$
\exists x\,P(x).
$$

The sentence "every state is accepting" becomes

$$
\forall x\,P(x).
$$

The first is true in this structure and the second false.

## 10A.2 Structures and interpretation

A first-order relational structure supplies a nonempty domain D and an interpretation of each relation. A binary relation is a subset of $D\times D$, such as a machine's transition relation. Equality means the two terms denote the same object. Variables obtain their values from a bound-variable environment.

Quantifiers have concrete meanings in a finite structure: enumerate each domain element and require every instance for universal quantification, or at least one instance for existential quantification. Nested quantifiers can be expensive: k nested quantifiers over n objects may require $O(n^k)$ evaluations.

## 10A.3 Laboratory exercise

Open Predicate logic in the formal methods workbench. The default finite structure contains a and b, with a unary relation P containing only a. Its JSON formula uses an exists node, a variable name x and a relation atom. Evaluate it; then change exists to forall and compare the result.

Try a binary relation for graph edges. The sentence

$$
\forall x\,\exists y\,R(x,y)
$$

says every vertex has an outgoing edge. It is not the same as asking whether some one vertex receives an edge from every vertex. The order of quantifiers matters.

## 10A.4 Scope

The evaluator supports closed first-order formulas with relation atoms, equality, Boolean connectives, constants and nested quantifiers over an explicitly finite domain. It validates arities and bindings before evaluation and reports budget exhaustion separately. It does not decide arbitrary first-order validity or synthesize models over an unspecified domain.

[Engine](../src/engine/formal-foundations.js) · [Tests](../tests/formal-foundations.test.js) · [Formal methods workbench](../src/FormalMethodsWorkbench.tsx).
