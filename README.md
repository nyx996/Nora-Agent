<div align="center">

![Nora Agent Banner](./assets/banner.png)

# Nora Agent

**Prompt Engineer × Onchain Agent on Base**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph-Latest-green?logo=langchain)](https://langchain-ai.github.io/langgraphjs/)
[![Base](https://img.shields.io/badge/Network-Base-0052FF?logo=coinbase)](https://base.org)
[![Farcaster](https://img.shields.io/badge/Farcaster-Ready-8A63D2)](https://farcaster.xyz)
[![BankrBot](https://img.shields.io/badge/BankrBot-Integrated-orange)](https://bankr.bot)

*Turn any idea into a production-ready prompt. Execute it onchain. Instantly.*

[Quick Start](#-quick-start) · [Tools](#-tools) · [BankrBot](#-bankrbot-integration) · [Deploy](#-deploy)

</div>

---

## What is Nora Agent?

**Nora** is an AI agent that does two things exceptionally well:

1. **Prompt Engineering** — Transform any vague request into a world-class, production-ready prompt using advanced techniques (Chain-of-Thought, ReAct, Few-Shot, Self-Critique, and more)
2. **Onchain Execution** — Launch tokens on Base via **Clanker API directly** or via **BankrBot on Farcaster**, check wallets, swap tokens, and post to Farcaster — all from a single conversational interface

Just tell Nora what you want. She handles the rest.

```
"Make me a better prompt for DeFi strategies"
→ Returns optimized prompt scored 94/100 with techniques applied

"Launch a token called NORA via BankrBot"
→ Posts "@bankr launch $NORA Nora Agent Token" on Farcaster
→ BankrBot deploys on Base and replies with contract address

"Launch a token FORGE directly on Base"
→ Calls Clanker API directly, returns contract + DexScreener link

"Buy BRETT with 0.1 ETH via bankr"
→ Posts "@bankr buy $BRETT with 0.1 ETH" on Farcaster

"Analyze the AI narrative on Base right now"
→ Returns narrative score, catalysts, risks, trading strategy
```

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/nyx996/Nora-Agent.git
cd Nora-Agent

# 2. Install
npm install

# 3. Configure
cp .env.example .env
# → Add your API keys (see below)

# 4. Run
npm run dev
```

---

## Environment Setup

```bash
# ── Required (pick one LLM) ──────────────────────────────
ANTHROPIC_API_KEY=sk-ant-...        # Recommended — Claude
OPENAI_API_KEY=sk-...               # Alternative  — GPT-4o

# ── Farcaster + BankrBot ─────────────────────────────────
NEYNAR_API_KEY=...                  # Get at dev.neynar.com
FARCASTER_SIGNER_UUID=...           # dev.neynar.com → Signers → Create

# ── Clanker (direct token launch) ────────────────────────
CLANKER_API_KEY=...                 # Get at clanker.world
```

> **Minimum to run:** Only `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` is required.

---

## Tools

### 🧠 Prompt Tools

| Tool | Description |
|------|-------------|
| `optimize_prompt` | Transform any prompt into production-ready version with CoT, ReAct, Few-Shot, Self-Critique |
| `evaluate_prompt` | Score a prompt 0–100 across quality dimensions with actionable feedback |

### 🎨 Content & Alpha Tools

| Tool | Description |
|------|-------------|
| `generate_meme_prompt` | Create viral meme concepts with DALL-E image prompts, captions, hashtags, virality score |
| `analyze_trading_narrative` | Get narrative scores, alpha signals, trading strategies for Base ecosystem tokens |

### ⛓️ Onchain — Clanker Direct

| Tool | Description |
|------|-------------|
| `launch_token_clanker` | Deploy token on Base mainnet via Clanker API directly. Fast, no Farcaster needed |
| `check_wallet_balance` | Check ETH balance on Base mainnet for any address |
| `post_to_farcaster` | Publish content directly to Farcaster via Neynar |

### 🏦 Onchain — BankrBot via Farcaster

| Tool | Description |
|------|-------------|
| `bankr_launch_token` | Launch token by posting `@bankr launch $SYMBOL name` on Farcaster |
| `bankr_swap` | Buy/sell/swap tokens via `@bankr buy/sell/swap` on Farcaster |
| `bankr_balance` | Check portfolio via `@bankr balance` on Farcaster |

---

## BankrBot Integration

Nora supports **two ways** to launch tokens and execute onchain actions:

```
                    ┌─────────────────────────────┐
  User: "launch     │         Nora Agent          │
  $NORA token"  ──► │                             │
                    │  "Via BankrBot or Clanker?" │
                    └──────────┬──────────────────┘
                               │
               ┌───────────────┼───────────────┐
               │                               │
               ▼                               ▼
    ┌─────────────────────┐       ┌─────────────────────┐
    │   BankrBot Route    │       │   Clanker Direct    │
    │                     │       │                     │
    │ Post to Farcaster:  │       │ Call Clanker API:   │
    │ "@bankr launch      │       │ POST /tokens        │
    │  $NORA Nora Token"  │       │ → Contract deployed │
    │                     │       │ → Returns address   │
    │ BankrBot replies    │       │   instantly         │
    │ with contract addr  │       │                     │
    └─────────────────────┘       └─────────────────────┘
```

### BankrBot Commands Nora Uses

```bash
# Token launch
@bankr launch $SYMBOL Token Name [image_url]

# Trading
@bankr buy $TOKEN with 0.1 ETH
@bankr sell 1000 $TOKEN
@bankr swap 0.1 ETH for $TOKEN

# Portfolio
@bankr balance
```

### When to Use Which

| Situation | Use |
|-----------|-----|
| Want a social launch with community visibility | `bankr_launch_token` |
| Need contract address immediately, no Farcaster | `launch_token_clanker` |
| Have Neynar API key configured | Either works |
| No Neynar key | `launch_token_clanker` only |

---

## Prompt Engineering Techniques

Nora automatically applies the right technique for every request:

| Technique | When Applied |
|-----------|-------------|
| **Chain-of-Thought** | Complex multi-step reasoning |
| **Tree-of-Thought** | Exploring multiple solution paths |
| **ReAct** | Reasoning + tool use cycles |
| **Self-Consistency** | High-stakes or ambiguous outputs |
| **Few-Shot Learning** | Domain-specific tasks |
| **Self-Critique** | Output quality validation |
| **Role Prompting** | Assigning expert personas |
| **Structured Output** | JSON / markdown formatting |

---

## Project Structure

```
Nora-Agent/
├── src/
│   ├── prompts/
│   │   └── systemPrompts.ts          # Nora's system prompt + meta-optimizer
│   ├── tools/
│   │   ├── promptOptimizer.ts        # optimize_prompt + evaluate_prompt
│   │   ├── memeAndTrading.ts         # generate_meme_prompt + analyze_trading_narrative
│   │   ├── onchainActions.ts         # launch_token_clanker + wallet + farcaster
│   │   └── bankrActions.ts           # bankr_launch_token + bankr_swap + bankr_balance
│   ├── graph/
│   │   └── workflow.ts               # LangGraph ReAct multi-step workflow
│   ├── main.ts                       # Interactive CLI entry point
│   └── server.ts                     # Webhook server (BankrBot compatible)
├── assets/
│   └── banner.png
├── .env.example
├── LICENSE
└── README.md
```

---

## Architecture

```
  User Input (CLI / Webhook / Farcaster cast)
                      │
                      ▼
          ┌───────────────────────┐
          │    LangGraph ReAct    │
          │    Multi-Step Loop    │
          └──────────┬────────────┘
                     │
                     ▼
          ┌───────────────────────┐
          │   Claude / GPT-4o     │◄── Nora System Prompt
          └──────────┬────────────┘
                     │  tool_call
                     ▼
     ┌─────────────────────────────────────────┐
     │               Tool Layer                │
     │                                         │
     │  Prompt         Content & Alpha         │
     │  • optimize     • meme generator        │
     │  • evaluate     • narrative analysis    │
     │                                         │
     │  Clanker Direct    BankrBot             │
     │  • launch token    • bankr launch       │
     │  • check wallet    • bankr swap         │
     │  • post cast       • bankr balance      │
     └─────────────────────────────────────────┘
```

---

## Deploy

### Webhook Server

```bash
npm run dev:server
# → http://localhost:3000/webhook

curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{"message": "launch $NORA token via bankrbot"}'
```

### Deploy to Railway

```bash
# 1. Push to GitHub
# 2. Connect repo → railway.app
# 3. Add env vars in Railway dashboard
# 4. Start command: npm run dev:server
# 5. Get public URL → use as BankrBot webhook
```

---

## Scripts

```bash
npm run dev           # Interactive CLI agent
npm run dev:server    # Webhook HTTP server (port 3000)
npm run build         # Compile TypeScript → dist/
```

---

## CLI Commands

```
/help     Show help and example requests
/tools    List all available tools
/clear    Clear conversation history
/exit     Quit Nora Agent
```

---

## Contributing

Fork → Branch → PR. Contributions welcome.

```bash
git checkout -b feature/your-feature
git commit -m "feat: your change"
git push origin feature/your-feature
```

---

## License

MIT © Nora Agent — Built on [Base](https://base.org) 🔵

---

<div align="center">

**Nora Agent** · Prompt Engineering × BankrBot × Clanker × Base

[![Base](https://img.shields.io/badge/Built%20on-Base-0052FF)](https://base.org)
[![BankrBot](https://img.shields.io/badge/Powered%20by-BankrBot-orange)](https://bankr.bot)
[![Farcaster](https://img.shields.io/badge/On-Farcaster-8A63D2)](https://farcaster.xyz)

</div>
