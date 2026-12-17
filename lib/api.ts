export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const API_URL = process.env.EXPO_PUBLIC_KRYPTON_API_URL?.replace(/\/$/, "");

export async function sendChat(
  messages: ChatMessage[],
  accessToken: string | null,
): Promise<{ answer: string; provider?: string; model?: string }> {
  if (!API_URL) throw new Error("KRYPTON AI server is not configured yet.");

  const guest = !accessToken;
  const response = await fetch(
    `${API_URL}${guest ? "/v1/guest/chat/completions" : "/v1/chat/completions"}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ messages }),
      signal: AbortSignal.timeout(50_000),
    },
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `AI request failed (${response.status})`);
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("The AI provider returned an empty response.");
  return { answer: answer.trim(), provider: data.provider, model: data.model };
}
