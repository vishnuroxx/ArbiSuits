# Language mappings

How the [coding-standard](SKILL.md) rules translate per language. Each section lists: case style,
tooling, doc-comment syntax, import order, test naming, and language-specific OOP notes.
For a language not listed: follow its official style guide and standard formatter, then apply the
semantic rules in SKILL.md unchanged.

## Python (backend/)

- **Case:** `snake_case` functions, methods, variables, modules; `PascalCase` classes;
  `UPPER_SNAKE_CASE` constants; leading `_` for module/class-private names.
- **Tooling:** PEP 8. Format with `ruff format`, lint with `ruff check` (the repo has no config yet,
  so use defaults and don't add one unprompted). Type hints on every signature.
- **Docs:** PEP 257 docstrings, Google style. Public classes and functions only.

  ```python
  def lateral_location(x: float, y: float) -> float:
      """Returns the lateral location of the specified position.

      If the position is unset, NaN is returned.

      Args:
          x: X coordinate of the position.
          y: Y coordinate of the position.

      Returns:
          The lateral location.

      Raises:
          ValueError: If the zone is not positive.
      """
  ```

- **Imports:** standard library, third-party, project; blank line between groups; alphabetical
  within (ruff rule `I`). Project code inside `backend/` uses relative imports
  (`from ..config import settings`); follow that. No `import *`.
- **Tests:** pytest. `test_<unit>_<scenario>_<expected>`, e.g.
  `test_login_wrong_password_returns_401`. Use fixtures for setup (see `backend/tests/conftest.py`).
- **OOP notes:** models at boundaries are Pydantic `BaseModel`; internal value objects are
  `@dataclass(frozen=True)`; abstractions are `typing.Protocol` or `abc.ABC`. Module-level functions
  are fine for stateless logic. Never a bare `except:`; catch the narrowest type. Use `is None`, not
  `== None`. Use `pathlib`, `with` for resources, f-strings.

## TypeScript / JavaScript (frontend/)

- **Case:** `camelCase` functions and variables; `PascalCase` components, classes, types, interfaces,
  enums; `UPPER_SNAKE_CASE` constants. Files: `PascalCase.tsx` for a component, `camelCase.ts` for
  everything else (`passwordStrength.ts`, `useDragScroll.ts`). Hooks start with `use`.
- **Tooling:** `npm run lint` (ESLint with typescript-eslint and react-hooks) and `npm run build`
  (`tsc -b`) must pass. Strict typing: no `any` (use `unknown` and narrow it), explicit props
  interfaces, `import type` for type-only imports.
- **Docs:** TSDoc on exported functions, components, and types.

  ```ts
  /**
   * Returns the lateral location of the specified position.
   *
   * @param x - X coordinate of the position.
   * @returns The lateral location.
   * @throws If the zone is not positive.
   */
  ```

- **Imports:** built-ins and framework (`react`), third-party, then project (relative); blank line
  between groups. Follow the file's existing default/named export style; don't convert it.
- **Tests:** vitest and Testing Library in `frontend/src/__tests__/`.
  `describe("unit")` then `it("returns … when …")`; assert what the user sees, not implementation.
- **OOP and SLAP notes:** components are the unit of composition. A component renders; it does not
  also fetch, transform, and format. Move data and behavior into a hook (`useX`), a plain function
  in `utils/`, or a child component, so the parent reads as an outline. Prefer composition and props
  over inheritance. Use discriminated unions and exhaustive `switch` in place of type flags. Prefer
  `const` and `readonly`.

## Java

The original source of this standard; follow it exactly.

- **Case:** packages all lowercase (`hu9o.ui`); classes and enums `PascalCase` nouns; methods
  `camelCase` verbs; variables `camelCase`; constants `UPPER_SNAKE_CASE`.
- **Layout:** 4 spaces; line length at most 120 (aim for 110 or less); continuation lines indented
  8 spaces; K&R braces; every block braced. `switch`: `case` indented one level under `switch`, a
  `// Fallthrough` comment on every fall-through, always a `default`.
- **Statements:** one top-level class per file, in a package. Array brackets on the type
  (`int[] a`). Non-constant `public` fields only on a pure data class.
- **Imports:** explicit, no `*`. Order: static imports, `java.*`, `javax.*`, third-party, project;
  blank line between groups; alphabetical within a group.
- **Docs:** Javadoc on every public class and method except plain getters/setters, methods whose
  parent Javadoc applies (`{@inheritDoc}`), and tests.

  ```java
  /**
   * Returns the lateral location of the specified position.
   * If the position is unset, NaN is returned.
   *
   * @param x X coordinate of the position.
   * @param y Y coordinate of the position.
   * @return The lateral location.
   * @throws IllegalArgumentException If zone is <= 0.
   */
  ```

  Blank line between the description and the `@` block; each tag description ends with punctuation;
  document all parameters or none.
- **Tests:** `featureUnderTest_scenario_expectedBehavior()`; underscores are allowed only here, e.g.
  `deleteTask_indexOutOfRange_exceptionThrown()`.

## Go

- **Case:** `MixedCaps`; exported names capitalized. No `Get` prefix on getters (`Owner()`, not
  `GetOwner()`). Package names short, lowercase, singular.
- **Tooling:** `gofmt` and `go vet`, plus `staticcheck` if present. Tabs are the gofmt standard and
  win over the "spaces" rule.
- **Docs:** a comment on each exported name, starting with that name: `// Load returns …`.
- **Imports:** standard library, blank line, third-party, blank line, project (`goimports`).
- **Tests:** `TestUnit_Scenario_Expected` in `*_test.go`; table-driven for variants.
- **OOP notes:** composition by struct embedding; small interfaces defined by the consumer;
  accept interfaces, return structs. Handle every `error`; wrap with `%w`.

## Rust

- **Case:** `snake_case` functions and variables; `PascalCase` types and traits;
  `UPPER_SNAKE_CASE` constants.
- **Tooling:** `cargo fmt` and `cargo clippy -- -D warnings`.
- **Docs:** `///` on public items; add `# Errors` and `# Panics` sections where relevant.
- **OOP notes:** traits are the abstraction; composition over inheritance is the only option.
  Encapsulate with private fields and constructors that validate. Return `Result`, not panics;
  avoid `unwrap()` outside tests.

## C# / .NET

- **Case:** `PascalCase` types, methods, properties; `camelCase` locals and parameters;
  `_camelCase` private fields; interfaces start with `I`.
- **Tooling:** `dotnet format` and the project's analyzers.
- **Docs:** XML doc comments (`/// <summary>Returns …</summary>`) on public members.
- **Imports:** `System.*` first, then others, alphabetical (`using` directives).
- **Tests:** `Method_Scenario_Expected`, matching the standard's test naming.

## Kotlin, Swift, C++, others

Use the official style guide (Kotlin coding conventions, Swift API Design Guidelines, the C++ Core
Guidelines or the project's clang-format) for case and layout, then apply SKILL.md's OOP, SLAP,
naming-meaning, doc-comment, and test rules unchanged.
