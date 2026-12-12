<div align="center">

<h1>Kausap</h1>

<p>
  <strong>Multi-workspace Facebook Messenger AI chatbot platform</strong> with RAG, auto-replies, confirmed human handoff, and a real-time team inbox.
</p>

<p>
  <a href="https://github.com/isaiah76/ai-social-media-messaging-platform/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/isaiah76/ai-social-media-messaging-platform/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7" />
  <img src="https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL pgvector" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#development">Development</a>
</p>

<br />

<img src="preview.gif" alt="Kausap Dashboard and Live Inbox Preview" width="880" />

</div>

<br />

---

## Features

- **RAG Knowledge Engine:** Workspace-scoped `768`-dim embeddings in PostgreSQL `pgvector` from `.txt`, `.md`, `.csv`, `.docx`, PDFs/images (vision transcription), crawled URLs, and Google Sheets with re-sync.
- **AI Replies & Human Handoff:** Supports Gemini, OpenAI (and compatible APIs), and Anthropic with structured two-step escalation into a real-time Socket.IO team inbox with takeover/resume and image replies.
- **Webhook Pipeline:** HMAC-verified Meta webhooks (`x-hub-signature-256`) queued via BullMQ on Redis with idempotent `mid` persistence and quota refunds on failed sends.
- **Workspaces, Teams & Billing:** `STARTER` and `PRO` plan quotas, `OWNER`/`MEMBER` team invites, and prepaid Stripe checkout (`PAYMENTS_ENABLED`).

---

## Architecture

```mermaid
flowchart LR
    M["Facebook Messenger"] -->|"POST /webhook"| W["Express Webhook (HMAC-SHA256)"]
    W -->|"Enqueue"| Q["BullMQ (Redis)"]
    Q -->|"Consume"| WK["metaWorker"]
    WK -->|"1. Upsert session & mid"| DB[("PostgreSQL + pgvector")]
    WK -->|"2. Check quota & handoff"| G{"Skip AI?"}
    G -->|"Yes (off / handoff / quota)"| S["Socket.IO Broadcast"]
    G -->|"No"| R["pgvector Cosine Search"]
    R -->|"Context + Last 6 Msgs"| AI["Configured LLM (JSON Reply & Action)"]
    AI -->|"Deliver"| META["Meta Send API"]
    AI -->|"Persist & Emit"| S
    S -->|"Live Cache Patch"| UI["React + TanStack Dashboard"]
```

---

## Tech Stack

| Layer                 | Stack                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------- |
| **Backend**           | Node 24 · Express 5 · Prisma 7 · BullMQ · Socket.IO · Nodemailer · Vitest                |
| **Frontend**          | React 18 · Vite 5 · Tailwind CSS 4 · TanStack Router / Query / Virtual · OGL · Vitest    |
| **Data & Cache**      | PostgreSQL 16 (`pgvector`) · Redis 7                                                     |
| **AI & Integrations** | Gemini / OpenAI / Anthropic · Meta Messenger API · Stripe                                |

---

## Quick Start

### Prerequisites

- **Node.js 24+** and **Docker Compose**
- A **Gemini**, **OpenAI**, or **Anthropic** API key
- A **Meta App** configured for Facebook Login and Messenger webhooks

### 1. Backend

```bash
cd kausap-backend
cp .env.example .env             # Populate required secrets and keys
docker compose up -d postgres redis
npm install
npx prisma migrate deploy
npm run dev                      # http://localhost:4000
```

### 2. Frontend

```bash
cd kausap-frontend
cp .env.example .env             # Set VITE_META_APP_ID and VITE_META_CONFIG_ID
npm install
npm run dev                      # https://localhost:5173
```

---

## Development

```bash
# Backend (inside kausap-backend/)
npx tsc --noEmit
npm run lint
npm test
npm run build

# Frontend (inside kausap-frontend/)
npm run typecheck
npm run lint
npm test
npm run build
```
