# ArbiSuits - Project Specification

## Project Overview
* **Project Name**: ArbiSuits
* **Target Achievement**: Apollo 11 (NUS Orbital)
* **Core Motivation**: Retail investors lack the specialised AI pipelines and legal expertise to parse high-volume legal filings, causing them to miss "legal arbitrage" opportunities when markets overreact to temporary distress events.
* **Aim**: Build an intelligent data pipeline and portfolio dashboard that identifies undervalued opportunities by contrasting a company's AI-predicted litigation distress risk against its intrinsic value calculated via Graham and Buffett value principles.

## Tech Stack
* **Backend**: Python (FastAPI)
* **Frontend**: Next.js & Tailwind CSS
* **AI/LLM**: Python, LangChain, LangGraph & OpenAI API
* **Database**: PostgreSQL & Pinecone (Vector DB)
* **Infrastructure**: Docker, GitHub Actions, Vercel (Frontend), Render/AWS (Backend)

## Software Engineering & Architecture
* **Architecture**: Standard client-server model separating Next.js frontend from FastAPI backend.
* **Version Control & CI/CD**: Git with GitHub Actions for automated deployment.
* **Error Handling**: Basic exception handling and programmatic delays to manage SEC API rate limits.
* **Testing**: PyTest (backend) and Vitest (frontend).
* **Documentation**: Detailed documentation covering system setup and API endpoints.

## Core Features
* **Feature 1 (Core) - Real-time Ingestion Engine**: Python-based scraper monitoring SEC 8-K filings and financial news APIs for litigation and sanction keywords.
* **Feature 2 (Core) - Predictive Legal LLM (RAG)**: LLM pipeline evaluating unstructured SEC PDFs against historical case data in a vector database to predict litigation distress risk and estimated fines.
* **Feature 3 (Core) - Arbi-Score Dashboard**: Next.js interface visualising the discrepancy between price drops and actual financial exposure, plus current financial health (presented in bite-sized chunks).
* **Feature 4 (Extension) - Backtesting Engine**: Algorithm validation against historical legal events (e.g., 3M, Bayer).
* **Feature 5 (Extension) - Intrinsic Valuation Engine**: Algorithmic model deployed to calculate fundamental value using historical financial APIs.
* **Feature 6 (Extension) - Notification Bot**: Discord/Telegram Bot for push notifications on high-confidence bargain alerts based on risk thresholds and news.

## Development Roadmap (Timeline)
### Milestone 1 - Technical Proof of Concept
* **Base Data Pipeline with Backend & Frontend Integration**
* **Feature 1**: Python backend pulling live SEC 8-K filings and financial news for 10 target companies from the S&P Pharmaceuticals index.
* **Feature 3**: Next.js interface connected to the backend, displaying fetched headlines alongside hardcoded risk metrics to demonstrate full-stack connectivity.

### Milestone 2 - Prototype
* **LLM Processing & Dynamic Scoring Prototype**
* **Feature 2**: LangChain RAG pipeline operational, extracting liability clauses and calculating "Maximum Probable Fine".
* **Feature 3**: UI dynamically rendering live "Safety Scores" and AI-generated bullet-point summaries by merging extracted legal data with real-time financial APIs.

### Milestone 3 - Extended System
* **Historical Validation & Automated Alerting System**
* **Feature 4**: Backtesting Engine integrated to validate Arbi-Score against past corporate litigation events.
* **Feature 5**: Supply Chain Mapping NLP module deployed to flag secondary companies impacted by geopolitical events.
* **Feature 6**: Discord/Telegram notification system live, pushing real-time algorithmic alerts.

## User Stories
1. **Retail Investor**: As a retail investor who wants to capitalise on market overreactions to negative news, I want to receive automated alerts when a company's stock drop exceeds its calculated maximum probable legal liability against its conservative valuation.
2. **Student Analyst**: As a time-constrained student analyst who wants to quickly understand the financial threat from dense court documents, I want to generate a concise, 3-bullet point AI summary of a company's specific legal risks and liability clauses.
3. **Data-Driven Investor**: As a data-driven investor who wants to avoid investing in fundamentally flawed value traps, I want to view a "Safety Score" on a dashboard that evaluates a company's financial health and compares directly against its estimated legal fines.
4. **Legal Novice**: As a legal dummy who is not clear on precise litigation terms and knowledge, I want to quickly understand litigation cases surrounding companies I am interested in investing in.