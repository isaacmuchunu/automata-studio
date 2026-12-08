# 00 · Introduction to automata theory

[Contents](README.md) · Next: [Finite automata](finite-automata.md)

## Before we begin

Imagine a door that locks when you leave a room and unlocks when you present a valid access card. The controller does not need to remember every person who has entered the building. It needs to know whether the door is currently locked, what event has occurred, and what to do next. A remarkably wide range of computing problems can be understood through this relationship between memory, events and rules.

Automata theory studies abstract machines and the kinds of computation they can perform. An automaton (plural: automata) is a mathematical model rather than necessarily a physical device. We deliberately leave out details such as processors, voltage, operating systems and programming languages so that we can reason about computation itself.

These six introductory lessons require no prior knowledge of automata. Some basic programming experience helps, but is not essential. Read in order, draw the examples by hand, and attempt the exercises before consulting the answers. Later chapters will use the same ideas in increasingly powerful models.

## Lesson 0.1 · What is a state?

### The information a machine remembers

A state is a description of the information relevant to deciding what happens next. Consider a simple security door with two possible states: Locked and Unlocked. It receives two types of event, a valid credential and a lock command. Presenting a valid credential unlocks it; issuing a lock command locks it.

| Current state | Valid credential | Lock command |
|---|---|---|
| Locked | Unlocked | Locked |
| Unlocked | Unlocked | Locked |

Notice what is absent: the identity of every visitor, how long the door has existed, and the sequence of previous commands. We have deliberately abstracted those details away. This is a simplified model, not a complete access-control security design.

A transition is a change (or permitted continuation) of state caused by an event. A self-loop is a transition that returns to the same state. Issuing a lock command when the door is already locked is an example.

~~~text
                  valid credential
          +---------------------------->
       [Locked]                     [Unlocked]
          <----------------------------+
                    lock command

       Locked loops on lock command.
       Unlocked loops on valid credential.
~~~

The state is not the event. Locked is a condition; valid credential is an input. The transition rule connects the two.

### Worked example: follow the events

Assume the door starts locked. It receives valid credential, valid credential, lock command, valid credential. The state sequence is:

| Step | Event | State afterwards |
|---|---|---|
| 0 | None (initial condition) | Locked |
| 1 | Valid credential | Unlocked |
| 2 | Valid credential | Unlocked |
| 3 | Lock command | Locked |
| 4 | Valid credential | Unlocked |

This sequence of states is a run or execution trace. Notice that four events produce five recorded states because the trace includes the initial state.

**Checkpoint.** If the door had to lock permanently after three invalid credentials, could we still use only these two states? Not if it must distinguish how many invalid attempts have occurred. We would need additional memory, represented by more states or another storage mechanism.

### From practical machines to abstract ones

Controllers, protocol handshakes, user-interface workflows and lexical analyzers can all use state-based descriptions. Some state machines produce outputs or perform actions. The recognizers introduced below have a more specific purpose: they accept or reject a completed input. An accepting state in a recognizer is not necessarily a physical actuator, nor does it necessarily stop a machine before the input ends.

## Lesson 0.2 · The vocabulary of formal languages

### Symbols and alphabets

A symbol is one atomic input unit in our chosen model. An alphabet is a finite set of such symbols. We conventionally use the Greek letter Sigma for an alphabet:

$$
\Sigma=\{0,1\}.
$$

This is the binary alphabet. We could instead choose letters, characters or abstract event names. What counts as one symbol depends on the model: a parser may treat an entire identifier as one token, while the finite-automata editor in Automata Studio treats individual Unicode code points as symbols.

A string (also called a word) is a finite ordered sequence of symbols. For the binary alphabet, 001 and 100 are different strings. Their lengths are both three. If w is a word, its length is written as $|w|$.

The empty word, written $\varepsilon$, has length zero. It is not an ordinary input character and is not the same thing as a word containing a space.

### Concatenation and repetition

Concatenating two strings means placing one after the other. If u is 10 and v is 01, uv is 1001. Concatenating the empty word does not change a string:

$$
|uv|=|u|+|v|,\qquad u\varepsilon=\varepsilon u=u.
$$

A superscript denotes repetition: $a^3=aaa$ and $a^0=\varepsilon$. This is repetition of a symbol, not numerical exponentiation.

### All possible words

The notation $\Sigma^n$ describes all words of exactly n symbols. For binary input:

$$
\Sigma^0=\{\varepsilon\},\qquad
\Sigma^2=\{00,01,10,11\}.
$$

