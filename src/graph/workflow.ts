/**
 * PromptForge Agent — LangGraph Workflow
 * Multi-step reasoning graph với tool calling
 */

import { StateGraph, Annotation, END, START } from "@langchain/langgraph";
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatOpenAI } from "@langchain/openai";
import { BaseMessage, HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import { ToolMessage } from "@langchain/core/messages";
import { optimizePromptTool, evaluatePromptTool } from "../tools/promptOptimizer.js";
import { generateMemePromptTool, analyzeTradingNarrativeTool } from "../tools/memeAndTrading.js";
import { launchTokenClankerTool, checkWalletBalanceTool, postToFarcasterTool } from "../tools/onchainActions.js";
import { bankrLaunchTokenTool, bankrSwapTool, bankrBalanceTool } from "../tools/bankrActions.js";
import { PROMPTFORGE_SYSTEM_PROMPT } from "../prompts/systemPrompts.js";

// All available tools
export const ALL_TOOLS = [
  // Prompt tools
  optimizePromptTool,
  evaluatePromptTool,
  // Content & alpha tools
  generateMemePromptTool,
  analyzeTradingNarrativeTool,
  // Onchain — Clanker direct
  launchTokenClankerTool,
  checkWalletBalanceTool,
  postToFarcasterTool,
  // Onchain — BankrBot via Farcaster
  bankrLaunchTokenTool,
  bankrSwapTool,
  bankrBalanceTool,
];

// Tool executor map
type ToolFn = (args: Record<string, unknown>) => Promise<string>;

async function invokeToolSafe(
  toolFn: (...args: unknown[]) => Promise<unknown>,
  args: Record<string, unknown>
): Promise<string> {
  const result = await toolFn(args);
  return typeof result === "string" ? result : JSON.stringify(result);
}

const TOOL_MAP: Record<string, ToolFn> = {
  // Prompt tools
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  optimize_prompt: (args) => invokeToolSafe((a) => optimizePromptTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  evaluate_prompt: (args) => invokeToolSafe((a) => evaluatePromptTool.invoke(a as any), args),
  // Content & alpha tools
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generate_meme_prompt: (args) => invokeToolSafe((a) => generateMemePromptTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  analyze_trading_narrative: (args) => invokeToolSafe((a) => analyzeTradingNarrativeTool.invoke(a as any), args),
  // Onchain — Clanker direct
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  launch_token_clanker: (args) => invokeToolSafe((a) => launchTokenClankerTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  check_wallet_balance: (args) => invokeToolSafe((a) => checkWalletBalanceTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  post_to_farcaster: (args) => invokeToolSafe((a) => postToFarcasterTool.invoke(a as any), args),
  // Onchain — BankrBot via Farcaster
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bankr_launch_token: (args) => invokeToolSafe((a) => bankrLaunchTokenTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bankr_swap: (args) => invokeToolSafe((a) => bankrSwapTool.invoke(a as any), args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bankr_balance: (args) => invokeToolSafe((a) => bankrBalanceTool.invoke(a as any), args),
};

// State definition
const GraphState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
  iterationCount: Annotation<number>({
    reducer: (_x, y) => y,
    default: () => 0,
  }),
});

type GraphStateType = typeof GraphState.State;

// Get LLM with tools bound
const getLLMWithTools = () => {
  const model = process.env.AGENT_MODEL || "claude-sonnet-4-5";
  const maxIterations = parseInt(process.env.MAX_ITERATIONS || "10");
  
  if (process.env.ANTHROPIC_API_KEY) {
    const llm = new ChatAnthropic({
      model,
      temperature: parseFloat(process.env.AGENT_TEMPERATURE || "0.7"),
      apiKey: process.env.ANTHROPIC_API_KEY,
      maxTokens: 4096,
    });
    return { llm: llm.bindTools(ALL_TOOLS), maxIterations };
  }
  
  const llm = new ChatOpenAI({
    model: "gpt-4o",
    temperature: parseFloat(process.env.AGENT_TEMPERATURE || "0.7"),
    apiKey: process.env.OPENAI_API_KEY,
  });
  return { llm: llm.bindTools(ALL_TOOLS), maxIterations };
};

// ============================================================
// GRAPH NODES
// ============================================================

/**
 * Agent Node — Main reasoning step
 */
async function agentNode(state: GraphStateType): Promise<Partial<GraphStateType>> {
  const { llm } = getLLMWithTools();
  const iteration = state.iterationCount + 1;
  
  console.log(`\n🤖 [Nora] Agent thinking... (step ${iteration})`);
  
  // Add system prompt if this is the first message
  const messages: BaseMessage[] = state.messages.length === 0 || 
    !(state.messages[0] instanceof SystemMessage)
    ? [new SystemMessage(PROMPTFORGE_SYSTEM_PROMPT), ...state.messages]
    : state.messages;

  const response = await llm.invoke(messages);
  
  return {
    messages: [response],
    iterationCount: iteration,
  };
}

/**
 * Tool Executor Node — Runs tool calls
 */
async function toolExecutorNode(state: GraphStateType): Promise<Partial<GraphStateType>> {
  const lastMessage = state.messages[state.messages.length - 1] as AIMessage;
  
  if (!lastMessage.tool_calls || lastMessage.tool_calls.length === 0) {
    return { messages: [] };
  }

  const toolResults: ToolMessage[] = [];
  
  for (const toolCall of lastMessage.tool_calls) {
    console.log(`\n🔧 [Nora] Executing tool: ${toolCall.name}`);
    
    const toolFn = TOOL_MAP[toolCall.name];
    
    if (!toolFn) {
      toolResults.push(
        new ToolMessage({
          content: JSON.stringify({ error: `Tool ${toolCall.name} not found` }),
          tool_call_id: toolCall.id || "unknown",
          name: toolCall.name,
        })
      );
      continue;
    }

    try {
      const result = await toolFn(toolCall.args as Record<string, unknown>);
      console.log(`✅ [Nora] Tool ${toolCall.name} completed`);
      
      toolResults.push(
        new ToolMessage({
          content: result,
          tool_call_id: toolCall.id || "unknown",
          name: toolCall.name,
        })
      );
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`❌ [Nora] Tool ${toolCall.name} failed: ${errMsg}`);
      
      toolResults.push(
        new ToolMessage({
          content: JSON.stringify({ error: errMsg }),
          tool_call_id: toolCall.id || "unknown",
          name: toolCall.name,
        })
      );
    }
  }

  return { messages: toolResults };
}

// ============================================================
// ROUTING LOGIC
// ============================================================

function shouldContinue(state: GraphStateType): "tools" | typeof END {
  const lastMessage = state.messages[state.messages.length - 1] as AIMessage;
  const { maxIterations } = getLLMWithTools();
  
  // Max iterations safety
  if (state.iterationCount >= maxIterations) {
    console.log(`\n⚠️ [Nora] Max iterations (${maxIterations}) reached`);
    return END;
  }
  
  // Check if there are tool calls
  if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
    return "tools";
  }
  
  return END;
}

// ============================================================
// BUILD GRAPH
// ============================================================

export function buildPromptForgeGraph() {
  const graph = new StateGraph(GraphState)
    .addNode("agent", agentNode)
    .addNode("tools", toolExecutorNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", shouldContinue, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agent");

  return graph.compile();
}

export { GraphState };
