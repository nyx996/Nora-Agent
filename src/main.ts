/**
 * PromptForge Agent — Main Entry Point
 * Interactive CLI + Webhook-ready agent
 */

import * as dotenv from "dotenv";
dotenv.config();

import * as readline from "readline";
import { HumanMessage, BaseMessage } from "@langchain/core/messages";
import { buildPromptForgeGraph } from "./graph/workflow.js";

// ASCII Art Banner
const BANNER = `
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║    ███╗   ██╗ ██████╗ ██████╗  █████╗                    ║
║    ████╗  ██║██╔═══██╗██╔══██╗██╔══██╗                   ║
║    ██╔██╗ ██║██║   ██║██████╔╝███████║                   ║
║    ██║╚██╗██║██║   ██║██╔══██╗██╔══██║                   ║
║    ██║ ╚████║╚██████╔╝██║  ██║██║  ██║                   ║
║    ╚═╝  ╚═══╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝                   ║
║                                                           ║
║      █████╗  ██████╗ ███████╗███╗   ██╗████████╗          ║
║    ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝          ║
║    ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║             ║
║    ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║             ║
║    ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║             ║
║    ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝             ║
║                                                           ║
║    ✦ Prompt Engineer × Onchain Agent on Base ✦           ║
║    Version 1.0.0 | LangGraph + Coinbase CDP + Clanker    ║
╚═══════════════════════════════════════════════════════════╝
`;

const HELP_TEXT = `
📚 Available Commands:
  /help     — Show this help message
  /tools    — List all available tools
  /clear    — Clear conversation history
  /exit     — Exit Nora Agent

✦ What Nora can do:
  • Optimize any prompt → make it production-ready
  • Evaluate prompt quality with detailed scoring
  • Generate viral meme concepts + image prompts
  • Analyze trading narratives & alpha signals on Base
  • Launch tokens on Base via Clanker
  • Check wallet balances on Base
  • Post directly to Farcaster

💡 Example requests:
  "Optimize this prompt: write me a DeFi strategy"
  "Create a meme about BRETT token pumping"
  "Analyze the AI narrative on Base right now"
  "Launch a token called NORA on Base"
  "Check balance for 0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
  "Post this to Farcaster: Nora Agent is live! ✦"
`;

// Validate environment
function validateEnv(): void {
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
  
  if (!hasAnthropicKey && !hasOpenAIKey) {
    console.error("\n❌ ERROR: No LLM API key found!");
    console.error("   Set ANTHROPIC_API_KEY or OPENAI_API_KEY in your .env file");
    console.error("   Copy .env.example to .env and fill in your keys\n");
    process.exit(1);
  }
  
  const activeProvider = hasAnthropicKey ? "Anthropic Claude" : "OpenAI GPT-4";
  const model = process.env.AGENT_MODEL || (hasAnthropicKey ? "claude-sonnet-4-5" : "gpt-4o");
  
  console.log(`\n✅ LLM Provider: ${activeProvider}`);
  console.log(`✅ Model: ${model}`);
  
  if (process.env.CLANKER_API_KEY) {
    console.log("✅ Clanker: Configured (token launch enabled)");
  } else {
    console.log("⚠️  Clanker: Not configured — add CLANKER_API_KEY to enable token launch");
  }
  
  if (process.env.NEYNAR_API_KEY) {
    console.log("✅ Farcaster: Configured (posting enabled)");
  } else {
    console.log("⚠️  Farcaster: Not configured — add NEYNAR_API_KEY to enable posting");
  }
}

// Format agent response for display
function formatResponse(response: string): string {
  return `\n🔨 PromptForge:\n${"─".repeat(60)}\n${response}\n${"─".repeat(60)}\n`;
}

// Main interactive loop
async function runInteractiveMode(): Promise<void> {
  console.log(BANNER);
  validateEnv();
  
  console.log("\n💬 Type your request or '/help' for commands. Press Ctrl+C to exit.\n");
  
  const graph = buildPromptForgeGraph();
  let conversationHistory: BaseMessage[] = [];
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "\n👤 You: ",
  });

  rl.prompt();

  rl.on("line", async (line) => {
    const input = line.trim();
    
    if (!input) {
      rl.prompt();
      return;
    }

    // Handle slash commands
    if (input.startsWith("/")) {
      switch (input.toLowerCase()) {
        case "/help":
          console.log(HELP_TEXT);
          break;
        case "/tools":
          console.log(`\n✦ Available Tools:
  1. optimize_prompt           — Optimize any prompt to production quality
  2. evaluate_prompt           — Score and analyze prompt quality (0-100)
  3. generate_meme_prompt      — Create viral meme concepts + image prompts
  4. analyze_trading_narrative — Get trading signals and narrative analysis
  5. launch_token_clanker      — Deploy a token on Base via Clanker
  6. check_wallet_balance      — Check ETH balance on Base mainnet
  7. post_to_farcaster         — Publish to Farcaster social network\n`);
          break;
        case "/clear":
          conversationHistory = [];
          console.log("\n🧹 Conversation cleared.\n");
          break;
        case "/exit":
          console.log("\n✦ Goodbye. Keep building.\n");
          rl.close();
          process.exit(0);
          break;
        default:
          console.log(`\n❓ Unknown command: ${input}. Type /help for available commands.\n`);
      }
      rl.prompt();
      return;
    }

    // Process with agent
    try {
      console.log("\n⏳ Thinking...");
      
      const userMessage = new HumanMessage(input);
      conversationHistory.push(userMessage);
      
      const result = await graph.invoke({
        messages: conversationHistory,
        iterationCount: 0,
      });
      
      // Update history with full conversation
      conversationHistory = result.messages.filter(
        (m: { constructor: { name: string } }) => m.constructor.name !== "ToolMessage"
      );
      
      // Get last AI response
      const lastMessage = result.messages[result.messages.length - 1];
      const responseText = typeof lastMessage.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage.content, null, 2);
      
      console.log(formatResponse(responseText));
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`\n❌ Error: ${errMsg}\n`);
    }
    
    rl.prompt();
  });

    rl.on("close", () => {
    console.log("\n✦ Goodbye. Keep building.\n");
    process.exit(0);
  });
}

// ============================================================
// SINGLE MESSAGE MODE (for BankrBot / Webhook usage)
// ============================================================
export async function processMessage(message: string): Promise<string> {
  const graph = buildPromptForgeGraph();
  
  const result = await graph.invoke({
    messages: [new HumanMessage(message)],
    iterationCount: 0,
  });
  
  const lastMessage = result.messages[result.messages.length - 1];
  return typeof lastMessage.content === "string"
    ? lastMessage.content
    : JSON.stringify(lastMessage.content, null, 2);
}

// Entry point
runInteractiveMode().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
