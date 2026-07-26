# ArbiSuits — Tests

129 tests total: 68 backend, 61 frontend. All run in CI on every push/PR to `main`
(`.github/workflows/ci.yml`).

## Strategy

Test each layer at the cheapest level that still catches real bugs:

- **Pure logic → unit tests.** Functions with no I/O (auth helpers, valuation math,
  config validation, formatters, password meter) are called directly and asserted.
  Fast, no database, no network.
- **API behavior → integration tests.** The FastAPI app is driven in-process through
  an HTTP client against a real throwaway Postgres (`arbisuits_test`), with Alembic
  migrations applied and tables truncated between tests. External providers
  (FMP/FRED/Finnhub) are stubbed so tests are deterministic and offline.
- **UI behavior → component tests.** Components render in a fake browser (jsdom); the
  API module is mocked, so tests assert what the user sees and what the app sends.
- **Wiring → CI smoke.** An import-smoke step fails the build if any worker module
  (orchestrator/backtester/screener) crashes at import.

We do **not** test the framework, trivial getters, or anything needing live API keys.

## How to run

```bash
# Backend (integration tests need a Postgres)
docker compose -f backend/docker-compose.yml up -d db
python -m pytest backend/tests -q                 # from repo root

# Frontend
cd frontend && npm test
```

---

## Backend tests (`backend/tests/`)

### `test_api.py` — integration (26) · real test DB, app via in-process HTTP client

| Test | What it checks | How |
|------|----------------|-----|
| `test_health_reports_db_reachable` | `/health` returns ok | GET `/health`, assert 200 + body |
| `test_security_headers_present` | hardening headers set | GET `/health`, assert header values |
| `test_register_returns_user_and_signs_in` | register creates user + logs in | POST `/auth/register`, then GET `/auth/me` |
| `test_register_rejects_duplicate_email` | same email twice → 409 | register the same body twice |
| `test_register_rejects_invalid_input` | bad email / short password → 422 | POST two invalid payloads (parametrized) |
| `test_register_rejects_weak_password` | weak password → 422 + reason | POST weak password, assert detail is a string |
| `test_email_is_normalized_to_lowercase` | email case-insensitive | register mixed-case, log in lowercase |
| `test_login_succeeds_with_correct_password` | right password → account | register, then login |
| `test_login_rejects_wrong_password` | wrong password → 401 | register, login with wrong password |
| `test_login_rejects_unknown_email` | unknown email → 401 | login without registering |
| `test_logout_clears_session` | logout ends the session | register → logout → `/auth/me` is 401 |
| `test_me_requires_authentication` | `/auth/me` unauth → 401 | GET with no cookie |
| `test_me_rejects_tampered_cookie` | forged cookie → 401 | set a junk cookie, GET `/auth/me` |
| `test_screener_is_empty_without_data` | empty list when no data | GET `/getScreenerData` |
| `test_screener_ranks_by_margin_and_excludes_non_screener` | ranked by margin, non-screener hidden | seed rows, assert order |
| `test_analyse_returns_cached_metrics` | stored ticker → cached metrics | seed rows, POST `/analyseTicker` (authed) |
| `test_analyse_runs_pipeline_on_cache_miss` | missing ticker runs the pipeline | monkeypatch `analyseAndStore` with a stub |
| `test_analyse_custom_settings_is_ephemeral` | custom settings → live result, nothing stored | monkeypatch `analyser`, assert tables stay empty |
| `test_analyse_rejects_out_of_range_settings` | out-of-bounds settings → 422 | POST `costOfEquity: 0` |
| `test_analyse_rejects_invalid_ticker` | junk ticker → 422 | POST a malformed ticker |
| `test_settings_require_authentication` | `/settings` unauth → 401 | GET with no cookie |
| `test_settings_default_until_saved_then_roundtrip` | defaults first, then saved values | GET → PUT → GET |
| `test_settings_reject_out_of_range` | bad settings save → 422 | PUT `taxRate: 5` |
| `test_analyse_requires_authentication` | unauth analyse → 401 | POST with no cookie |
| `test_validate_ticker_confirms_known_symbol` | known symbol → valid, unknown → invalid | monkeypatch `FMClient`, GET twice |
| `test_validate_ticker_fails_open_on_provider_error` | FMP outage → valid=true (never blocks analysis) | monkeypatch `FMClient` to raise |
| `test_validate_ticker_rejects_junk_and_requires_auth` | junk ticker → 422, unauth → 401 | GET without cookie, GET malformed |
| `test_company_news_returns_articles` | news endpoint returns articles | monkeypatch `News.getNews` |
| `test_company_news_rejects_foreign_origin` | off-list origin → 403 | POST with a foreign Origin header |

