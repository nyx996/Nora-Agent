<div align="center">

![Nora Agent Banner](./assets/banner.png)

# Nora Agent

**Prompt Engineer × Onchain Agent on Base**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph-Latest-green?logo=langchain)](https://langchain-ai.github.io/langgraphjs/)
[![Base](https://img.shields.io/badge/Network-Base-0052FF?logo=coinbase)](https://base.org)
[![Farcaster](https://img.shields.io/badge/Farcaster-Ready-8A63D2)](https://farcaster.xyz)

*Turn any idea into a production-ready prompt. Execute it onchain. Instantly.*

[Quick Start](#-quick-start) · [Tools](#-tools) · [Architecture](#-architecture) · [Deploy](#-deploy)

</div>

---

## What is Nora Agent?

**Nora** is an AI agent that does two things exceptionally well:

1. **Prompt Engineering** — Transform any vague request into a world-class, production-ready prompt using advanced techniques (Chain-of-Thought, ReAct, Few-Shot, Self-Critique, and more)
2. **Onchain Execution** — Launch tokens on Base via Clanker, check wallet balances, post to Farcaster — all from a single conversational interface

Just tell Nora what you want. She handles the rest.

```
User:  "Make me a better prompt for writing DeFi strategies"
Nora:  → Returns optimized prompt (scored 94/100) with techniques applied

User:  "Create a viral meme about BRETT pumping"
Nora:  → Meme concept + image prompt for DALL-E + caption + hashtags

User:  "Launch a token called NORA on Base"
Nora:  → Deploys via Clanker, returns contract address + Dexscreener link

User:  "Analyze the AI narrative on Base right now"
Nora:  → Narrative score, catalysts, risks, trading strategy
```

---

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/nyx996/Nora-Agent.git
cd nora-agent

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# → Open .env and add your API keys

# 4. Run Nora
npm run dev
```

---

## Environment Setup

Open `.env` and fill in your keys:

```bash
# ── Required (pick one LLM) ──────────────────────────
ANTHROPIC_API_KEY=sk-ant-...      # Recommended — Claude
OPENAI_API_KEY=sk-...             # Alternative — GPT-4o

# ── Optional (unlock features) ───────────────────────
CLANKER_API_KEY=...               # Token launch on Base
NEYNAR_API_KEY=...                # Post to Farcaster
FARCASTER_SIGNER_UUID=...         # Farcaster signer
```

> **Minimum to get started:** Only `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` is required.
> All other keys unlock additional features progressively.

---

## Tools

| Tool | Description |
|------|-------------|
| `optimize_prompt` | Transform any prompt into a production-ready version with CoT, ReAct, Few-Shot, and Self-Critique techniques |
| `evaluate_prompt` | Score a prompt from 0–100 across multiple quality dimensions with actionable feedback |
| `generate_meme_prompt` | Create viral meme concepts with image prompts, captions, hashtags, and virality scores |
| `analyze_trading_narrative` | Get narrative scores, alpha signals, and trading strategies for Base ecosystem tokens |
| `launch_token_clanker` | Deploy a new token on Base mainnet via Clanker API |
| `check_wallet_balance` | Check ETH and token balances on Base |
| `post_to_farcaster` | Publish content directly to Farcaster via Neynar |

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
| **Constitutional AI** | Safety and alignment guardrails |

---

## Project Structure

```
nora-agent/
├── src/
│   ├── prompts/
│   │   └── systemPrompts.ts        # Nora's system prompt + meta-optimizer
│   ├── tools/
│   │   ├── promptOptimizer.ts      # optimize_prompt + evaluate_prompt
│   │   ├── memeAndTrading.ts       # generate_meme_prompt + analyze_trading_narrative
│   │   └── onchainActions.ts       # launch_token_clanker + wallet + farcaster
│   ├── graph/
│   │   └── workflow.ts             # LangGraph ReAct multi-step workflow
│   ├── main.ts                     # Interactive CLI entry point
│   └── server.ts                   # Webhook server (BankrBot compatible)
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
          │   (Agent Reasoning)   │
          └──────────┬────────────┘
                     │  tool_call
                     ▼
     ┌───────────────────────────────────┐
     │             Tool Layer            │
     │                                   │
     │  Prompt Tools    Onchain Tools    │
     │  • optimize      • clanker        │
     │  • evaluate      • wallet         │
     │                  • farcaster      │
     │  Alpha Tools                      │
     │  • meme gen                       │
     │  • narrative                      │
     └───────────────────────────────────┘
                     │
                     ▼
            Response to User
```

---

## Deploy

### Webhook Server (BankrBot / Farcaster Frame)

```bash
# Start webhook server
npm run dev:server
# → Listening at http://localhost:3000

# Test endpoint
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{"message": "optimize this prompt: write a DeFi yield strategy"}'
```

### Deploy to Railway (Free Tier)

```bash
# 1. Push to GitHub
# 2. Connect repo to Railway → railway.app
# 3. Add environment variables in Railway dashboard
# 4. Set start command: npm run dev:server
# 5. Get public URL → configure as BankrBot webhook
```

### CLI Mode

```bash
npm run dev
```

---

## Scripts

```bash
npm run dev           # Run interactive CLI agent
npm run dev:server    # Run webhook HTTP server
npm run build         # Compile TypeScript → dist/
npm run compile       # Build + run compiled output
```

---

## CLI Commands

Once running, use these inside the CLI:

```
/help     Show help and example requests
/tools    List all available tools
/clear    Clear conversation history
/exit     Quit Nora Agent
```

---

## Contributing

Contributions are welcome. Fork the repo, create a branch, and open a PR.

```bash
git checkout -b feature/your-feature
git commit -m "feat: describe your change"
git push origin feature/your-feature
```

---

## License

MIT © Nora Agent — Built on [Base](https://base.org) 🔵

---

<div align="center">

**Nora Agent** · Prompt Engineering × Onchain Actions × Base

[![Base](https://img.shields.io/badge/Built%20on-Base-0052FF)](https://base.org)
[![Farcaster](https://img.shields.io/badge/Find%20us%20on-Farcaster-8A63D2)](https://farcaster.xyz)

</div>
