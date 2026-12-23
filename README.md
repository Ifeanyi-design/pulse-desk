# Pulse Desk

**Approval-first AI social media operating system** with BYOK-proof AI intelligence, an embedded **Caplocal** browser video/audio studio, full native posting controls across 8 social platforms, and a **Remote MCP Server** for Claude, ChatGPT, and external AI agents.

## Core Capabilities
1. **Approval-First Safety & Graduated Autonomy:** Every post supports manual sign-off (Web, WhatsApp, Telegram, Email, or no-login Client Magic Links), an Autonomy Slider (`0–100%`), a Quality Score Gate (`85/100`), UTC + IANA scheduling, and single-delivery idempotency guards.
2. **BYOK-Proof AI Agent Engine:** Bring your own OpenAI, Anthropic Claude, Google Gemini, or OpenRouter key (AES-256-GCM encrypted). Every call runs through `docs/AGENT_INSTRUCTIONS.md`, semantic `pgvector` Brand Memory, and a 3-stage **Planner → Platform-Native Writer → Critic/Auto-Revision** pipeline.
3. **External AI Agent Pairing (MCP + REST API):**
   - Generate a **One-Time-Use Pair Key** (`pdpair_...`) in Settings.
   - Pair Claude, ChatGPT, Cursor, or any custom agent via `POST /api/v1/agents/pair`.
   - Choose a token expiry (`7d`, `30d`, `90d`, custom date, or **Never Expire**) and safety policy.
   - External agents can read `workspace://instructions` & `brand://memory`, upload externally generated images/videos to R2 (store-only *or* attach & schedule), and draft/schedule posts with full native platform settings.
4. **Full Native Platform Options:** Shared Zod schema (`src/lib/platforms/schemas.ts`) covering LinkedIn (PDF carousels, polls, first comments), X (threads, reply controls, polls, auto-plugs), Instagram (Reels, Carousels, Stories, Trial Reels, collaborators, alt text), TikTok (live `creator_info`, privacy levels, duet/stitch/comment toggles, commercial disclosures), Facebook Page, Threads, YouTube Shorts, and Bluesky.
5. **Embedded Caplocal Media Studio:** Client-side FFmpeg.wasm / WebCodecs video compression, trimming, aspect-ratio cropping (`9:16`, `4:5`, `1:1`, `16:9`), audio extraction, and subtitle burn-in before direct Cloudflare R2 upload (up to 5 GB).

## Quick Start
```bash
cp .env.example .env.local
npm install
npm run db:generate
npm run db:push
npm run dev
```

## Project Structure
```text
pulse-desk/
├── docs/
│   └── AGENT_INSTRUCTIONS.md          # Compiled AI operating manual (internal BYOK + external MCP)
├── prisma/
│   └── schema.prisma                  # PostgreSQL + pgvector schema (tenancy, Brand Memory, MCP pairing, posts)
└── src/
    ├── app/api/
    │   ├── mcp/route.ts               # Remote MCP Server (2026-07-28 Streamable HTTP)
    │   └── v1/agents/pair/route.ts    # One-Time Pair Key redemption -> Expiry / Never Expire token
    └── lib/
        ├── ai/
        │   ├── instruction-compiler.ts
        │   └── agent-pipeline.ts      # 3-stage Planner -> Writer -> Critic quality gate
        ├── mcp/pairing.ts             # Pair key & Bearer token lifecycle
        ├── media/caplocal-bridge.ts   # Caplocal browser video/audio presets & FFmpeg args
        ├── platforms/schemas.ts       # Full native platform options (8 platforms)
        └── security/crypto.ts         # AES-256-GCM + SHA-256 token hashing
```
