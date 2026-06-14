# ArbiSuits Database Schema

## PostgreSQL Tables


## Key Metrics
CREATE TABLE key_metrics (
    ticker_id           text,
    valuation_date      date,
    epv                 numeric,
    ev                  numeric,
    roic                numeric,
    oroic               numeric,
    margin_of_safety    numeric,
    notes               jsonb,
    PRIMARY KEY (ticker_id, valuation_date)
);

## Boolean Metrics
CREATE TABLE boolean_metrics (
    ticker_id                               text,
    valuation_date                          date,
    sufficient_current_ratio                boolean,
    sufficient_current_ratio_value          numeric,
    reasonable_price_to_earnings_ratio      boolean,
    reasonable_price_to_earnings_value      numeric,
    conservatively_financed                 boolean,
    conservatively_financed_value           numeric,
    no_losses                               boolean,
    no_losses_value                         numeric,
    consistent_growth                       boolean,
    consistent_growth_value                 numeric,
    PRIMARY KEY (ticker_id, valuation_date)
);

## Overall Metrics
CREATE TABLE overall_metrics (
    ticker_id                       text,
    valuation_date                  date,
    current_market_cap              numeric,
    roic                            numeric,
    invested_capital                numeric,
    estimated_intangibles           numeric,
    average_interest_expense        numeric,
    average_ebit                    numeric,
    average_debt                    numeric,
    prevailing_debt                 numeric,
    adjusted_assets                 numeric,
    total_liabilities               numeric,
    prevailing_equity               numeric,
    prevailing_cash                 numeric,
    net_ppe                         numeric,
    net_working_capital             numeric,
    owners_earnings                 numeric,
    maintenance_capex               numeric,
    estimated_reproduction_value    numeric,
    market_value                    numeric,
    PRIMARY KEY (ticker_id, valuation_date)
);

## Qualitative Metrics
CREATE TABLE qualitative_metrics (
    ticker_id       text,
    valuation_date  date,
    company_name    text,
    description     text,
    sector          text,
    PRIMARY KEY (ticker_id, valuation_date)
);

### `users`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `email` | `text` | Unique, not null |
| `display_name` | `text` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `tickers`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `symbol` | `text` | Unique, not null |
| `company_name` | `text` | Not null |
| `cik` | `text` | Nullable |
| `exchange` | `text` | Nullable |
| `sector` | `text` | Nullable |
| `industry` | `text` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `ingestion_runs`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `started_at` | `timestamptz` | Not null |
| `finished_at` | `timestamptz` | Nullable |
| `status` | `text` | Not null |
| `config_snapshot` | `jsonb` | Not null |
| `counts` | `jsonb` | Nullable |
| `error_message` | `text` | Nullable |