### `test_auth_unit.py` — unit (9) · pure auth helpers, no DB

| Test | What it checks | How |
|------|----------------|-----|
| `test_password_hash_round_trip` | hash verifies, wrong one fails | hash then `_verify_password` both ways |
| `test_hashes_are_salted_and_unique` | same password → different hashes | hash the same input twice |
| `test_password_truncated_at_72_bytes` | bcrypt 72-byte limit honored | verify a 72-char base + extra tail |
| `test_serialize_exposes_only_safe_fields` | never leaks the password hash | serialize a fake user, assert fields |
| `test_issue_cookie_encodes_a_decodable_token` | cookie carries a valid JWT | issue cookie, decode the token |
| `test_issue_cookie_sets_secure_dev_flags` | HttpOnly + SameSite=Lax in dev | inspect the Set-Cookie header |
| `test_verify_origin_allows_known_origin` | allowed origin passes | call `verify_origin`, no raise |
| `test_verify_origin_rejects_foreign_origin` | foreign origin → 403 | assert `HTTPException` raised |
| `test_verify_origin_rejects_missing_origin` | no Origin header → 403 | assert `HTTPException` raised |

### `test_backtester_unit.py` — unit (5) · valuation math + guards, no network

| Test | What it checks | How |
|------|----------------|-----|
| `test_find_avg_of_empty_data_is_zero` | no division by zero on empty data | `_findAvg([])` on a bare object |
| `test_find_avg_computes_rounded_mean` | averages + rounds correctly | `_findAvg` over two rows |
| `test_wacc_with_no_debt_is_cost_of_equity` | debt-free WACC = cost of equity | `_calculateWACC` with zero debt |
| `test_delta_percentage_is_change_from_a_to_b` | percentage-change math | `_deltaPercentage(100, 150)` |
| `test_analyse_returns_none_when_core_statements_missing` | fails soft, no crash | `analyse()` with empty statements → `None` |
| `test_provider_refusal_surfaces_message` | FMP 401/402/403/429 → readable error | parametrized, monkeypatch the HTTP call |
| `test_pe_check_follows_the_pe_sensitivity_setting` | P/E check respects the slider | run check with custom sensitivity |

*(A "bare object" is `StockAnalysis.__new__(...)` with only the needed attributes set,
so the network calls in `__init__` are skipped.)*

### `test_config_unit.py` — unit (6) · Settings validation

| Test | What it checks | How |
|------|----------------|-----|
| `test_database_url_gets_asyncpg_driver` | `postgres[ql]://` → asyncpg driver | build Settings with each URL (parametrized) |
| `test_asyncpg_url_is_left_unchanged` | async URL passes through | build Settings, assert unchanged |
| `test_production_rejects_short_jwt_secret` | prod + weak secret refuses boot | expect `ValidationError` |
| `test_production_accepts_strong_jwt_secret` | prod + strong secret and real origins boots | build Settings, assert environment |
| `test_production_rejects_localhost_origins` | prod + localhost origins refuses boot | expect `ValidationError` |

