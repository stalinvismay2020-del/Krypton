export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const API_URL = process.env.EXPO_PUBLIC_KRYPTON_API_URL?.replace(/\/$/, "");

export async function sendChat(messages: ChatMessage[]): Promise<string> {
  if (!API_URL) {
    throw new Error("KRYPTON backend URL is not configured yet.");
  }

  const response = await fetch(`${API_URL}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `AI request failed (${response.status})`);
  }

  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The AI provider returned an empty response.");
  }
  return answer.trim();
}