Kleene star collects all finite lengths:

$$
\Sigma^*=\bigcup_{n\geq0}\Sigma^n.
$$

Kleene plus collects positive lengths only, so it excludes the empty word. There are $2^n$ binary words of length n, because each of the n positions offers two independent choices.

### Languages

A formal language is any set of words over an alphabet. It need not resemble spoken English, and it may be finite or infinite. For example, the set of binary words ending in 1 is

$$
L=\{u1:u\in\Sigma^*\}.
$$

Here u is any finite binary prefix, and u1 means append a final 1. The words 1, 01 and 101 belong to L. The words 0, 10 and the empty word do not. The empty language $\varnothing$ has no members, while the language $\{\varepsilon\}$ has exactly one member. This difference matters when constructing automata and regular expressions.

### Reading notation without fear

| Notation | Read as | Example |
|---|---|---|
| $\in$ | is an element of | $0\in\Sigma$ |
| $\subseteq$ | is a subset of | $L\subseteq\Sigma^*$ |
| $\cup$ | union (either set) | $\{0\}\cup\{1\}$ |
| $\cap$ | intersection (both sets) | $\{0,1\}\cap\{1\}$ |
| $\varnothing$ | empty set | a language with no words |
| $\forall$ | for every | a rule holds for every symbol |
| $\exists$ | there exists | at least one accepting run |
| $\to$ | maps to, or transitions to | meaning depends on context |

**Checkpoint.** How many words of length at most two exist over the binary alphabet? Include the empty word. The answer is not four: four counts only the words of exactly length two.

## Lesson 0.3 · Your first finite automaton

### Translating a requirement into memory

Build a machine that accepts every nonempty binary word ending in 1. What does it need to remember? Only whether the most recent symbol was 1. Before any input has been read, the answer is no.

We introduce two states:

- q0: no symbol has been read, or the last symbol was 0.
- q1: the last symbol was 1.

Every 0 moves the machine to q0. Every 1 moves it to q1. We designate q0 as the initial state and q1 as accepting.

### Reading state diagrams

In a conventional automaton diagram, a circle denotes a state, a directed arrow denotes a transition, a label denotes the consumed symbol, an incoming arrow with no source marks the initial state, and a double circle marks an accepting state.

~~~text
                      1
              +----------------->
      start -> (q0)             ((q1))
              <-----------------+
                      0

      q0 has a self-loop labelled 0.
      q1 has a self-loop labelled 1.
~~~

The parentheses here approximate circles; the double parentheses mark acceptance. The graphical DFA laboratory draws actual circles and arrows.

The same machine can be represented as a table:

| State | Read 0 | Read 1 |
|---|---|---|
| q0 (initial) | q0 | q1 |
| q1 (accepting) | q0 | q1 |

The diagram and table are two representations of the same transition rules. The table is especially useful for noticing missing or ambiguous transitions.

### Trace an input by hand

Read 1010 one symbol at a time:

| Consumed prefix | Current state |
|---|---|
| Empty | q0 |
| 1 | q1 |
| 10 | q0 |
| 101 | q1 |
| 1010 | q0 |

The machine visits an accepting state twice, yet rejects the completed word. Acceptance is determined after all input has been consumed. For 1011 the last state is q1, so the machine accepts. Empty input leaves the machine at q0 and is rejected.

**Checkpoint.** Predict the result for 0, 1, 00, 11, 001 and 110. Then verify using the transition table.

## Lesson 0.4 · From a diagram to mathematics and code

### The five components of a DFA

Our first recognizer is deterministic: for each current state and input symbol there is exactly one destination. It has finitely many states. This gives the name deterministic finite automaton (DFA).

We collect its five components into a tuple, an ordered collection of objects:

$$
M=(Q,\Sigma,\delta,q_0,F).
$$

| Component | Meaning | Ending-in-1 example |
|---|---|---|
| Q | Finite set of states | q0, q1 |
| Sigma | Input alphabet | 0, 1 |
| delta | Transition function | The four entries of the table |
| q0 | Initial state | q0 |
| F | Set of accepting states | q1 only |

The transition function takes a state and a symbol and returns one state:

$$
\delta:Q\times\Sigma\to Q.
$$

The multiplication-like sign denotes a Cartesian product: every possible state-symbol pair. For instance, $\delta(q_0,1)=q_1$ means that reading 1 while at q0 moves to q1. Totality means every pair has a defined result; determinism means there cannot be two different results for a pair.

