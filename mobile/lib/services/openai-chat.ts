type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Calls OpenAI Chat Completions when `EXPO_PUBLIC_OPENAI_API_KEY` is set.
 * Optional model override: `EXPO_PUBLIC_OPENAI_MODEL` (default `gpt-4o-mini`).
 */
export async function openAiChat(messages: ChatMessage[]): Promise<{ text: string | null; error?: string }> {
  const key = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
  if (!key) return { text: null, error: "Add EXPO_PUBLIC_OPENAI_API_KEY to use live AI." };

  const model = process.env.EXPO_PUBLIC_OPENAI_MODEL?.trim() || "gpt-4o-mini";

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.35,
        max_tokens: 700,
      }),
    });

    const raw = await res.text();
    if (!res.ok) {
      return { text: null, error: raw.slice(0, 200) || `HTTP ${res.status}` };
    }
    const json = JSON.parse(raw) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim() ?? null;
    return { text };
  } catch (e) {
    return { text: null, error: e instanceof Error ? e.message : "Network error" };
  }
}
