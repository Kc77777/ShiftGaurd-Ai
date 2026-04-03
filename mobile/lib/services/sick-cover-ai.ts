import { openAiChat } from "@/lib/services/openai-chat";

/** Optional copy helper for the sick-cover broadcast (uses OpenAI when API key is set). */
export async function draftSickCoverBroadcastMessage(params: {
  clientName: string;
  suburb: string | null;
  timeRange: string;
  candidateSummary: string;
}): Promise<{ text: string | null; error?: string }> {
  return openAiChat([
    {
      role: "system",
      content:
        "You write brief, respectful operational messages for disability support workers. Under 380 characters. Be warm and clear. Tell them to open the app Alerts tab and tap Accept if they can take the shift, or Decline if not. No guilt-tripping. One short paragraph.",
    },
    {
      role: "user",
      content: `We need emergency cover.\nClient: ${params.clientName}${params.suburb ? ` (${params.suburb})` : ""}\nTime: ${params.timeRange}\nWho we can reach: ${params.candidateSummary}\nWrite the message body only (no subject).`,
    },
  ]);
}