### `test_news_unit.py` — unit (5) · yfinance news shaping (no network)

| Test | What it checks | How |
|------|----------------|-----|
| `test_getnews_strips_preferred_suffix_to_common_symbol` | preferred ticker (`CMRE-PB`) queries common (`CMRE`) news | fake `yf.Ticker`, assert queried symbol |
| `test_getnews_normalises_nested_payload_to_flat_fields` | nested item → five flat card fields | fake payload, assert mapped dict |
| `test_getnews_drops_items_without_title_or_url` | items missing title/url are filtered | mixed payload, assert survivors |
| `test_getnews_keeps_older_articles` | older articles kept (no date window) | old + fresh payload, assert both kept |
| `test_getnews_returns_empty_on_provider_error` | provider failure → `[]`, not cached | fake `yf.Ticker` that raises |

---

## Frontend tests (`frontend/src/__tests__/`)

Vitest + Testing Library (jsdom); the API module / axios is mocked so nothing hits the network.

### `format.test.ts` — unit (13) · formatting helpers

| Test | What it checks | How |
|------|----------------|-----|
| renders a fraction as a percent | `formatPercentage(0.25)` → `25.0%` | call + assert string |
| handles negatives | `formatPercentage(-0.1)` → `-10.0%` | call + assert string |
| compact thousands | `formatCurrency(1500)` → `$1.5K` | call + assert string |
| compact millions | `formatCurrency(2_000_000)` → `$2M` | call + assert string |
| adds thousands separators | `formatNumber(1_000_000)` → `1,000,000` | call + assert string |
| keeps up to two decimals | `formatNumber(1234.5)` → `1,234.5` | call + assert string |
| relative time 'just now' | under a minute → `just now` | `formatRelativeTime`, assert string |
| relative time hours | 3h ago → `3 hours ago` | `formatRelativeTime`, assert string |
| relative time days | 2d ago → `2 days ago` | `formatRelativeTime`, assert string |
| relative time invalid date | unparseable → `""` | `formatRelativeTime`, assert empty |
| `formatScaled` fixed unit + suffix | `122.15e9,"B"` → `122.15B` | call + assert string |
| `formatScaled` auto → compact currency | `2e6,"auto"` → `$2M` | call + assert string |
| `formatScaled` keeps sign | `-8.57e9,"B"` → `-8.57B` | call + assert string |

### `api.test.ts` — unit (11) · api client sends the right requests

| Test | What it checks | How |
|------|----------------|-----|
| login posts credentials | POSTs `/auth/login`, returns user | mocked axios, assert call + result |
| register passes username through | POSTs `/auth/register` with username | mocked axios, assert payload |
| register defaults missing username to null | username omitted → `null` | mocked axios, assert payload |
| analyseTicker posts ticker + settings | POSTs `/analyseTicker` | mocked axios, assert payload |
| getCompanyNews posts ticker + days | POSTs `/companyNews` | mocked axios, assert payload + result |
| getCompanyNews short-circuits with no ticker | empty ticker → no request | assert `null`, axios not called |
| getScreenerData fetches rows | GETs `/getScreenerData` | mocked axios, assert result |
| getMe reads current user | GETs `/auth/me` | mocked axios, assert result |
| logout posts to logout | POSTs `/auth/logout` | mocked axios, assert call |
| validateTicker asks the backend for a verdict | GETs `/validateTicker/{t}`, returns bool | mocked axios, assert call + result |
| getSettings reads saved settings | GETs `/settings` | mocked axios, assert result |
| saveSettings puts the settings | PUTs `/settings` with payload | mocked axios, assert payload |

### `LoginPanel.test.tsx` — component (7) · login/register UI

