const WHISPER_URL = "https://api.openai.com/v1/audio/transcriptions";

export async function transcribeAudioFile(uri: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "OpenAI is not configured." };
  }

  const form = new FormData();
  form.append("model", "whisper-1");
  form.append("file", {
    uri,
    name: "recording.m4a",
    type: "audio/m4a",
  } as unknown as Blob);

  try {
    const res = await fetch(WHISPER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });
    const raw = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return { ok: false, error: res.ok ? "Invalid Whisper response." : raw.slice(0, 160) };
    }
    if (!res.ok) {
      const err = data as { error?: { message?: string } };
      return { ok: false, error: err.error?.message ?? `Whisper failed (${res.status})` };
    }
    const text = String((data as { text?: string }).text ?? "").trim();
    if (!text) return { ok: false, error: "No speech detected." };
    return { ok: true, text };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Whisper network error." };
  }
}
