const MAX_MESSAGES = 30;
const WINDOW_MS = 15 * 60 * 1000;
const LIMIT = 8;
const requests = new Map();

function allowRequest(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded || "unknown").split(",")[0].trim();
  const now = Date.now();
  const entry = requests.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    requests.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= LIMIT) return false;
  entry.count += 1;
  return true;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST to send a chat message." });
  }

  if (!allowRequest(req)) {
    return res.status(429).json({ error: "Guest limit reached. Please wait 15 minutes before trying again." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "KRYPTON AI is not connected yet. Add GEMINI_API_KEY to the Vercel project environment variables, then redeploy."
    });
  }

  const incoming = req.body?.messages;
  if (!Array.isArray(incoming) || incoming.length < 1 || incoming.length > MAX_MESSAGES) {
    return res.status(400).json({ error: "Send between 1 and 30 messages." });
  }

  const contents = [];
  for (const item of incoming) {
    if (!item || !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string" || !item.content.trim()) {
      return res.status(400).json({ error: "Each message must contain a valid role and non-empty text." });
    }
    contents.push({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content.slice(0, 8000) }]
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "You are KRYPTON, a helpful, honest, safe AI assistant. Be clear about uncertainty. Never claim to have performed actions you did not perform." }]
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Gemini API returned status", upstream.status);
      const message = upstream.status === 400 || upstream.status === 404
        ? "The configured Gemini model or request is invalid. Check GEMINI_MODEL in Vercel."
        : upstream.status === 429
          ? "The AI provider quota is currently exhausted. Try again later."
          : "The AI provider could not complete this request. Check the Gemini API key and project quota.";
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: message });
    }

    const answer = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!answer) return res.status(502).json({ error: "Gemini returned an empty response. Please try again." });

    return res.status(200).json({
      choices: [{ message: { role: "assistant", content: answer } }],
      provider: "gemini",
      model,
      access: "guest"
    });
  } catch (error) {
    console.error("KRYPTON AI request failed:", error instanceof Error ? error.message : "Unknown error");
    return res.status(502).json({ error: "KRYPTON could not reach the AI provider. Check the server connection and try again." });
  }
}