For an entire word, the extended transition function applies the single-symbol function repeatedly:

$$
\widehat\delta(q,\varepsilon)=q,\qquad
\widehat\delta(q,wa)=\delta(\widehat\delta(q,w),a).
$$

The first equation handles no input. The second says to process the prefix w, then its final symbol a. Thus the language of the machine is

$$
L(M)=\{w\in\Sigma^*:\widehat\delta(q_0,w)\in F\}.
$$

The formula describes exactly the behavior you already traced by hand.

### A program that follows the table

~~~python
# A complete transition table for the ending-in-1 recognizer.
transitions = {
    ("q0", "0"): "q0",
    ("q0", "1"): "q1",
    ("q1", "0"): "q0",
    ("q1", "1"): "q1",
}

def recognize(word):
    state = "q0"
    for symbol in word:
        if symbol not in {"0", "1"}:
            raise ValueError("Symbol outside the alphabet")
        state = transitions[state, symbol]
    return state == "q1"

assert recognize("1011")
assert not recognize("1010")
assert not recognize("")
~~~

This is a miniature teaching implementation, not the entire studio engine. It separates invalid input from a valid word that happens to be rejected. The studio's [DFA engine](../src/engine/dfa.js) generalizes the table to user-defined machines and records traces.

### Your first laboratory

Open the DFA workbench. Create two states, name them q0 and q1, select q0 as the initial state, mark q1 accepting, and declare the binary alphabet. Enter the four transitions from Lesson 0.3. Run 1010 and 1011 and inspect their traces. Test empty input. Remove one transition and observe the validation result before restoring it.

## Lesson 0.5 · Designing machines rather than memorizing them

### Worked example: an even number of ones

The previous machine remembered the most recent symbol. This time we must remember parity: whether the number of ones encountered so far is even or odd. We do not need the exact count.

| Current state | Read 0 | Read 1 |
|---|---|---|
| E (initial, accepting) | E | O |
| O | O | E |

A zero preserves parity, and a one toggles it. The initial state accepts because zero ones is an even count.

For the word 101, the run is E, O, O, E. It accepts. For 111, it rejects. The empty word also accepts.

The design principle is to find the smallest useful summary of the input history. This summary is called an invariant when we can show that it remains correct at every processing step.

For an advanced reader, the proof is by induction on the length of the consumed prefix. The base case is E before any symbol is read. A zero leaves the number of ones unchanged, and a one increases it by one, toggling parity. Therefore the state always represents the parity of the prefix. The acceptance rule is consequently correct for every binary word, not just the examples we tested.

### A trap state

Suppose a machine recognizes exactly the word 01. A wrong symbol or an extra symbol after 01 makes acceptance impossible. Instead of leaving a transition undefined, a complete DFA can move to a rejecting trap state. Once there, all inputs loop back to the trap.

| State | Read 0 | Read 1 |
|---|---|---|
| Start | Saw0 | Trap |
| Saw0 | Trap | Match |
| Match (accepting) | Trap | Trap |
| Trap | Trap | Trap |

This machine accepts only 01. A trap state differs from an ordinary rejecting state: it has no route to acceptance.

### A reusable design method

1. State the language precisely, including whether empty input belongs.
2. Decide what information from the consumed prefix matters.
3. Give each distinct memory condition a state.
4. Specify the initial condition, accepting conditions and every transition.
5. Trace accepted words, rejected words and edge cases.
6. Explain why the state interpretation remains correct after each input.

This method is more reliable than guessing circles and arrows. The formal minimization procedures in [Chapter 1](finite-automata.md) will later determine whether some reachable states can be merged without changing the language.

## Lesson 0.6 · Where automata theory leads

The same basic idea of states and transitions appears in more powerful models. Their memory capabilities differ, and that difference changes the kinds of problems they can solve.

| Model | Memory or mechanism | Example question | Continue reading |
|---|---|---|---|
| DFA | One of finitely many states | Does the word end in 1? | [Chapter 1](finite-automata.md) |
| NFA | Alternative runs through finite states | Can some run recognize the word? | [Chapter 1](finite-automata.md) |
| Regular expression | Algebraic language description | Can a pattern describe the same language? | [Chapter 2](regular-languages.md) |
| Pushdown automaton | Finite control plus stack | Are parentheses balanced? | [Chapter 3](context-free.md) |
| Turing machine | Read/write tape and finite control | Can an algorithm perform this computation? | [Chapter 4](turing-machines.md) |
| Cellular automaton | Synchronous local grid updates | What global pattern emerges? | [Chapter 5](cellular-automata.md) |
| Finite model checker | Labeled transition system and temporal formulas | Can a fault ever be reached? | [Chapter 6](formal-verification.md) |
| Learned automaton | Inferred transition rules | Can examples reveal a language? | [Chapter 7](neural-automata.md) |

