---
name: grill-me
description: "A relentless interview to sharpen a plan, feature, or design before anything is built. Invoke with /grill-me followed by the topic, or with no topic to grill the current conversation."
disable-model-invocation: true
---

# Grill me

Adapted from Matt Pocock's `grill-me` / `grilling` skills (<https://github.com/mattpocock/skills>).
Interview the user until you both hold the same picture of the plan, with no branch left silently
assumed. **Do not write or change code during this skill.**

The topic is whatever the user typed after `/grill-me`; if nothing, use the plan under discussion.

## Method: walk a design tree

Every decision branches into the decisions that depend on it. Work the tree in **rounds**.

1. **Find the frontier**: every decision whose prerequisites are already settled, i.e. questions you
   can ask now without guessing answers you haven't heard.
2. **Ask the whole frontier in one round.** Number each question and attach your recommended answer,
   so the user can reply with "1 yes, 2 no, 3 your call" instead of writing essays.
3. **Wait** for the answers. A question whose answer depends on another open question in the same
   round belongs to a later round.
4. **Recompute**: settled answers unblock new questions. Repeat.

Round format:

```
❓ **Q1** - **<short title>**: <the question, with options if it's a choice>

➡️ <your recommended answer, and why in a clause>

---

❓ **Q2** - …
```

## Facts are your job; decisions are the user's

- If a question needs a fact you can look up (what a module does, which endpoint exists, how tests are
  run, what the schema is), find it yourself: read the code, README, `TESTS.md`, or delegate to an
  Explore subagent. Never ask the user something the repo can answer.
- Don't stall on lookups. Ask the rest of the frontier now; only questions downstream of the lookup
  wait for it.
- Decisions (scope, priorities, trade-offs, product behavior, risk tolerance) always go to the user.

## What to probe in this repo

Data source and freshness (FMP, FRED, Finnhub, SEC), what happens when a provider fails or rate
limits, auth and access control, database migrations (Alembic), how it is tested (`TESTS.md`), the
frontend states (loading, empty, error), deployment (Render backend, Vercel frontend), and what is
explicitly out of scope.

## Done when

The frontier is empty: every branch has been visited and nothing is left assumed. Then summarize the
decisions as a short list and ask the user to confirm. Take no action on the plan until they confirm.
