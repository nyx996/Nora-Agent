/**
 * PromptForge Agent — Onchain Actions (Clanker + BankrBot)
 * Launch tokens, swap, check balances via Coinbase AgentKit + Clanker API
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";

// ============================================================
// CLANKER — Token Launch Tool
// ============================================================
export const launchTokenClankerTool = tool(
  async ({ tokenName, tokenSymbol, image, description, socialUrl, requestedBy }) => {
    console.log(`\n🚀 [Nora] Preparing token launch: ${tokenSymbol}`);
    
    const CLANKER_API_URL = process.env.CLANKER_API_URL || "https://www.clanker.world/api";
    const CLANKER_API_KEY = process.env.CLANKER_API_KEY;
    
    if (!CLANKER_API_KEY) {
      return JSON.stringify({
        success: false,
        error: "CLANKER_API_KEY not configured",
        action_required: "Add CLANKER_API_KEY to your .env file",
        docs: "https://www.clanker.world/docs",
      });
    }

    try {
      // Clanker API call to deploy token
      const payload = {
        name: tokenName,
        symbol: tokenSymbol,
        image: image || "https://imagedelivery.net/BXluQx4ige9GuW0Ia56BHw/placeholder/original",
        description: description || `${tokenName} — Launched by PromptForge Agent on Base`,
        socialUrl: socialUrl || "",
        requestedByFid: requestedBy || "promptforge-agent",
        chainId: 8453, // Base mainnet
      };

      const response = await fetch(`${CLANKER_API_URL}/tokens`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": CLANKER_API_KEY,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        return JSON.stringify({
          success: false,
          error: `Clanker API error: ${response.status}`,
          details: error,
        });
      }

      const result = await response.json() as Record<string, unknown>;
      
      return JSON.stringify({
        success: true,
        token_name: tokenName,
        token_symbol: tokenSymbol,
        contract_address: result.contractAddress || result.address,
        tx_hash: result.txHash || result.transactionHash,
        clanker_url: `https://www.clanker.world/clanker/${result.contractAddress || result.address}`,
        dexscreener_url: `https://dexscreener.com/base/${result.contractAddress || result.address}`,
        message: `✅ Token ${tokenSymbol} launched successfully on Base via Clanker!`,
        next_steps: [
          "Share the Clanker URL to build hype",
          "Create meme content with generate_meme_prompt",
          "Post launch announcement to Farcaster",
        ],
      }, null, 2);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      return JSON.stringify({
        success: false,
        error: errMsg,
        note: "Check your CLANKER_API_KEY and network connection",
      });
    }
  },
  {
    name: "launch_token_clanker",
    description: `
      Launch a new token on Base blockchain via Clanker protocol.
      Use this when: user wants to create/launch/deploy a new token on Base.
      Returns: contract address, tx hash, Clanker URL, DexScreener URL.
      IMPORTANT: Requires CLANKER_API_KEY in env. Always confirm with user before launching.
    `,
    schema: z.object({
      tokenName: z.string().describe("Full token name (e.g., 'PromptForge Token')"),
      tokenSymbol: z
        .string()
        .max(10)
        .describe("Token ticker symbol, max 10 chars (e.g., 'FORGE')"),
      image: z
        .string()
        .url()
        .optional()
        .describe("URL to token image/logo (1:1 ratio recommended)"),
      description: z
        .string()
        .optional()
        .describe("Token description for Clanker listing"),
      socialUrl: z
        .string()
        .url()
        .optional()
        .describe("Social URL (Twitter, Farcaster, website)"),
      requestedBy: z
        .string()
        .optional()
        .describe("Farcaster FID or username of requester"),
    }),
  }
);

// ============================================================
// WALLET BALANCE CHECKER
// ============================================================
export const checkWalletBalanceTool = tool(
  async ({ address, tokens }) => {
    console.log(`\n💰 [Nora] Checking wallet balance for: ${address}`);
    
    try {
      // Using public Base RPC to check ETH balance
      const rpcUrl = "https://mainnet.base.org";
      
      const ethResponse = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getBalance",
          params: [address, "latest"],
          id: 1,
        }),
      });
      
      const ethData = await ethResponse.json() as { result?: string; error?: { message: string } };
      const ethBalanceWei = ethData.result 
        ? BigInt(ethData.result)
        : BigInt(0);
      const ethBalance = Number(ethBalanceWei) / 1e18;

      const balances: Record<string, string> = {
        ETH: `${ethBalance.toFixed(6)} ETH`,
      };

      // Add token balance checks if requested
      if (tokens && tokens.length > 0) {
        balances["note"] = `ERC-20 token balances require token contract addresses. Checked ETH only.`;
      }

      return JSON.stringify({
        success: true,
        address,
        network: "Base Mainnet",
        balances,
        explorer_url: `https://basescan.org/address/${address}`,
        timestamp: new Date().toISOString(),
      }, null, 2);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      return JSON.stringify({ success: false, error: errMsg });
    }
  },
  {
    name: "check_wallet_balance",
    description: `
      Kiểm tra số dư ví trên Base blockchain.
      Use this when: user wants to check wallet balance, funds, or holdings.
      Returns: ETH balance and token balances on Base mainnet.
    `,
    schema: z.object({
      address: z
        .string()
        .regex(/^0x[a-fA-F0-9]{40}$/)
        .describe("Ethereum/Base wallet address (0x...)"),
      tokens: z
        .array(z.string())
        .optional()
        .describe("List of token symbols to check (e.g., ['USDC', 'BRETT'])"),
    }),
  }
);

// ============================================================
// FARCASTER PUBLISHER
// ============================================================
export const postToFarcasterTool = tool(
  async ({ content, channelId, embedUrl }) => {
    console.log(`\n📡 [Nora] Posting to Farcaster...`);
    
    const NEYNAR_API_KEY = process.env.NEYNAR_API_KEY;
    const FARCASTER_SIGNER_UUID = process.env.FARCASTER_SIGNER_UUID;
    
    if (!NEYNAR_API_KEY || !FARCASTER_SIGNER_UUID) {
      return JSON.stringify({
        success: false,
        error: "Farcaster not configured",
        action_required: "Add NEYNAR_API_KEY and FARCASTER_SIGNER_UUID to .env",
        draft_cast: content,
        manual_post_url: "https://warpcast.com",
        note: "Here's your cast content — post it manually!",
      });
    }

    try {
      const payload: Record<string, unknown> = {
        signer_uuid: FARCASTER_SIGNER_UUID,
        text: content,
      };

      if (channelId) payload.channel_id = channelId;
      if (embedUrl) payload.embeds = [{ url: embedUrl }];

      const response = await fetch("https://api.neynar.com/v2/farcaster/cast", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api_key": NEYNAR_API_KEY,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        return JSON.stringify({ success: false, error, draft_cast: content });
      }

      const result = await response.json() as Record<string, unknown>;
      const castData = result.cast as Record<string, unknown> | undefined;
      
      return JSON.stringify({
        success: true,
        cast_hash: castData?.hash,
        cast_url: `https://warpcast.com/~/conversations/${castData?.hash}`,
        content_posted: content,
        channel: channelId || "home feed",
        message: "✅ Posted to Farcaster successfully!",
      }, null, 2);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      return JSON.stringify({ success: false, error: errMsg, draft_cast: content });
    }
  },
  {
    name: "post_to_farcaster",
    description: `
      Đăng nội dung lên Farcaster (mạng xã hội onchain).
      Use this when: user wants to share content, announcement, or meme on Farcaster.
      Returns: cast hash, cast URL.
      IMPORTANT: Requires NEYNAR_API_KEY and FARCASTER_SIGNER_UUID in env.
    `,
    schema: z.object({
      content: z
        .string()
        .max(320)
        .describe("Cast content (max 320 chars for Farcaster)"),
      channelId: z
        .string()
        .optional()
        .describe("Farcaster channel to post in (e.g., 'base', 'defi', 'memes')"),
      embedUrl: z
        .string()
        .url()
        .optional()
        .describe("URL to embed in the cast (image, website, etc.)"),
    }),
  }
);