A nondeterministic finite automaton may have several choices for the same input, but it recognizes exactly the same class of languages as a DFA. A pushdown automaton can use a stack to recognize patterns requiring unbounded nesting, such as equal numbers of a symbols followed by b symbols. Turing machines allow more general computation through read/write memory. We will justify these distinctions in the later chapters rather than treating the table as proof.

Theory of computation also includes **computability**, which asks whether a problem has any algorithm at all, and **complexity**, which studies the resources algorithms require. A machine may solve a problem in principle while needing impractical amounts of time or memory. The studio's bounded simulations make that distinction concrete.

## Review exercises

Try each exercise without looking at the answers. The exercises progress from notation to design and reasoning.

1. A lamp toggles between off and on whenever a button is pressed. Identify the states, input, initial state (choose off), and transition table.
2. Over the alphabet a, b, list every word of length at most two.
3. Explain the difference between an empty alphabet, an empty word and an empty language.
4. Trace 11001 in the ending-in-1 DFA. Does it accept?
5. Modify the parity machine to accept words containing an odd number of ones. What changes and what remains the same?
6. Design a complete DFA accepting binary words containing at least one 1.
7. Design a complete DFA accepting binary words whose length is divisible by three, including the empty word.
8. Explain why reaching an accepting state before the input ends is not enough for acceptance. Use the exactly-01 machine as a counterexample.
9. For advanced study, prove the ending-in-1 machine correct by induction on the length of a nonempty consumed prefix.

### Answers and hints

1. Off moves to On when the button is pressed; On moves to Off. No accepting condition is needed for the lamp controller.
2. Empty, a, b, aa, ab, ba, bb. Seven words in total.
3. An empty alphabet contains no symbols (many textbooks require an alphabet to be nonempty). The empty word contains no symbols but exists over every alphabet. The empty language contains no words at all.
4. The trace is q0, q1, q1, q0, q0, q1. It accepts.
5. Keep the same transitions and initial state; mark O accepting instead of E.
6. Use NotSeen (initial) and Seen (accepting). NotSeen loops on 0 and goes to Seen on 1. Seen loops on both symbols.
7. Use remainder states R0, R1 and R2. Start and accept at R0. Either input symbol moves R0 to R1, R1 to R2 and R2 to R0.
8. The input 010 reaches Match after reading 01, then moves to Trap on the additional 0. The whole word is rejected.
9. For length one the transition table establishes the claim. For the inductive step, the last symbol alone determines the next state, which is q1 exactly when that symbol is 1. This proves the state interpretation for every nonempty prefix.

## Further reading and sources

The lesson sequence, security-door and lamp analogies, exercises, and worked traces above are original explanations. The following university resources and open teaching materials provide complementary treatments:

- Michael Sipser, MIT OpenCourseWare, [Theory of Computation, Lecture 1: Introduction, Finite Automata, Regular Expressions](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/resources/introduction-finite-automata-regular-expressions/), Fall 2020. A university lecture introducing formal automata and regular languages.
- MIT OpenCourseWare, [Automata, Computability, and Complexity — lecture notes](https://ocw.mit.edu/courses/6-045j-automata-computability-and-complexity-spring-2011/pages/lecture-notes/), Spring 2011. See the introductory and finite-automata lectures for the broader course context.
- Stanford CS103, [Problem Set 6](https://web.stanford.edu/class/archive/cs/cs103/cs103.1222/psets/ps6/) and [Problem Set 7](https://web.stanford.edu/class/archive/cs/cs103/cs103.1222/psets/ps7/). Practice translating between tables, diagrams, and the extended transition function.
- [Automata and Languages — The Open Book Project](https://open-book-project.github.io/mathematics/discrete_mathematics/automata-and-languages.html). Additional reading on state machines, outputs and language recognition.

You are now ready for [Chapter 1: Finite automata](finite-automata.md), where we study nondeterminism, epsilon closure, determinization, minimization, and exact language equivalence. All of those constructions build on the state, transition, input and acceptance concepts developed here.
