import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";
import { fetchWeatherByCity, getWeatherContext } from "./public-apis.mjs";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.APP_ORIGIN === "*" ? true : process.env.APP_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/v1/", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || "meta/llama-3.3-70b-instruct";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const PRIMARY_PROVIDER = (process.env.KRYPTON_PRIMARY_PROVIDER || "nvidia").toLowerCase();
const SYSTEM_INSTRUCTION =
  "You are KRYPTON, a helpful, honest, safe AI assistant. Be clear about uncertainty. Never claim to have performed actions you did not perform. Keep voice responses concise when speaking.";

function validateMessages(incoming) {
  if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 40) {
    return { error: "Send between 1 and 40 chat messages." };
  }

  const messages = [];
  for (const message of incoming) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim()
    ) {
      return { error: "Each message needs a user/assistant role and non-empty text." };
    }
    messages.push({ role: message.role, content: message.content.slice(0, 8000) });
  }
  return { messages };
}

async function askNvidia(messages, toolContext = null) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) throw new Error("NVIDIA is not configured");
  const response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: NVIDIA_MODEL,
      messages: [{ role: "system", content: toolContext ? `${SYSTEM_INSTRUCTION}\\n\\nLIVE TOOL DATA:\\n${toolContext}` : SYSTEM_INSTRUCTION }, ...messages],
      temperature: 0.7,
      max_tokens: 2048,
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!response.ok) {
    // Do not log or return upstream response bodies; they may contain sensitive diagnostics.
    throw new Error(`NVIDIA request failed with status ${response.status}`);
  }

  const data = await response.json();
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("NVIDIA returned an empty response");
  return { answer, provider: "nvidia", model: data.model || NVIDIA_MODEL };
}

async function askGemini(messages, toolContext = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured");
  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));
  const client = new GoogleGenAI({ apiKey });
  const response = await client.models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: toolContext ? `${SYSTEM_INSTRUCTION}\\n\\nLIVE TOOL DATA:\\n${toolContext}` : SYSTEM_INSTRUCTION,
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
  });
  const answer = response.text?.trim();
  if (!answer) throw new Error("Gemini returned an empty response");
  return { answer, provider: "gemini", model: GEMINI_MODEL };
}

app.get("/v1/tools", (_req, res) => {
  res.json({
    tools: [
      { id: "weather", name: "Live weather", provider: "OpenWeatherMap", configured: Boolean(process.env.OPENWEATHER_API_KEY), endpoint: "/v1/tools/weather?city=YOUR_CITY" },
    ],
    catalog: "https://github.com/public-apis/public-apis",
  });
});

app.get("/v1/tools/weather", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  if (!city || city.length > 80) return res.status(400).json({ error: "Provide a city name up to 80 characters." });
  try {
    return res.json(await fetchWeatherByCity(city));
  } catch (error) {
    const status = Number.isInteger(error?.statusCode) ? error.statusCode : 502;
    return res.status(status).json({ error: error instanceof Error ? error.message : "Weather lookup failed." });
  }
});

app.get("/health", (_req, res) => {
  const nvidiaConfigured = Boolean(process.env.NVIDIA_API_KEY);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  res.json({
    ok: true,
    service: "krypton-api",
    primaryProvider: PRIMARY_PROVIDER,
    providers: {
      nvidia: { configured: nvidiaConfigured, model: NVIDIA_MODEL },
      gemini: { configured: geminiConfigured, model: GEMINI_MODEL },
    },
    configured: nvidiaConfigured || geminiConfigured,
  });
});

app.post("/v1/chat/completions", async (req, res) => {
  const validated = validateMessages(req.body?.messages);
  if (validated.error) return res.status(400).json({ error: validated.error });

  const providers = PRIMARY_PROVIDER === "gemini"
    ? [askGemini, askNvidia]
    : [askNvidia, askGemini];

  const lastUserMessage = [...validated.messages].reverse().find((message) => message.role === "user");
  const toolContext = lastUserMessage ? await getWeatherContext(lastUserMessage.content) : null;

  for (const providerCall of providers) {
    try {
      const result = await providerCall(validated.messages, toolContext);
      return res.json({
        choices: [{ message: { role: "assistant", content: result.answer } }],
        provider: result.provider,
        model: result.model,
      });
    } catch (error) {
      console.error("KRYPTON provider request failed:", error instanceof Error ? error.message : "Unknown error");
    }
  }

  const anyProviderConfigured = Boolean(process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY);
  if (!anyProviderConfigured) {
    return res.status(503).json({ error: "No AI provider is configured on the KRYPTON server." });
  }
  return res.status(502).json({
    error: "KRYPTON could not get a response from NVIDIA or Gemini. Check backend secrets, model access, quota and provider status.",
  });
});

const port = Number(process.env.PORT || 8080);
app.listen(port, "0.0.0.0", () => {
  console.log(`KRYPTON API listening on port ${port}; primary provider: ${PRIMARY_PROVIDER}`);
});
