# 10 · Browser verification: testing what readers and users actually do

[Contents](README.md) · Previous: [Desktop integration](desktop.md) · [Verification plan](verification-plan.md)

## 10.1 Why algorithm tests are insufficient

A correct DFA algorithm does not guarantee that clicking Run invokes it with the current machine. A correct grammar parser does not guarantee that its witness is rendered. End-to-end testing exercises the application through the same controls a user sees. It complements, rather than replaces, mathematical arguments and unit tests.

The [Playwright configuration](../playwright.config.mjs) serves a built Vite bundle, then runs scenarios in Chromium, Firefox and WebKit. The browser is not mocked: tests interact with actual labels, buttons, graph elements, and rendered outcomes.

## 10.2 Scenarios

| Workflow | Expected evidence |
|---|---|
| DFA edit, run, undo, navigation | Accepted parity input, restored node count and retained input |
| Regex compilation and handoff | Thompson view, confirmed replacement, correct accepted word |
| CFG and PDA | Parse tree and accepting configuration trace |
| General computation | Turing outcome, cellular spacetime, CTL violation |
| Inference | Exact equivalence and finite held-out evaluation |
| Textbook | Internal chapter navigation and actual KaTeX HTML |

The [scenario source](../e2e/studio.spec.mjs) is the canonical specification. Tests assert user-visible outcomes, not merely absence of exceptions.

## 10.3 Run and inspect

~~~sh
npm install
npm run build
npx playwright install --with-deps
npm run test:e2e
~~~

On a Windows development machine, browser installation without the Linux-specific dependency step may be appropriate. The configuration retains traces and screenshots on failure and produces an HTML report. CI uploads that report so failures can be inspected.

## 10.4 Interpreting results

A passing scenario establishes the tested workflow on the selected browser configuration. It does not imply every interaction, input or accessibility requirement has been verified. Keep browser results separate from the native differential suite and algorithm regression results. Report failed, queued and cancelled jobs honestly.

Further work includes mobile viewport coverage, keyboard-only editing, import/export round trips, screen-reader and contrast audits, randomized editor interactions and desktop webview runtime smoke tests.

[Verification plan](verification-plan.md) · [Roadmap](roadmap.md) · [CI history](https://github.com/isaacmuchunu/automata-studio/actions).
