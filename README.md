# ArbiSuits

## 1. Targeted Level of Achievement (LoA)

Our targeted Level of Achievement for NUS Orbital is **Apollo 11**.

## 2. Milestone 1 (Ideation)

### Problem Motivation

Retail investors often lack the specialised AI pipelines and legal expertise needed to parse high-volume legal filings, such as SEC 8-K reports, litigation disclosures, sanctions updates, and related financial news. These documents can be dense, technical, and time-sensitive, making it difficult for non-professional investors to identify the actual financial exposure behind a negative legal event.

As a result, retail investors may miss lucrative legal arbitrage opportunities when markets overreact to temporary distress events. A company's share price may fall sharply after litigation news, even when the estimated legal liability is materially lower than the market reaction implies. ArbiSuits aims to help users identify these gaps by combining automated legal document ingestion, AI-assisted legal risk analysis, and a dashboard that compares legal distress risk against financial health.

### Proposed Core Features

**Real-time Ingestion Engine**

ArbiSuits will include a Python-based ingestion engine that monitors SEC 8-K filings and financial news sources for litigation, sanction, and regulatory-risk keywords. The engine will use scraping and data collection tools, including TinyFish where appropriate, to gather relevant filings and news items for selected public companies. This forms the base pipeline for identifying legal distress events as soon as they appear in public disclosures.

**Predictive Legal LLM**

The backend will include a LangChain-based Retrieval-Augmented Generation (RAG) pipeline that processes unstructured legal and financial documents. This pipeline will retrieve relevant historical case data and filing context from a vector database, then generate concise summaries and risk estimates for legal events. Its purpose is to help users understand dense legal material and estimate litigation distress risk without needing specialised legal training.

**Arbi-Score Dashboard**

The frontend will be a Next.js dashboard that presents the processed legal and financial insights in a clear interface. The dashboard will show fetched legal news or filings, AI-generated summaries, estimated risk metrics, and an Arbi-Score-style view of whether a company's market reaction appears disproportionate to its likely legal exposure and current financial health.

### User Stories

**Retail Investor**

As a retail investor who wants to capitalise on market overreactions to negative legal news, I want to receive automated alerts when a company appears undervalued relative to its estimated legal liability, so that I can evaluate potential legal arbitrage opportunities quickly.

**Student Analyst**

As a student analyst who needs to understand dense court documents and SEC filings under time constraints, I want AI-generated bullet summaries of the key legal issues, liability clauses, and financial risks, so that I can assess the situation without manually reading every document in full.

**Data-driven Investor**

As a data-driven investor who wants to avoid fundamentally weak value traps, I want to view a Safety Score that compares a company's financial health against its estimated legal fines, so that I can distinguish temporary legal distress from deeper business risk.

### Design and Plan

ArbiSuits will follow a client-server architecture. The frontend will be built with Next.js and will communicate with a FastAPI backend through API endpoints. The backend will handle scraping, data processing, LLM orchestration, and risk-score generation. PostgreSQL will store structured company, filing, and scoring data, while Pinecone will serve as the vector database for legal document retrieval in the LangChain RAG pipeline.

For Milestone 1, the goal is to build a technical proof of concept that demonstrates full-stack connectivity and the base data pipeline. The backend will pull SEC 8-K filings and financial news for 10 target companies from the S&P Pharmaceuticals index. The frontend will connect to the backend and display fetched headlines or filings alongside initial hardcoded risk metrics. This establishes the foundation for later dynamic LLM scoring and Safety Score generation.

## 3. Milestone 2 (Prototype)

## 4. Milestone 3 (Extension)
