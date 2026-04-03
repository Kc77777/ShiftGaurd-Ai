type VoiceSession = {
  id: string;
  startedAt: string;
};

export function startVoiceCapture(): VoiceSession {
  return { id: `voice-${Date.now()}`, startedAt: new Date().toISOString() };
}

export function stopVoiceCapture(session: VoiceSession) {
  return {
    ...session,
    stoppedAt: new Date().toISOString(),
    durationSec: Math.max(2, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)),
  };
}

export async function transcribeVoiceToStructuredNote(input: { seedText?: string; durationSec?: number }) {
  await new Promise((r) => setTimeout(r, 350));
  const base = input.seedText?.trim()
    ? input.seedText.trim()
    : "Client was feeling anxious initially, completed a calming walk and returned to baseline mood.";
  return {
    transcript: base,
    structured: `Observed client wellbeing throughout support period. ${base} Follow-up actions were completed and documented.`,
  };
}
