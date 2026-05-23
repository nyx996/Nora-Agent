/**
 * PromptForge Agent — Prompt Optimizer Tool
 * Biến prompt thường → prompt pro với scoring & analysis
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { META_PROMPT_OPTIMIZER } from "../prompts/systemPrompts.js";

const getOptimizationLLM = () => {
  if (process.env.ANTHROPIC_API_KEY) {
    return new ChatAnthropic({
      model: process.env.AGENT_MODEL || "claude-sonnet-4-5",
      temperature: 0.7,
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return new ChatOpenAI({
    model: "gpt-4o",
    temperature: 0.7,
    apiKey: process.env.OPENAI_API_KEY,
  });
};

export const optimizePromptTool = tool(
  async ({ userRequest, domain, targetModel, style }) => {
    console.log(`\n🔨 [Nora] Optimizing prompt for domain: ${domain || "general"}`);
    
    const llm = getOptimizationLLM();
    
    const domainContext = domain
      ? `\nDomain Focus: ${domain.toUpperCase()}\nApply domain-specific optimizations for ${domain}.`
      : "";
    
    const styleContext = style
      ? `\nStyle Requirement: ${style}`
      : "";
    
    const targetContext = targetModel
      ? `\nTarget Model: ${targetModel} — Optimize specifically for this model's strengths.`
      : "";

    const response = await llm.invoke([
      new SystemMessage(META_PROMPT_OPTIMIZER),
      new HumanMessage(
        `Please optimize this prompt:\n\n"${userRequest}"${domainContext}${styleContext}${targetContext}`
      ),
    ]);

    const content = response.content as string;
    
    // Try to parse JSON, fallback to raw content
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return JSON.stringify({
          success: true,
          ...result,
        }, null, 2);
      }
    } catch {
      // JSON parse failed, return structured response
    }

    return JSON.stringify({
      success: true,
      original_prompt: userRequest,
      optimized_prompt: content,
      domain: domain || "general",
      note: "Prompt optimized successfully",
    }, null, 2);
  },
  {
    name: "optimize_prompt",
    description: `
      Biến prompt thường thành prompt chuyên nghiệp, tối ưu hóa cho production.
      Use this when: user wants to improve, optimize, or enhance any prompt.
      Returns: optimized prompt với techniques applied và quality score.
    `,
    schema: z.object({
      userRequest: z.string().describe("The original prompt or request to optimize"),
      domain: z
        .enum(["trading", "meme", "defi", "content", "coding", "research", "marketing", "general"])
        .optional()
        .describe("Domain to optimize for"),
      targetModel: z
        .string()
        .optional()
        .describe("Target AI model (gpt-4o, claude-opus, etc.)"),
      style: z
        .enum(["concise", "detailed", "technical", "creative", "formal", "casual"])
        .optional()
        .describe("Style of the output prompt"),
    }),
  }
);

export const evaluatePromptTool = tool(
  async ({ prompt, criteria }) => {
    console.log(`\n📊 [Nora] Evaluating prompt quality...`);
    
    const llm = getOptimizationLLM();
    
    const criteriaList = criteria?.join(", ") || 
      "clarity, specificity, context, output format, reasoning guidance, safety";
    
    const evalSystemPrompt = `
You are a Prompt Quality Evaluator. Score prompts on multiple dimensions.

Evaluation Criteria: ${criteriaList}

Return JSON:
{
  "overall_score": 0-100,
  "dimensions": {
    "clarity": { "score": 0-100, "feedback": "..." },
    "specificity": { "score": 0-100, "feedback": "..." },
    "context": { "score": 0-100, "feedback": "..." },
    "output_format": { "score": 0-100, "feedback": "..." },
    "reasoning_guidance": { "score": 0-100, "feedback": "..." }
  },
  "strengths": ["list"],
  "weaknesses": ["list"],
  "improvement_suggestions": ["specific actionable suggestions"],
  "grade": "A | B | C | D | F",
  "summary": "one paragraph evaluation"
}
    `;

    const response = await llm.invoke([
      new SystemMessage(evalSystemPrompt),
      new HumanMessage(`Evaluate this prompt:\n\n"${prompt}"`),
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

    return JSON.stringify({ success: true, evaluation: content });
  },
  {
    name: "evaluate_prompt",
    description: `
      Đánh giá chất lượng của một prompt với điểm số và feedback chi tiết.
      Use this when: user wants to know how good their prompt is.
      Returns: quality scores, strengths, weaknesses, improvement suggestions.
    `,
    schema: z.object({
      prompt: z.string().describe("The prompt to evaluate"),
      criteria: z
        .array(z.string())
        .optional()
        .describe("Specific criteria to evaluate against"),
    }),
  }
);
