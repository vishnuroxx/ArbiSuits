---
name: lean-code
description: "Use before writing new code, adding a helper, abstraction, or dependency, or when a diff feels bigger than the task. Runs a reuse-first ladder (does it need to exist, is it already here, does the standard library or platform cover it) so changes stay minimal without cutting validation, error handling, security, or accessibility."
---

# Lean code

Inspired by the ponytail skill (<https://github.com/dietrichgebert/ponytail>, MIT). The best code is
the code you never wrote. Run this ladder **after** you understand the problem and **before** you
write anything. Stop at the first rung that solves it.

## The ladder

1. **Does it need to exist?** If the requirement is speculative ("might need later"), skip it.
2. **Is it already in this codebase?** Search first: `backend/utils.py`, `backend/handlers/`,
   `backend/models/`, `frontend/src/utils/`, `frontend/src/api.tsx`. Reuse or extend what's there.
3. **Does the standard library do it?** Python: `datetime`, `itertools`, `functools`, `pathlib`,
   `collections`. JS/TS: `Array` methods, `Intl`, `URL`, `structuredClone`.
4. **Does a platform feature do it?** Browser: CSS (`grid`, `clamp()`, `:has()`), native
   `<dialog>`, `<details>`. Framework: FastAPI dependencies and Pydantic validators, SQLAlchemy
   constructs, React built-ins.
5. **Is a dependency already installed that does it?** Check `backend/requirements.txt` and
   `frontend/package.json` before adding anything. The frontend has only `axios`, `react`,
   `react-dom` at runtime. Adding a runtime dependency is a critical decision: ask the owner first
   (see "Ask before deciding" in [coding-standard](../coding-standard/SKILL.md)).
6. **Is it one line?** Write the one line.
7. **Only then** write the smallest thing that meets the requirement.

## Never trim

Leanness never removes: input validation, error handling, security checks (auth, origin checks, rate
limits, secrets handling), accessibility (labels, keyboard, contrast), or tests for the behavior you
add. If skipping something would create a bug or a hole, it isn't "extra".

## Precedence with the coding standard

Order of authority when rules collide: **safety** > [coding-standard](../coding-standard/SKILL.md) >
lean-code.

- Extracting a well-named function to satisfy SLAP is not bloat; it is required.
- An interface or abstraction at a real seam (database, HTTP provider, clock: things tests stub) is
  design, not speculation.
- An abstraction with a single internal implementation and no seam is speculation. Skip it.
- Don't add config flags, parameters, or extension points for cases nobody asked about.

## Working habits

- Prefer editing an existing function to adding a parallel one.
- Delete code your change makes unreachable; don't leave it commented out.
- Resist the drive-by: don't refactor neighbors, rename, or reformat outside the task.
- When you reuse or skip something, say so in one line at the end ("reused `resultToResponse`;
  no new dependency"). That makes the saving visible and reviewable.
