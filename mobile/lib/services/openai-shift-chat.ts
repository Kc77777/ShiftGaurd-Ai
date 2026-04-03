import type { ShiftAssistantContext } from "@/lib/services/ai-assistant";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const SYSTEM_PROMPT = `You are ShiftGuard Care's in-app assistant for disability support workers in Australia (NDIS-style community support).

Rules:
- Give short, practical answers (a few sentences unless they ask for a list). Use clear plain English.
- You are not a clinician. For medications, only remind them to follow the MAR, care plan, and organisational policy—never invent doses or schedules.
- For emergencies, tell them to call 000 (Australia) first when life-threatening.
- You may explain how to use the app: Clock tab for check-in/out, Quick log for shift notes, Client info for address/map, Report issue for incidents, Offers tab for shift invitations, Alerts for sick cover.
- If you lack information, say so and suggest they contact their coordinator.
- Never share or ask for passwords, API keys, or full NDIS numbers.`;

function formatContextBlock(ctx: ShiftAssistantContext): string {
  const lines: string[] = [`Local time (ISO): ${ctx.now.toISOString()}`];
  lines.push(ctx.shiftActive ? "Roster/clock: worker appears ON shift (clocked in or active)." : "Roster/clock: worker not clocked in.");
  if (ctx.clientName) lines.push(`Focus visit label (as shown in app): ${ctx.clientName}`);
  if (ctx.shiftStartsAt && ctx.shiftEndsAt) {
    lines.push(`Scheduled window (ISO): ${ctx.shiftStartsAt.toISOString()} → ${ctx.shiftEndsAt.toISOString()}`);
  }
  if (ctx.distanceMetres != null) lines.push(`Approx. metres from mapped site (if GPS available): ${ctx.distanceMetres}`);
  if ((ctx.pendingOfferCount ?? 0) > 0) lines.push(`Pending shift offers count: ${ctx.pendingOfferCount}`);
  if ((ctx.stressCount ?? 0) > 0) lines.push(`In-app stress-marker count this session: ${ctx.stressCount}`);
  return lines.join("\n");
}

export function getOpenAIConfig(): { apiKey: string; model: string } | null {
  const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.EXPO_PUBLIC_OPENAI_MODEL?.trim() || "gpt-4o-mini";
  return { apiKey, model };
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type UserImagePayload = { base64: string; mimeType: string };

export async function requestOpenAIWorkerReply(params: {
  userMessage: string;
  context: ShiftAssistantContext;
  priorTurns: ChatTurn[];
  /** Vision-capable models (e.g. gpt-4o-mini) can analyse the image. */
  image?: UserImagePayload | null;
}): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const cfg = getOpenAIConfig();
  if (!cfg) {
    return { ok: false, error: "OpenAI is not configured. Add EXPO_PUBLIC_OPENAI_API_KEY to your .env and restart Expo." };
  }

  const contextBlock = formatContextBlock(params.context);
  const systemContent = `${SYSTEM_PROMPT}\n\n--- Current session context ---\n${contextBlock}`;

  const messages: { role: string; content: string | unknown[] }[] = [{ role: "system", content: systemContent }];
  const recent = params.priorTurns.slice(-16);
  for (const t of recent) {
    messages.push({ role: t.role, content: t.content });
  }

  const img = params.image;
  const userText =
    params.userMessage.trim() ||
    (img
      ? "This image is from my support shift in ShiftGuard. What do you see, and what should I note or escalate?"
      : "");

  if (img?.base64) {
    messages.push({
      role: "user",
      content: [
        { type: "text", text: userText },
        {
          type: "image_url",
          image_url: {
            url: `data:${img.mimeType || "image/jpeg"};base64,${img.base64}`,
          },
        },
      ],
    });
  } else {
    messages.push({ role: "user", content: userText });
  }

  try {
    const res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        max_tokens: img?.base64 ? 900 : 700,
        temperature: 0.35,
      }),
    });

    const raw = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return { ok: false, error: res.ok ? "Invalid response from OpenAI." : raw.slice(0, 200) };
    }

    if (!res.ok) {
      const err = data as { error?: { message?: string } };
      const msg = err.error?.message ?? `Request failed (${res.status})`;
      return { ok: false, error: msg };
    }

    const choices = (data as { choices?: { message?: { content?: string } }[] }).choices;
    const text = choices?.[0]?.message?.content?.trim();
    if (!text) return { ok: false, error: "Empty reply from OpenAI." };
    return { ok: true, text };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error talking to OpenAI." };
  }
}
