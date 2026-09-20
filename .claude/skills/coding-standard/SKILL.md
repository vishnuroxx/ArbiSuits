---
name: coding-standard
description: "Language-agnostic coding standard for this repo: OOP design, SLAP (single level of abstraction per function), standard naming, layout, import, and doc-comment conventions, plus which critical infrastructure decisions (dependencies, schema, API contracts, auth, providers, deployment) must be put to the owner instead of decided alone. Consult before writing, editing, or reviewing any source or test file in any language (Python, TypeScript, Java, and others), and use its checklist to catch violations."
---

# Coding standard

Adapted from the se-education.org intermediate Java standard
(<https://se-education.org/guides/conventions/java/intermediate.html>) and generalized to any
language. Two ideas drive it: **OOP** (model behavior around the data it owns) and **SLAP**
(every function stays at one level of abstraction).

## How to apply

1. Identify the language, then read its section in [languages.md](languages.md). Use the language's
   own idiom and its standard formatter/linter for mechanical rules (case style, indent, doc-comment
   syntax). Where the language convention and a mechanical rule below disagree, the language wins.
2. The *semantic* rules (design, SLAP, naming meaning, doc content, tests) apply in every language.
3. Apply the standard to code you write or touch. Don't reformat or rename untouched code unless
   asked. See "Existing code" at the bottom.
4. For review, walk the checklist. Every unchecked item is blocking.

If a rule here conflicts with safety (validation, error handling, security, accessibility), safety
wins. If it conflicts with [lean-code](../lean-code/SKILL.md), see that skill's precedence section.

## Ask before deciding: critical infrastructure

Some choices belong to the owner, not to you. **Stop and ask before making any of these**, even when
the change looks small or would make the task easier:

- Adding, removing, or upgrading a runtime dependency (including any chart or UI library), or the
  language or runtime version.
- Database schema changes, migrations, or data-retention behavior.
- Changing an API contract that other code or clients rely on: endpoint paths, request or response
  shapes, status codes, auth requirements.
- Authentication, authorization, session, or secrets handling.
- A new external service or provider (data API, cache, queue, storage), or a change to how an existing
  one is called: caching, polling, rate limits, cost.
- Build, CI, Docker, hosting, deployment, or environment-variable changes.
- Project-wide config (linter, formatter, `tsconfig`) or a cross-cutting pattern (state management,
  routing, error-handling strategy).

How to ask:

1. Use the AskUserQuestion tool with 2 to 4 options. Put your recommendation first, marked
   "(Recommended)", with one sentence of trade-off per option.
2. Batch related questions into one ask, before you build the part they affect.
3. Keep working on everything the decision doesn't block. Don't implement the undecided part on a
   guess, and don't quietly pick a "reversible default".

What is *not* a critical decision, so just do it: local refactors, naming, UI details, tests, and
reusing something already in the repo or standard library. When unsure which side a choice falls on,
ask.

Close every task with two short lists: **Decisions I made** (non-critical judgment calls, so they can
be overruled) and **Decisions left to you** (anything critical you deferred or noticed but did not
implement).

## Design: OOP

- **Encapsulate.** Hide state; expose behavior. No public mutable fields, except on a pure data type
  (record, DTO, dataclass, TS interface) that has no behavior.
- **Tell, don't ask.** Put behavior next to the data it uses. If you fetch several fields from an
  object to compute something, that computation likely belongs on the object.
- **Law of Demeter.** Talk to direct collaborators only. `order.customer().address().city()` reaches
  through two strangers; give `order` a method that answers the question.
- **Single responsibility.** One reason to change per class/module. Names like `Manager`,
  `Helper`, `Util`, or anything needing "And" signal a class doing too much.
- **Composition over inheritance.** Inherit only for a true is-a where a subtype can stand in for its
  parent everywhere. Otherwise hold a collaborator.
- **Depend on abstractions at real seams.** Inject dependencies (database, HTTP client, clock)
  instead of constructing them inside. A seam is where the code touches I/O or something you stub in
  tests. Don't invent an interface for a lone internal implementation.
- **Polymorphism over type-switches.** A repeated `if kind == A … elif kind == B …` in several places
  wants a strategy or subtype.
- **Make invalid states unrepresentable.** Validate in the constructor/factory/schema so an object is
  valid for its whole life. Prefer immutable value objects.
- **Don't force OOP.** A stateless calculation is a function, not a class. Use classes where there is
  state plus behavior, or a real seam.

## Design: SLAP

A function either **orchestrates** named steps or **does detail work**. It never does both.

- The function reads like an outline. Every line is at the same zoom level.
- One-sentence test: describe it without "and" or "then". If you can't, split it.
- Extract until each name replaces a comment. `applyDiscount(subtotal, customer)` beats a comment
  above three lines of arithmetic.
- Use guard clauses and early returns. Keep nesting to two levels.
- Aim for at most about 20 lines and at most 4 parameters (group extras into a parameter object).
- Separate I/O from logic. Fetching and persisting live in one layer; calculation is pure and
  testable without a database or network.

Before (mixed levels):

```
function processOrder(order):
    if order.items is empty: raise InvalidOrder
    total = 0
    for item in order.items: total += item.price * item.qty
    if order.customer.tier == "gold": total *= 0.9
    db.execute("INSERT INTO orders ...", order.id, total)
    smtp.send(order.customer.email, "Thanks!", render(order))
```

After (one level, each step named):

```
function processOrder(order):
    validate(order)
    total = applyDiscount(subtotal(order), order.customer)
    save(order, total)
    notifyCustomer(order)
```

## Naming

- **Types** (class, enum, interface): nouns. **Functions/methods**: verbs (`computeTotalWidth`,
  never `totalWidthCalculator`). **Variables**: nouns. **Constants**: upper snake case.
  Exact case style per language is in [languages.md](languages.md).
- **Booleans** read as predicates: `isDone`, `hasLicense`, `canEvaluate`. Never give an `is…`/`has…`
  name to something that returns a non-boolean.
- **Abbreviations are words**, not all-caps: `exportHtmlSource`, `openDvdPlayer`.
- **Collections** are plural: `tasks`, `values`.
- **Length tracks scope.** Single letters only for `i`, `j`, `k` counters (`j`/`k` in nested loops).
- **Associated constants share a prefix** (`COLOR_RED`, `COLOR_GREEN`), or use an enum.
- **Tests** are named `unitUnderTest_scenario_expectedBehavior`, in the language's case style.
- English only. No type-encoding prefixes. A name must not mislead: don't call a list `map`.

## Layout and formatting

- Run the language's formatter and follow it. Spaces, never tabs. Hard cap 120 columns
  (aim for 110 or less).
- Break long expressions before an operator, after a comma. Keep a call's name attached to its `(`.
- In brace languages, always brace control bodies, even a single statement, and put the body on its
  own line. Use K&R braces: `if (x) {` … `} else {`.
- `switch`/`match`: include a default branch. Mark every intentional fall-through with a comment.
- One blank line between logical units inside a function. Never several in a row.
- Whitespace: `a = (b + c) * d`, `foo(a, b, c)`, `for (i = 0; i < n; i++)`.

## Statements and structure

- One primary type per file where the language's convention says so.
- No wildcard imports. Order: standard library, third-party, then project; one blank line between
  groups; alphabetical within a group. (Java puts static imports first, see languages.md.)
- Declare a variable at first use, in the smallest scope, initialized there. Default to immutable
  (`final`, `const`, `readonly`, frozen).
- No magic numbers or strings; name them as constants.
- No dead code and no commented-out code; version control remembers.
- Fail fast with specific errors. Never swallow an exception. Don't use exceptions for ordinary
  control flow. Error messages say what went wrong and what to do about it.

## Comments and doc comments

- Comments explain **why**, not what. English, American spelling. Indent to match the code.
- No AI attribution or watermarks in code, comments, commit messages, pull request text, or docs
  (no `Co-Authored-By: Claude` trailer, no "Generated with" line). See `CLAUDE.md` at the repo root.
- Doc-comment every public class, function, and method. Exceptions: trivial getters/setters, overrides
  whose parent docs apply (use the language's inherit mechanism), and test code.
- The summary is a third-person phrase: "Returns …", "Adds …", "Sends …". Not "Return", not "Get".
- Layout: summary, blank line, optional detail, blank line, then the parameter / return / raises
  block. Each entry ends with punctuation. Document all parameters or none. No blank line between the
  doc comment and the member it documents.
- Single-line form is fine for simple members: `/** Number of active connections. */`
- Exact syntax per language is in [languages.md](languages.md).

## Tests

- Arrange, act, assert, in that order, visibly separated.
- One behavior per test; the name says which. Deterministic: no real network, clock, or randomness
  unless it's the thing under test.
- Tests obey SLAP too. Pull repeated setup into named helpers or fixtures.

## Review checklist (blocking)

- [ ] No critical infrastructure decision was made without asking; deferred ones are listed for the
      owner.
- [ ] No public mutable state outside pure data types; behavior lives with its data.
- [ ] No reach-through chains; no type-switch duplicated across the code.
- [ ] Dependencies injected at I/O seams; no interface without a real seam.
- [ ] Each function is at a single level of abstraction and passes the one-sentence test.
- [ ] Guard clauses, nesting at most 2, function about 20 lines or fewer, 4 parameters or fewer.
- [ ] I/O separated from pure logic.
- [ ] Names: nouns for types, verbs for functions, predicate booleans, plural collections,
      abbreviations as words, no misleading names.
- [ ] Case style, indent, line length, and import order match the language section; formatter clean.
- [ ] No wildcard imports, magic values, dead code, or commented-out code.
- [ ] Control-flow bodies braced (brace languages); default branch present; fall-through marked.
- [ ] Errors are specific and never swallowed.
- [ ] Every public API has a doc comment: third-person summary, all-or-none parameters, punctuation.
- [ ] Comments say why, are in English (American spelling), and match the code's indent.
- [ ] No AI attribution anywhere: code, commit message, PR text, or docs.
- [ ] Tests named `unit_scenario_expected`, arranged/acted/asserted, deterministic.

## Existing code

This repo predates the standard (Python backend in `backend/`, TypeScript/React frontend in
`frontend/`). Known deviations you'll meet:

- Python functions and modules in camelCase (`getFinancials`, `analyseAndStore`, `authModels.py`);
  PEP 8 wants snake_case.
- `any`-typed props in some components (for example `NavBar.tsx`); TypeScript wants real types.
- Long handlers that mix querying, branching, and response shaping (`analyse` in
  `backend/api/routes.py`); SLAP wants them split.
- British spelling in public names (`/analyseTicker`, `analyse`). These are API contracts; keep them.
  Use American spelling in new comments and new identifiers.

Rules for touching such code: bring the function you are editing up to standard; don't rename
public names or reformat whole files as a side effect, because renames ripple through imports, tests,
routes, and the frontend API layer. If a wider cleanup is warranted, propose it separately.
