/**
 * Nora Agent — BankrBot Integration Tool
 * Launch tokens + swap via @bankr on Farcaster
 * 
 * BankrBot commands:
 *   @bankr launch $SYMBOL token name
 *   @bankr buy $SYMBOL with X ETH
 *   @bankr sell X $SYMBOL
 *   @bankr swap X ETH for $SYMBOL
 *   @bankr balance
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";

const NEYNAR_API_KEY   = process.env.NEYNAR_API_KEY   || "";
const SIGNER_UUID      = process.env.FARCASTER_SIGNER_UUID || "";
const BANKR_FID        = "466111"; // @bankr official FID on Farcaster

// ── Helper: post a cast mentioning @bankr ──────────────────────
async function postBankrCast(text: string, replyTo?: string): Promise<{
  success: boolean;
  cast_hash?: string;
  cast_url?: string;
  error?: string;
  draft?: string;
}> {
  if (!NEYNAR_API_KEY || !SIGNER_UUID) {
    return {
      success: false,
      error: "Farcaster not configured",
      draft: text,
    };
  }

  const payload: Record<string, unknown> = {
    signer_uuid: SIGNER_UUID,
    text,
    mentions: [parseInt(BANKR_FID)],
  };

  if (replyTo) {
    payload.parent = replyTo;
  }

  const res = await fetch("https://api.neynar.com/v2/farcaster/cast", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api_key": NEYNAR_API_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    return { success: false, error: err, draft: text };
  }

  const data = await res.json() as { cast?: { hash?: string } };
  const hash = data?.cast?.hash;

  return {
    success: true,
    cast_hash: hash,
    cast_url: `https://warpcast.com/~/conversations/${hash}`,
  };
}

// ============================================================
// BANKR LAUNCH TOKEN
// ============================================================
export const bankrLaunchTokenTool = tool(
  async ({ tokenSymbol, tokenName, imageUrl }) => {
    console.log(`\n🏦 [Nora] Launching token via BankrBot: $${tokenSymbol}`);

    // BankrBot command format: @bankr launch $SYMBOL Name [image_url]
    const castText = imageUrl
      ? `@bankr launch $${tokenSymbol} ${tokenName} ${imageUrl}`
      : `@bankr launch $${tokenSymbol} ${tokenName}`;

    if (!NEYNAR_API_KEY || !SIGNER_UUID) {
      return JSON.stringify({
        success: false,
        error: "Farcaster credentials not configured",
        action_required: "Add NEYNAR_API_KEY and FARCASTER_SIGNER_UUID to .env",
        manual_command: castText,
        instruction: `Post this on Farcaster to launch via BankrBot:\n"${castText}"`,
      }, null, 2);
    }

    const result = await postBankrCast(castText);

    if (!result.success) {
      return JSON.stringify({
        success: false,
        error: result.error,
        manual_command: castText,
        instruction: `Post this manually on Warpcast:\n"${castText}"`,
      }, null, 2);
    }

    return JSON.stringify({
      success: true,
      method: "BankrBot via Farcaster",
      token_symbol: tokenSymbol,
      token_name: tokenName,
      cast_text: castText,
      cast_hash: result.cast_hash,
      cast_url: result.cast_url,
      message: `✅ BankrBot command sent! @bankr will deploy $${tokenSymbol} on Base.`,
      note: "BankrBot typically responds within 30-60 seconds with the contract address.",
      next_steps: [
        `Check ${result.cast_url} for BankrBot's response`,
        "BankrBot will reply with contract address + DexScreener link",
        "Share the reply cast to build hype",
      ],
    }, null, 2);
  },
  {
    name: "bankr_launch_token",
    description: `
      Launch a token on Base via BankrBot on Farcaster.
      Posts "@bankr launch $SYMBOL name" as a Farcaster cast.
      BankrBot automatically deploys the token on Base and replies with contract address.
      Use this when: user wants to launch token through BankrBot/Farcaster (social launch).
      Requires: NEYNAR_API_KEY + FARCASTER_SIGNER_UUID in .env.
      Alternative: use launch_token_clanker for direct Clanker API deployment.
    `,
    schema: z.object({
      tokenSymbol: z
        .string()
        .max(10)
        .describe("Token ticker symbol, max 10 chars (e.g. 'NORA')"),
      tokenName: z
        .string()
        .describe("Full token name (e.g. 'Nora Agent Token')"),
      imageUrl: z
        .string()
        .url()
        .optional()
        .describe("Optional URL to token image/logo"),
    }),
  }
);

// ============================================================
// BANKR SWAP
// ============================================================
export const bankrSwapTool = tool(
  async ({ action, amount, fromToken, toToken }) => {
    console.log(`\n🔄 [Nora] Swap via BankrBot: ${action}`);

    let castText = "";

    if (action === "buy") {
      castText = `@bankr buy $${toToken} with ${amount} ETH`;
    } else if (action === "sell") {
      castText = `@bankr sell ${amount} $${fromToken}`;
    } else {
      castText = `@bankr swap ${amount} ${fromToken} for $${toToken}`;
    }

    if (!NEYNAR_API_KEY || !SIGNER_UUID) {
      return JSON.stringify({
        success: false,
        error: "Farcaster credentials not configured",
        manual_command: castText,
        instruction: `Post this on Farcaster to swap via BankrBot:\n"${castText}"`,
      }, null, 2);
    }

    const result = await postBankrCast(castText);

    if (!result.success) {
      return JSON.stringify({
        success: false,
        error: result.error,
        manual_command: castText,
      }, null, 2);
    }

    return JSON.stringify({
      success: true,
      method: "BankrBot via Farcaster",
      command: castText,
      cast_hash: result.cast_hash,
      cast_url: result.cast_url,
      message: `✅ Swap command sent to @bankr!`,
      note: "BankrBot will execute the swap and reply with transaction details.",
    }, null, 2);
  },
  {
    name: "bankr_swap",
    description: `
      Execute token swaps via BankrBot on Farcaster.
      Supports: buy (ETH → token), sell (token → ETH), swap (token → token).
      Use this when: user wants to buy/sell/swap tokens using BankrBot.
      Requires: NEYNAR_API_KEY + FARCASTER_SIGNER_UUID in .env.
    `,
    schema: z.object({
      action: z
        .enum(["buy", "sell", "swap"])
        .describe("Type of trade action"),
      amount: z
        .string()
        .describe("Amount to trade (e.g. '0.1' for 0.1 ETH, '1000' for 1000 tokens)"),
      fromToken: z
        .string()
        .optional()
        .describe("Token to sell/swap from (e.g. 'ETH', 'USDC')"),
      toToken: z
        .string()
        .optional()
        .describe("Token to buy/swap to (e.g. 'BRETT', 'DEGEN')"),
    }),
  }
);

// ============================================================
// BANKR BALANCE CHECK
// ============================================================
export const bankrBalanceTool = tool(
  async () => {
    console.log(`\n💰 [Nora] Checking balance via BankrBot...`);

    const castText = "@bankr balance";

    if (!NEYNAR_API_KEY || !SIGNER_UUID) {
      return JSON.stringify({
        success: false,
        error: "Farcaster credentials not configured",
        manual_command: castText,
        instruction: "Post '@bankr balance' on Farcaster to check your balance",
      }, null, 2);
    }

    const result = await postBankrCast(castText);

    return JSON.stringify({
      success: result.success,
      method: "BankrBot via Farcaster",
      cast_url: result.cast_url,
      message: result.success
        ? "✅ Balance request sent! BankrBot will reply with your portfolio."
        : `Failed: ${result.error}`,
    }, null, 2);
  },
  {
    name: "bankr_balance",
    description: `
      Check wallet balance via BankrBot on Farcaster.
      Posts "@bankr balance" as a Farcaster cast.
      BankrBot replies with your full portfolio breakdown.
      Use this when: user wants to check balance through BankrBot.
    `,
    schema: z.object({}),
  }
);