### `evidence_items`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ingestion_run_id` | `uuid` | FK to `ingestion_runs.id` |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `source_type` | `text` | Not null |
| `source_url` | `text` | Not null |
| `title` | `text` | Not null |
| `published_at` | `timestamptz` | Nullable |
| `matched_keywords` | `text[]` | Not null |
| `snippet` | `text` | Nullable |
| `cleaned_text` | `text` | Nullable |
| `metadata` | `jsonb` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `document_chunks`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `evidence_item_id` | `uuid` | FK to `evidence_items.id` |
| `chunk_index` | `integer` | Not null |
| `heading_path` | `text` | Nullable |
| `chunk_text` | `text` | Not null |
| `pinecone_vector_id` | `text` | Unique, nullable |
| `embedding_model` | `text` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `price_snapshots`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `price_date` | `date` | Not null |
| `open_price` | `numeric` | Nullable |
| `high_price` | `numeric` | Nullable |
| `low_price` | `numeric` | Nullable |
| `close_price` | `numeric` | Not null |
| `volume` | `numeric` | Nullable |
| `source` | `text` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `financial_snapshots`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `as_of_date` | `date` | Not null |
| `market_cap` | `numeric` | Nullable |
| `free_cash_flow` | `numeric` | Nullable |
| `operating_cash_flow` | `numeric` | Nullable |
| `current_assets` | `numeric` | Nullable |
| `current_liabilities` | `numeric` | Nullable |
| `total_debt` | `numeric` | Nullable |
| `total_equity` | `numeric` | Nullable |
| `raw_payload` | `jsonb` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `opportunity_scores`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ingestion_run_id` | `uuid` | FK to `ingestion_runs.id` |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `financial_snapshot_id` | `uuid` | FK to `financial_snapshots.id` |
| `total_score` | `numeric` | Not null |
| `event_trigger_score` | `numeric` | Not null |
| `margin_of_safety_score` | `numeric` | Not null |
| `value_trap_score` | `numeric` | Not null |
| `concept_details` | `jsonb` | Nullable |
| `matched_keywords` | `text[]` | Nullable |
| `passed` | `boolean` | Not null |
| `created_at` | `timestamptz` | Not null |

### `valuation_results`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `opportunity_score_id` | `uuid` | FK to `opportunity_scores.id` |
| `price_snapshot_id` | `uuid` | FK to `price_snapshots.id` |
| `valuation_date` | `date` | Not null |
| `market_price` | `numeric` | Not null |
| `enterprise_value` | `numeric` | Nullable |
| `earnings_power_value` | `numeric` | Nullable |
| `intrinsic_value` | `numeric` | Nullable |
| `margin_of_safety_pct` | `numeric` | Nullable |
| `arbi_score` | `numeric` | Nullable |
| `assumptions` | `jsonb` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `rag_analyses`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `opportunity_score_id` | `uuid` | FK to `opportunity_scores.id` |
| `model_name` | `text` | Not null |
| `risk_score` | `numeric` | Nullable |
| `severity` | `text` | Nullable |
| `liability_low` | `numeric` | Nullable |
| `liability_high` | `numeric` | Nullable |
| `confidence` | `numeric` | Nullable |
| `summary` | `text` | Not null |
| `grounding_status` | `text` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `rag_citations`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `rag_analysis_id` | `uuid` | FK to `rag_analyses.id` |
| `evidence_item_id` | `uuid` | FK to `evidence_items.id` |
| `document_chunk_id` | `uuid` | FK to `document_chunks.id` |
| `source_url` | `text` | Not null |
| `quote` | `text` | Nullable |
| `relevance_score` | `numeric` | Nullable |

### `watchlists`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK to `users.id` |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `created_at` | `timestamptz` | Not null |

Constraint: `unique(user_id, ticker_id)`.

### `portfolio_positions`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK to `users.id` |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `quantity` | `numeric` | Not null |
| `average_cost` | `numeric` | Not null |
| `opened_at` | `date` | Not null |
| `closed_at` | `date` | Nullable |
| `created_at` | `timestamptz` | Not null |

### `notification_channels`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK to `users.id` |
| `channel_type` | `text` | Not null |
| `destination` | `text` | Not null |
| `is_enabled` | `boolean` | Not null |
| `created_at` | `timestamptz` | Not null |

### `alert_rules`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK to `users.id` |
| `ticker_id` | `uuid` | FK to `tickers.id`, nullable for global rules |
| `notification_channel_id` | `uuid` | FK to `notification_channels.id` |
| `min_arbi_score` | `numeric` | Nullable |
| `min_margin_of_safety_pct` | `numeric` | Nullable |
| `max_litigation_risk_score` | `numeric` | Nullable |
| `is_enabled` | `boolean` | Not null |
| `created_at` | `timestamptz` | Not null |

### `alert_events`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `alert_rule_id` | `uuid` | FK to `alert_rules.id` |
| `ticker_id` | `uuid` | FK to `tickers.id` |
| `opportunity_score_id` | `uuid` | FK to `opportunity_scores.id`, nullable |
| `valuation_result_id` | `uuid` | FK to `valuation_results.id`, nullable |
| `rag_analysis_id` | `uuid` | FK to `rag_analyses.id`, nullable |
| `message` | `text` | Not null |
| `status` | `text` | Not null |
| `sent_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Not null |

---

## Pinecone Vector Metadata

| Field | Type | Notes |
|---|---|---|
| `id` | `text` | Same as `document_chunks.pinecone_vector_id` |
| `values` | `vector` | Embedding values |
| `metadata.document_chunk_id` | `uuid` | Links to `document_chunks.id` |
| `metadata.evidence_item_id` | `uuid` | Links to `evidence_items.id` |
| `metadata.ticker_symbol` | `text` | Example: `JNJ` |
| `metadata.source_type` | `text` | `sec_8k`, `yahoo_news`, `historical_case` |
| `metadata.source_url` | `text` | Original source URL |
| `metadata.published_at` | `text` | ISO timestamp/date |

---

## Entity Relationship Diagram

```mermaid
erDiagram
  users ||--o{ watchlists : owns
  users ||--o{ portfolio_positions : owns
  users ||--o{ notification_channels : owns
  users ||--o{ alert_rules : configures

  tickers ||--o{ evidence_items : has
  tickers ||--o{ price_snapshots : has
  tickers ||--o{ financial_snapshots : has
  tickers ||--o{ opportunity_scores : receives
  tickers ||--o{ valuation_results : has
  tickers ||--o{ rag_analyses : has
  tickers ||--o{ watchlists : watched
  tickers ||--o{ portfolio_positions : held
  tickers ||--o{ alert_rules : monitored

  ingestion_runs ||--o{ evidence_items : produces
  ingestion_runs ||--o{ opportunity_scores : produces
  evidence_items ||--o{ document_chunks : chunked
  document_chunks ||--o{ rag_citations : cited

  financial_snapshots ||--o{ opportunity_scores : supports
  price_snapshots ||--o{ valuation_results : prices
  opportunity_scores ||--o{ valuation_results : supports
  opportunity_scores ||--o{ rag_analyses : supports
  opportunity_scores ||--o{ alert_events : triggers

  rag_analyses ||--o{ rag_citations : cites
  rag_analyses ||--o{ alert_events : informs
  notification_channels ||--o{ alert_rules : used_by
  alert_rules ||--o{ alert_events : fires
```
