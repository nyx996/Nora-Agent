/**
 * Nora Agent — Webhook Server
 * BankrBot-compatible HTTP server for Farcaster frame integration
 */

import * as dotenv from "dotenv";
dotenv.config();

import * as http from "http";
import { processMessage } from "./main.js";

const PORT = process.env.PORT || 3000;

interface WebhookBody {
  message?: string;
  text?: string;
  data?: {
    text?: string;
    castText?: string;
  };
}

const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      agent: "Nora Agent",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    }));
    return;
  }

  // Main webhook endpoint
  if (req.method === "POST" && (req.url === "/" || req.url === "/webhook")) {
    let body = "";
    
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    
    req.on("end", async () => {
      try {
        const data: WebhookBody = JSON.parse(body);
        
        // Support multiple payload formats (BankrBot, Warpcast, custom)
        const message = 
          data.message || 
          data.text || 
          data.data?.text ||
          data.data?.castText ||
          "";
        
        if (!message) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "No message provided" }));
          return;
        }

        console.log(`\n📨 Webhook received: "${message.substring(0, 100)}..."`);
        
        const response = await processMessage(message);
        
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          response,
          agent: "Nora Agent",
          timestamp: new Date().toISOString(),
        }));
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        console.error("Webhook error:", errMsg);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: errMsg }));
      }
    });
    return;
  }

  // 404
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`\n🚀 Nora Agent Webhook Server running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Webhook: POST http://localhost:${PORT}/webhook\n`);
});

export default server;
