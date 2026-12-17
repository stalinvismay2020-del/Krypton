import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";
import { fetchWeatherByCity, getWeatherContext } from "./public-apis.mjs";

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

const allowedOrigins = new Set(
  (process.env.APP_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
app.use(cors({
  origin(origin, callback) {
    // Native Android clients generally do not send Origin. Browser clients must be allow-listed.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by KRYPTON."), false);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type"],
  maxAge: 600,
}));
app.use(express.json({ limit: "64kb" }));

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || "meta/llama-3.3-70b-instruct";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const PRIMARY_PROVIDER = (process.env.KRYPTON_PRIMARY_PROVIDER || "nvidia").toLowerCase();
const SYSTEM_INSTRUCTION =
  "You are KRYPTON, a helpful, honest, safe AI assistant. Be clear about uncertainty. Never claim to have performed actions you did not perform. Keep voice responses concise when speaking.";

async function requireSupabaseUser(req, res, next) {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    return res.status(503).json({ error: "KRYPTON sign-in is not configured on the backend yet." });
  }

  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "Sign in to use KRYPTON." });

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${match[1]}`,
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
    const user = await response.json();
    if (typeof user.id !== "string" || !user.id) {
      return res.status(401).json({ error: "Supabase did not return a valid user session." });
    }
    req.user = { id: user.id };
    return next();
  } catch {
    return res.status(503).json({ error: "KRYPTON could not verify your sign-in right now." });
  }
}

const userRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { error: "Too many requests. Please wait a moment and try again." },
});
function validateMessages(incoming) {
  if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 40) {
    return { error: "Send between 1 and 40 chat messages." };
  }
  const messages = [];
  for (const message of incoming) {
    if (!message || !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" || !message.content.trim()) {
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
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: NVIDIA_MODEL,
      messages: [
        { role: "system", content: toolContext ? `${SYSTEM_INSTRUCTION}\n\nLIVE TOOL DATA:\n${toolContext}` : SYSTEM_INSTRUCTION },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 2048,
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`NVIDIA request failed with status ${response.status}`);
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
      systemInstruction: toolContext ? `${SYSTEM_INSTRUCTION}\n\nLIVE TOOL DATA:\n${toolContext}` : SYSTEM_INSTRUCTION,
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
  });
  const answer = response.text?.trim();
  if (!answer) throw new Error("Gemini returned an empty response");
  return { answer, provider: "gemini", model: GEMINI_MODEL };
}

// Public guest access: limited by IP to protect provider quotas and prevent abuse.
const guestRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Guest limit reached. Please wait 15 minutes or sign in for your account allowance." },
});

app.post("/v1/guest/chat/completions", guestRateLimit, async (req, res) => {
  const validated = validateMessages(req.body?.messages);
  if (validated.error) return res.status(400).json({ error: validated.error });

  const providers = PRIMARY_PROVIDER === "gemini" ? [askGemini, askNvidia] : [askNvidia, askGemini];
  const lastUserMessage = [...validated.messages].reverse().find((message) => message.role === "user");
  const toolContext = lastUserMessage ? await getWeatherContext(lastUserMessage.content) : null;

  for (const providerCall of providers) {
    try {
      const result = await providerCall(validated.messages, toolContext);
      return res.json({
        choices: [{ message: { role: "assistant", content: result.answer } }],
        provider: result.provider,
        model: result.model,
        access: "guest",
      });
    } catch (error) {
      console.error("KRYPTON guest provider request failed:", error instanceof Error ? error.message : "Unknown error");
    }
  }

  const configured = Boolean(process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY);
  if (!configured) return res.status(503).json({ error: "No AI provider is configured on the KRYPTON server." });
  return res.status(502).json({ error: "KRYPTON could not get a response from either AI provider. Check provider configuration, quota and status." });
});

// All other /v1 routes still require a verified Supabase user session.
app.use("/v1", requireSupabaseUser, userRateLimit);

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
  res.json({
    ok: true,
    service: "krypton-api",
    primaryProvider: PRIMARY_PROVIDER,
    authConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY),
    providers: {
      nvidia: { configured: Boolean(process.env.NVIDIA_API_KEY), model: NVIDIA_MODEL },
      gemini: { configured: Boolean(process.env.GEMINI_API_KEY), model: GEMINI_MODEL },
    },
    weatherConfigured: Boolean(process.env.OPENWEATHER_API_KEY),
  });
});

app.post("/v1/chat/completions", async (req, res) => {
  const validated = validateMessages(req.body?.messages);
  if (validated.error) return res.status(400).json({ error: validated.error });

  const providers = PRIMARY_PROVIDER === "gemini" ? [askGemini, askNvidia] : [askNvidia, askGemini];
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
      // Avoid logging credentials, request bodies, or upstream response payloads.
      console.error("KRYPTON provider request failed:", error instanceof Error ? error.message : "Unknown error");
    }
  }

  const configured = Boolean(process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY);
  if (!configured) return res.status(503).json({ error: "No AI provider is configured on the KRYPTON server." });
  return res.status(502).json({ error: "KRYPTON could not get a response from either AI provider. Check private backend secrets, model access, quota and provider status." });
});

app.use((error, _req, res, _next) => {
  if (error?.type === "entity.too.large") return res.status(413).json({ error: "Request is too large." });
  if (error?.message === "Origin is not allowed by KRYPTON.") return res.status(403).json({ error: "This app origin is not allowed." });
  console.error("KRYPTON request failed:", error instanceof Error ? error.message : "Unknown error");
  return res.status(500).json({ error: "KRYPTON could not process the request." });
});

const port = Number(process.env.PORT || 8080);
app.listen(port, "0.0.0.0", () => {
  console.log(`KRYPTON API listening on port ${port}; primary provider: ${PRIMARY_PROVIDER}`);
});
