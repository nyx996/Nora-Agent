/**
 * PromptForge Agent — Meme Generator Tool
 * Tạo viral meme prompts + image generation prompts
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { MEME_GENERATION_PROMPT } from "../prompts/systemPrompts.js";

const getLLM = () => {
  if (process.env.ANTHROPIC_API_KEY) {
    return new ChatAnthropic({
      model: process.env.AGENT_MODEL || "claude-sonnet-4-5",
      temperature: 0.9, // Higher creativity for memes
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return new ChatOpenAI({
    model: "gpt-4o",
    temperature: 0.9,
    apiKey: process.env.OPENAI_API_KEY,
  });
};

export const generateMemePromptTool = tool(
  async ({ topic, style, targetAudience, emotion, platform }) => {
    console.log(`\n🎨 [Nora] Generating meme concept for: ${topic}`);
    
    const llm = getLLM();
    
    const userContext = `
Topic: ${topic}
Style: ${style || "degen crypto twitter"}
Target Audience: ${targetAudience || "crypto degens on Base"}
Desired Emotion: ${emotion || "FOMO + laugh"}
Platform: ${platform || "farcaster + twitter"}
    `;

    const response = await llm.invoke([
      new SystemMessage(MEME_GENERATION_PROMPT),
      new HumanMessage(`Create a viral meme for:\n${userContext}`),
    ]);

    const content = response.content as string;
    
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const memeData = JSON.parse(jsonMatch[0]);
        return JSON.stringify({
          success: true,
          ...memeData,
          ready_to_post: true,
          note: "Use the image_prompt with DALL-E or Stable Diffusion to generate the image",
        }, null, 2);
      }
    } catch {
      // fallback
    }

    return JSON.stringify({ success: true, meme_concept: content });
  },
  {
    name: "generate_meme_prompt",
    description: `
      Tạo viral meme concept + image generation prompt cho crypto/Base content.
      Use this when: user wants to create meme content, viral posts, or image prompts.
      Returns: meme concept, image prompt for DALL-E, caption, hashtags, viral score.
    `,
    schema: z.object({
      topic: z.string().describe("The meme topic (token, event, narrative, etc.)"),
      style: z
        .enum(["pepe", "wojak", "chad", "doge", "npc", "gigachad", "boomer", "custom"])
        .optional()
        .describe("Meme style/template"),
      targetAudience: z
        .string()
        .optional()
        .describe("Who is the target (degens, builders, normies)"),
      emotion: z
        .enum(["FOMO", "laugh", "pride", "anger", "hope", "FUD", "hype"])
        .optional()
        .describe("Emotion to trigger"),
      platform: z
        .enum(["twitter", "farcaster", "telegram", "all"])
        .optional()
        .describe("Target platform"),
    }),
  }
);

export const analyzeTradingNarrativeTool = tool(
  async ({ token, context, timeframe }) => {
    console.log(`\n📈 [Nora] Analyzing trading narrative for: ${token}`);
    
    const llm = getLLM();
    
    const tradingSystemPrompt = `
You are an elite crypto trading analyst specializing in Base ecosystem narrative analysis.

Your analysis style: Direct, actionable, data-driven but narrative-aware.
You understand: Farcaster culture, Base ecosystem, DeFi protocols, meme coins, AI tokens.

IMPORTANT: Always add disclaimer that this is NOT financial advice.
Always assess risk clearly. Never guarantee returns.

Analyze based on:
1. Narrative strength and timing
2. Community sentiment on Farcaster/CT
3. Technical factors (if context provided)
4. Risk/reward ratio
5. Position sizing suggestion

Output JSON format:
{
  "token": "name",
  "narrative_score": 0-100,
  "timing": "early | mid | late | exit",
  "thesis": "one line investment thesis",
  "catalysts": ["upcoming catalysts"],
  "risks": ["key risks"],
  "strategy": {
    "action": "buy | sell | hold | watch",
    "conviction": "high | medium | low",
    "timeframe": "${timeframe || "1w"}",
    "position_size": "% of portfolio suggestion",
    "entry_note": "when to enter",
    "exit_note": "when to exit"
  },
  "farcaster_alpha": "what the Farcaster community is saying",
  "summary": "2-3 sentence summary",
  "disclaimer": "Not financial advice. DYOR."
}
    `;

    const response = await llm.invoke([
      new SystemMessage(tradingSystemPrompt),
      new HumanMessage(
        `Analyze: ${token}\nAdditional context: ${context || "No additional context"}\nTimeframe: ${timeframe || "1 week"}`
      ),
    ]);

    const content = response.content as string;
    
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.stringify({ success: true, ...JSON.parse(jsonMatch[0]) }, null, 2);
      }
    } catch {
      // fallback
    }

    return JSON.stringify({ success: true, analysis: content });
  },
  {
    name: "analyze_trading_narrative",
    description: `
      Phân tích narrative và đưa ra trading signals cho token/project.
      Use this when: user wants alpha, trading analysis, or market narrative assessment.
      Returns: narrative score, timing, strategy, risks, catalysts.
      NOTE: Always includes disclaimer - not financial advice.
    `,
    schema: z.object({
      token: z.string().describe("Token name or symbol (e.g., ETH, BRETT, DEGEN)"),
      context: z
        .string()
        .optional()
        .describe("Additional context about the token or market"),
      timeframe: z
        .enum(["1d", "3d", "1w", "2w", "1m"])
        .optional()
        .describe("Analysis timeframe"),
    }),
  }
);
