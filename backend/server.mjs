import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.APP_ORIGIN === "*" ? true : process.env.APP_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/v1/", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const SYSTEM_INSTRUCTION =
  "You are KRYPTON, a helpful, honest, safe AI assistant. Be clear about uncertainty. Never claim to have performed actions you did not perform. Keep voice responses concise when speaking.";

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "krypton-api",
    provider: "gemini",
    model: MODEL,
    configured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post("/v1/chat/completions", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Gemini is not configured on the KRYPTON server yet." });
  }

  const incoming = req.body?.messages;
  if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 40) {
    return res.status(400).json({ error: "Send between 1 and 40 chat messages." });
  }

  const contents = [];
  for (const message of incoming) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim()
    ) {
      return res.status(400).json({ error: "Each message needs a user/assistant role and non-empty text." });
    }

    contents.push({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content.slice(0, 8000) }],
    });
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });

    const answer = response.text?.trim();
    if (!answer) {
      return res.status(502).json({ error: "Gemini returned an empty response." });
    }

    return res.json({
      choices: [{ message: { role: "assistant", content: answer } }],
      provider: "gemini",
      model: MODEL,
    });
  } catch (error) {
    // Keep provider diagnostics in server logs; never return credentials or raw upstream data.
    console.error("KRYPTON Gemini request failed:", error instanceof Error ? error.message : "Unknown error");
    return res.status(502).json({ error: "KRYPTON could not get a response from Gemini. Check the server key, model access and provider status." });
  }
});

const port = Number(process.env.PORT || 8080);
app.listen(port, "0.0.0.0", () => {
  console.log(`KRYPTON API listening on port ${port}; Gemini model: ${MODEL}`);
});
