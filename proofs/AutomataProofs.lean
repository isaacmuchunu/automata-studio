import Std

/-!
# Abstract executable specifications
These theorems concern Lean definitions, not the unverified JavaScript or Rust
implementations. A future refinement proof must relate their serialized models
and operational semantics. There are no admitted proof obligations here.
-/
namespace AutomataProofs

universe u v w

/-- A total transition function extended to finite words. -/
def run {Q : Type u} {A : Type v} (delta : Q → A → Q) (q : Q) : List A → Q
  | [] => q
  | a :: rest => run delta (delta q a) rest

/-- Splitting a word into two pieces does not change its computation. -/
theorem run_append {Q : Type u} {A : Type v}
    (delta : Q → A → Q) (q : Q) (xs ys : List A) :
    run delta q (xs ++ ys) = run delta (run delta q xs) ys := by
  induction xs generalizing q with
  | nil => rfl
  | cons a xs ih =>
    simp only [List.cons_append, run]
    exact ih (delta q a)

/-- A product machine really runs both components on the same word. -/
theorem run_product {Q : Type u} {R : Type v} {A : Type w}
    (dQ : Q → A → Q) (dR : R → A → R)
    (q : Q) (r : R) (xs : List A) :
    run (fun (p : Q × R) a => (dQ p.1 a, dR p.2 a)) (q, r) xs =
      (run dQ q xs, run dR r xs) := by
  induction xs generalizing q r with
  | nil => rfl
  | cons a xs ih =>
    simp only [run]
    exact ih (dQ q a) (dR r a)

/-- State relabeling/quotienting preserves execution if transitions commute. -/
theorem run_morphism {Q : Type u} {R : Type v} {A : Type w}
    (dQ : Q → A → Q) (dR : R → A → R) (f : Q → R)
    (commutes : ∀ q a, f (dQ q a) = dR (f q) a)
    (q : Q) (xs : List A) :
    f (run dQ q xs) = run dR (f q) xs := by
  induction xs generalizing q with
  | nil => rfl
  | cons a xs ih =>
    simp only [run]
    rw [ih, commutes]

/-- Language preservation for an acceptance-preserving transition morphism.
This is a quotient correctness condition, not a proof of minimality. -/
theorem morphism_language {Q : Type u} {R : Type v} {A : Type w}
    (dQ : Q → A → Q) (dR : R → A → R) (f : Q → R)
    (acceptQ : Q → Prop) (acceptR : R → Prop)
    (commutes : ∀ q a, f (dQ q a) = dR (f q) a)
    (accepts : ∀ q, acceptQ q ↔ acceptR (f q))
    (q : Q) (xs : List A) :
    acceptQ (run dQ q xs) ↔ acceptR (run dR (f q) xs) := by
  rw [← run_morphism dQ dR f commutes q xs]
  exact accepts (run dQ q xs)

/-- Natural-valued ranks preclude an infinite strictly descending run. -/
theorem no_infinite_descent (r : Nat → Nat)
    (decreases : ∀ n, r (n + 1) < r n) : False := by
  have bound : ∀ n, r n + n ≤ r 0 := by
    intro n
    induction n with
    | zero => simp
    | succ n ih =>
      have h := decreases n
      omega
  have impossible := bound (r 0 + 1)
  omega

/-- Apply the descent argument to a transition relation and ranking. -/
theorem ranking_termination {Q : Type u}
    (step : Q → Q → Prop) (rank : Q → Nat)
    (decreases : ∀ a b, step a b → rank b < rank a)
    (path : Nat → Q) (follows : ∀ n, step (path n) (path (n+1))) : False := by
  exact no_infinite_descent (fun n => rank (path n))
    (fun n => decreases (path n) (path (n+1)) (follows n))

end AutomataProofs
