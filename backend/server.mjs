import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.APP_ORIGIN === "*" ? true : process.env.APP_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/v1/", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

app.get("/health", (_req, res) => res.json({ ok: true, service: "krypton-api" }));

app.post("/v1/chat/completions", async (req, res) => {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL;

  if (!apiKey || !model) {
    return res.status(503).json({ error: "AI provider is not configured on the KRYPTON server." });
  }

  const messages = req.body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
    return res.status(400).json({ error: "Send between 1 and 40 chat messages." });
  }

  const safeMessages = messages.map((message) => {
    if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      throw new Error("Invalid message format.");
    }
    return { role: message.role, content: message.content.slice(0, 8000) };
  });

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are KRYPTON, a helpful, honest, safe AI assistant. Be clear about uncertainty. Never claim to have performed actions you did not perform." },
          ...safeMessages
        ],
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(60_000)
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(502).json({ error: data.error?.message || "The AI provider request failed." });
    }
    return res.json({ choices: data.choices || [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return res.status(500).json({ error: message === "Invalid message format." ? message : "KRYPTON could not reach the AI provider." });
  }
});

const port = Number(process.env.PORT || 8080);
app.listen(port, "0.0.0.0", () => {
  console.log(`KRYPTON API listening on port ${port}`);
});
