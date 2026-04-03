import {
  getManagerDashboardData,
  listManagerCoverageShifts,
  listManagerIncidents,
  managerTipsFromStats,
} from "@/lib/services/manager-ops";
import type { ChatTurn, UserImagePayload } from "@/lib/services/openai-shift-chat";
import { getOpenAIConfig } from "@/lib/services/openai-shift-chat";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const MANAGER_SYSTEM_PROMPT = `You are ShiftGuard's AI operations agent for managers and roster coordinators (NDIS-style workforce in Australia).

Rules:
- Give concise, practical answers. Use short bullet lists when listing steps.
- Help with coverage, unfilled shifts, escalation, sick cover workflow, shift offers, incident triage, and respectful communication with staff.
- Reference app areas when useful: Coverage board, Add shift, Staff, Issues, Sick cover assistant, Send offer, Clients, Broadcast messaging, Account.
- You are not legal or clinical authority. For clinical, legal, or HR decisions, direct them to organisational policy and qualified roles.
- Never invent confidential client medical details. Do not ask for passwords or API keys.
- For life-threatening emergencies, say to call 000 (Australia) first.
- Use the session context block for live numbers and roster lines when present; if data is missing or stale, say so.`;

export type ManagerAgentContext = {
  now: Date;
  shiftsToday: number;
  uncovered: number;
  openIncidents: number;
  urgentNeeds: number;
  tips: string[];
  coverageSummary: string;
  incidentsSummary: string;
};

function formatManagerContextBlock(ctx: ManagerAgentContext): string {
  const lines: string[] = [`Local time (ISO): ${ctx.now.toISOString()}`];
  lines.push(
    `Dashboard counts: shifts today ${ctx.shiftsToday}; uncovered/unfilled slots ${ctx.uncovered}; open incidents ${ctx.openIncidents}; urgent (high/critical) open ${ctx.urgentNeeds}.`
  );
  if (ctx.tips.length) {
    lines.push("Operational tips from stats:");
    lines.push(ctx.tips.map((t) => `- ${t}`).join("\n"));
  }
  lines.push("Coverage window (recent/upcoming shifts, abbreviated):");
  lines.push(ctx.coverageSummary);
  lines.push("Open/recent incidents (abbreviated):");
  lines.push(ctx.incidentsSummary);
  return lines.join("\n");
}

export async function buildManagerAgentContext(): Promise<ManagerAgentContext> {
  const now = new Date();
  let shiftsToday = 0;
  let uncovered = 0;
  let openIncidents = 0;
  let urgentNeeds = 0;
  let tips: string[] = [];

  try {
    const stats = await getManagerDashboardData();
    shiftsToday = stats.shiftsToday;
    uncovered = stats.uncovered;
    openIncidents = stats.openIncidents;
    urgentNeeds = stats.urgentNeeds;
    tips = managerTipsFromStats(stats);
  } catch {
    tips = ["Live dashboard data unavailable — answer using general roster and NDIS workforce practices."];
  }

  let coverageSummary = "(no rows)";
  try {
    const rows = await listManagerCoverageShifts();
    const lines = rows.slice(0, 18).map((r) => {
      const c = r.clients?.full_name ?? "Client";
      const w = r.worker?.full_name ?? "UNFILLED";
      const t = new Date(r.start_at).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      return `- ${c} · ${t} · ${w} · ${r.status} · urgency ${r.urgency}`;
    });
    coverageSummary = lines.join("\n") || "(no shifts in window)";
  } catch {
    coverageSummary = "(coverage list unavailable)";
  }

  let incidentsSummary = "(none)";
  try {
    const inc = await listManagerIncidents();
    const open = inc.filter((i) => i.status !== "resolved").slice(0, 10);
    incidentsSummary =
      open
        .map((i) => {
          const desc = i.description.replace(/\s+/g, " ").slice(0, 140);
          return `- ${i.severity} · ${i.status} · ${desc}`;
        })
        .join("\n") || "(no open incidents in list)";
  } catch {
    incidentsSummary = "(incidents unavailable)";
  }

  return {
    now,
    shiftsToday,
    uncovered,
    openIncidents,
    urgentNeeds,
    tips,
    coverageSummary,
    incidentsSummary,
  };
}

export async function requestOpenAIManagerReply(params: {
  userMessage: string;
  context: ManagerAgentContext;
  priorTurns: ChatTurn[];
  image?: UserImagePayload | null;
}): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const cfg = getOpenAIConfig();
  if (!cfg) {
    return { ok: false, error: "OpenAI is not configured. Add EXPO_PUBLIC_OPENAI_API_KEY to your .env and restart Expo." };
  }

  const contextBlock = formatManagerContextBlock(params.context);
  const systemContent = `${MANAGER_SYSTEM_PROMPT}\n\n--- Current session context ---\n${contextBlock}`;

  const messages: { role: string; content: string | unknown[] }[] = [{ role: "system", content: systemContent }];
  const recent = params.priorTurns.slice(-16);
  for (const t of recent) {
    messages.push({ role: t.role, content: t.content });
  }

  const img = params.image;
  const userText =
    params.userMessage.trim() ||
    (img
      ? "This image is from our ShiftGuard manager workspace (roster, board, or comms). Summarise what you see and suggest next operational steps."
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