| Test | What it checks | How |
|------|----------------|-----|
| starts in login mode | shows "Welcome back", no username field | render, query DOM |
| switches to register mode | reveals the username field | click toggle, query DOM |
| logs in and reports the user | calls `login`, reports authed user | type + click, assert mock + callback |
| registers with the entered details | calls `register` with the inputs | type + click "Sign up", assert mock |
| toggles password visibility | password ↔ text input type | click show-password, assert attribute |
| shows the server error message | renders the error on failure | mock reject, assert alert text |
| closes on the close button | fires the close callback | click close, assert callback |

### `Screener.test.tsx` — component (9) · screener table

| Test | What it checks | How |
|------|----------------|-----|
| renders all rows | every stock row shows | render with rows, query DOM |
| filters by company name | search narrows by name | type query, assert visible/hidden |
| filters by ticker symbol | search narrows by ticker | type query, assert visible/hidden |
| shows an empty state | "No matches" when nothing matches | type non-matching query |
| clears the search | clear button restores all rows | type then click clear |
| selects a ticker | "View Analysis" sets the ticker | click button, assert callback |
| others clickable while one analyses | non-analysing rows still selectable | render `toSpin`+`ticker`, click other row |
| spinner only on analysing stock | in-flight row spins, others keep label | render `toSpin`+`ticker`, count labelled buttons |
| fetches on mount when empty | loads data if none passed in | render null data, assert fetch called |

### `NavBar.test.tsx` — component (4) · nav ticker search

| Test | What it checks | How |
|------|----------------|-----|
| hides the search unless a stock is being viewed | no input without `showSearch` | render, query DOM |
| submits a typed ticker uppercased and clears | Enter calls `setTicker("AAPL")`, input empties | type + Enter, assert mock + value |
| does nothing when the displayed ticker is re-submitted | same-ticker submit is a no-op | type current ticker, assert not called |
| locks the input while an analysis is in flight | input disabled during `toSpin` | render with `toSpin`, assert disabled |

### `Toast.test.tsx` — component (3) · toast notifications

| Test | What it checks | How |
|------|----------------|-----|
| shows a fired toast with its kind and expires it | `toast()` renders, auto-dismisses after 4s | fake timers, advance past TTL |
| dismisses a toast when clicked | click removes the toast | fire click, assert gone |
| stacks multiple toasts at once | several toasts render together, kind classes applied | fire two, assert both + class |

### `NewsCard.test.tsx` — component (3) · news article card

| Test | What it checks | How |
|------|----------------|-----|
| renders headline + source · relative time | card shows title and `Reuters · 3 hours ago` | render, query text |
| renders the thumbnail when present | `img.news-image` exists | render, query DOM |
| renders no image element when absent | `image: null` → no `<img>` | render, assert none |

### `SettingsPanel.test.tsx` — component (2) · valuation sliders panel

| Test | What it checks | How |
|------|----------------|-----|
| renders a slider per setting | all 7 valuation sliders show | render, count sliders |
| resets the settings to defaults | Reset button restores `DEFAULT_SETTINGS` | click reset, assert callback |

### `passwordStrength.test.ts` — unit (6) · registration score gate

| Test | What it checks | How |
|------|----------------|-----|
| empty password scores 0 | no input → score 0, no label | call + assert object |
| rejects under 8 characters | too short → score 0 + hint | call + assert score/hint |
| rejects a common password | known-common → score 0 + hint | call + assert score/hint |
| short low-variety below gate | weak-ish → score < 3 | call + assert score |
| long passphrase clears gate | test password → score ≥ 3 | call + assert score/hint |
| long mixed-class is Strong | strong input → score 4 | call + assert score/label |

---

## Not covered (by design)

- No end-to-end test (frontend↔backend↔DB together) — integration tests already run
  the API end-to-end; frontend tests mock the API.
- Live FMP/FRED/Finnhub calls — always stubbed; a real `analyser()` valuation isn't run.
- Orchestrator — import-smoke only, not run functionally.
- News caching (TTL / cache key) — the endpoint contract and preferred-ticker
  normalization are tested, but the 1-hour cache expiry logic is not.
