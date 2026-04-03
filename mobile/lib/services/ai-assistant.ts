/** Context the assistant uses — no PHI sent externally; all logic runs on-device. */
export type ShiftAssistantContext = {
  now: Date;
  /** True when worker has clocked in (local) or roster shows active shift. */
  shiftActive: boolean;
  clientName?: string;
  shiftStartsAt?: Date;
  shiftEndsAt?: Date;
  distanceMetres?: number | null;
  stressCount?: number;
  /** Pending shift offers (home tab). */
  pendingOfferCount?: number;
};

export type ShiftAssistantInsights = {
  /** Short line under the title. */
  subtitle: string;
  /** Single clearest action for this moment. */
  primaryAction: string;
  /** Care tasks and routines (meds, documentation, safety). */
  taskReminders: string[];
  /** Time-of-day medication *prompts* — always subordinate to MAR / care plan. */
  medicationPrompts: string[];
  /** General reminders (hydration, handover, etc.). */
  reminders: string[];
  /** If the worker is unsure what to do next. */
  ifUnsure: string[];
};

const MAR_FOOTER =
  "Medication and clinical tasks: follow the client’s MAR, care plan, and your organisation’s policy only. This assistant suggests timing reminders — it is not medical advice.";

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function hour(d: Date) {
  return d.getHours() + d.getMinutes() / 60;
}

function shiftProgress(now: Date, start: Date, end: Date): number | null {
  const t0 = start.getTime();
  const t1 = end.getTime();
  if (t1 <= t0) return null;
  return clamp((now.getTime() - t0) / (t1 - t0), 0, 1);
}

function minutesUntil(now: Date, target: Date): number {
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

function uniqStrings(items: string[], max: number) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of items) {
    const t = s.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

function medicationPromptsForHour(now: Date): string[] {
  const h = hour(now);
  const out: string[] = [];
  if (h >= 6 && h < 10) {
    out.push("Morning round: if the MAR lists morning doses, prepare in a clean area, confirm five rights, and record each dose immediately after.");
  }
  if (h >= 10.5 && h < 12.5) {
    out.push("Late morning: offer fluids and a toileting check; note any PRN triggers documented on the care plan.");
  }
  if (h >= 11.5 && h < 14) {
    out.push("Midday window: lunch support plus any lunchtime or with-food medications exactly as charted — never skip observation rules.");
  }
  if (h >= 14 && h < 16.5) {
    out.push("Afternoon: watch for fatigue, pain, or behaviour shifts; PRN only within authorised parameters and document indications.");
  }
  if (h >= 16.5 && h < 20) {
    out.push("Evening: dinner assistance, evening medications per MAR, and gradual wind-down toward bedtime routine if in plan.");
  }
  if (h >= 20.5 || h < 6) {
    out.push("Night / late: night-time meds only if scheduled; maintain a safe environment and follow sleep support guidelines.");
  }
  return uniqStrings(out, 2);
}

const IF_UNSURE = [
  "Stuck on a task? Open Quick log and write what you’re unsure about — your coordinator can follow up.",
  "Client or staff safety concern? Use Report issue, stay with the client if needed, and call emergency services (000) if there is immediate danger.",
  "Medication or clinical question? Do not guess — ring your on-call coordinator or nurse line per your organisation’s escalation chart.",
  "Site or access problem? Check Client info for the address; confirm you’re at the right property before entering.",
];

function offerLines(count?: number): string[] {
  if (!count || count < 1) return [];
  if (count === 1) return ["You have a shift offer waiting — review it under Shift offers before it expires."];
  return [`You have ${count} shift offers — check Shift offers when you have a moment.`];
}

export function buildShiftAssistantInsights(ctx: ShiftAssistantContext): ShiftAssistantInsights {
  const now = ctx.now;
  const who = ctx.clientName ? ` ${ctx.clientName}` : "";
  const start = ctx.shiftStartsAt;
  const end = ctx.shiftEndsAt;
  const active = ctx.shiftActive;
  const subtitle = "Smart reminders from roster time, clock status, and location — always follow your care plan.";

  const mergeReminders = (rest: string[]) => uniqStrings([...offerLines(ctx.pendingOfferCount), ...rest], 8);

  if (active && (!start || !end)) {
    return {
      subtitle,
      primaryAction: `You’re on shift${who} — follow the care plan, capture Quick log notes as you go, and clock out only when support has truly ended.`,
      taskReminders: uniqStrings(
        [
          "Hydration, nutrition, and comfort checks at sensible intervals.",
          "Document medications only as authorised on the MAR — five rights every time.",
          "Before you leave: safety sweep, handover if needed, and sync if you were offline.",
        ],
        6
      ),
      medicationPrompts: medicationPromptsForHour(now),
      reminders: mergeReminders([MAR_FOOTER]),
      ifUnsure: IF_UNSURE.slice(0, 4),
    };
  }

  if (!start || !end) {
    return {
      subtitle,
      primaryAction: "Pick up shifts from Offers or wait for your coordinator to assign you — then open Home for today’s visit.",
      taskReminders: uniqStrings(["Skim Messages and Alerts for urgent updates before your next shift."], 6),
      medicationPrompts: [],
      reminders: mergeReminders([]),
      ifUnsure: IF_UNSURE.slice(0, 4),
    };
  }

  const beforeShift = now < start;
  const afterRosterEnd = now > end;

  let distanceNote: string | undefined;
  if (ctx.distanceMetres != null && ctx.distanceMetres > 400 && !active && beforeShift) {
    distanceNote = `You’re roughly ${ctx.distanceMetres}m from the mapped site${who ? ` for${who}` : ""} — allow travel time and verify the address before clock-in.`;
  }

  // --- Clocked in (or roster active): full shift coaching ---
  if (active) {
    const taskReminders: string[] = [];
    const reminders: string[] = [];
    if (distanceNote) reminders.push(distanceNote);
    if (afterRosterEnd) {
      reminders.push("Scheduled shift window has ended — if you’re still supporting the client, note extended time per policy and update your coordinator.");
    }

    const p = shiftProgress(now, start, end) ?? (afterRosterEnd ? 0.95 : 0.5);
    let primaryAction: string;
    if (p < 0.2) {
      primaryAction = `Start of shift${who}: build rapport, confirm comfort and goals for the visit, then follow prioritised tasks on the care plan.`;
      taskReminders.push("Baseline wellbeing check: mood, pain, nutrition/hydration since last visit.");
      taskReminders.push("Agree on the rough order of activities (personal care, meals, community, rest) for the session.");
    } else if (p < 0.55) {
      primaryAction = `Mid-shift${who}: deliver planned supports, watch for changes in presentation, and keep Quick log notes fresh while memory is clear.`;
      taskReminders.push("Hydration and toileting prompts if relevant — small checks prevent bigger incidents.");
      taskReminders.push("Document notable behaviours, refusals, and PRN use with times and outcomes.");
    } else if (p < 0.85) {
      primaryAction = `Later in the shift${who}: finish outstanding plan items, prepare for handover or evening routine, and close documentation gaps.`;
      taskReminders.push("Start a short mental handover: what the next worker or family must know.");
      taskReminders.push("Reset shared areas if light domestic tasks are in the plan.");
    } else {
      primaryAction = `Wind-down${who}: final safety check, complete Quick log, report incidents early, and clock out only after support has truly ended.`;
      taskReminders.push("Locks, appliances, and equipment left safe per client routine.");
      taskReminders.push("Confirm the client is settled or with an authorised person before leaving.");
    }

    const untilEnd = minutesUntil(now, end);
    if (!afterRosterEnd && untilEnd <= 25 && untilEnd > 0) {
      reminders.push(`About ${untilEnd} minutes left on the roster — tie up notes and medication documentation now.`);
    }

    const medicationPrompts = medicationPromptsForHour(now);
    reminders.push(MAR_FOOTER);
    if ((ctx.stressCount ?? 0) >= 2) {
      reminders.push("Several stress signals logged — pause, breathe, and use supervision or peer support if available.");
    }

    return {
      subtitle,
      primaryAction,
      taskReminders: uniqStrings(taskReminders, 6),
      medicationPrompts,
      reminders: mergeReminders(reminders),
      ifUnsure: IF_UNSURE.slice(0, 4),
    };
  }

  // --- Not clocked in ---
  const taskReminders: string[] = [];
  const reminders: string[] = [];
  if (distanceNote) reminders.push(distanceNote);

  if (afterRosterEnd) {
    return {
      subtitle,
      primaryAction: "Shift window has ended on the roster. If you were still on site, complete documentation and hand over per policy.",
      taskReminders: uniqStrings(
        ["Submit Quick log if you haven’t — incomplete notes delay care continuity.", "Check for handover messages from the previous worker."],
        6
      ),
      medicationPrompts: [],
      reminders: mergeReminders([...reminders, "If you worked past the scheduled end, record actual finish time where your organisation allows."]),
      ifUnsure: IF_UNSURE.slice(0, 4),
    };
  }

  if (beforeShift) {
    const untilStart = minutesUntil(now, start);
    let primaryAction: string;
    if (untilStart > 180) {
      primaryAction = `Your shift${who} starts in over three hours — review Client info, route, and any risk flags before you travel.`;
      taskReminders.push("Read today’s care notes or handover if available.");
      taskReminders.push("Pack keys, ID, PPE, and any required documentation templates.");
    } else if (untilStart > 45) {
      primaryAction = `Shift${who} is coming up — plan travel so you arrive with time to review the environment before start.`;
      taskReminders.push("Mental rehearsal: greeting, consent/choice, and first scheduled activities from the plan.");
      taskReminders.push("Confirm where the MAR lives and any witness rules if you administer medications.");
    } else {
      primaryAction = `Arrive at the visit${who}, introduce yourself safely, scan for hazards, then clock in when you begin paid support.`;
      taskReminders.push("Verify identity and consent to support per your organisation’s procedure.");
      taskReminders.push("Quick environment scan: trip hazards, hot surfaces, exits, and equipment checks from the plan.");
    }
    reminders.push("Do not clock in until you are ready to deliver support — GPS may confirm proximity.");
    return {
      subtitle,
      primaryAction,
      taskReminders: uniqStrings(taskReminders, 6),
      medicationPrompts: [],
      reminders: mergeReminders(reminders),
      ifUnsure: IF_UNSURE.slice(0, 4),
    };
  }

  // Inside scheduled window but not clocked in
  return {
    subtitle,
    primaryAction: `You’re inside the scheduled window${who} but not clocked in — open Clock and start the shift when support actually begins.`,
    taskReminders: uniqStrings(
      ["If you’re delayed, notify your coordinator and note the reason per policy.", "Confirm you’re at the correct address and the client is expecting you."],
      6
    ),
    medicationPrompts: [],
    reminders: mergeReminders(reminders),
    ifUnsure: IF_UNSURE.slice(0, 4),
  };
}

/** @deprecated Prefer buildShiftAssistantInsights for worker UI. */
export function getNextActionSuggestions(ctx: {
  time: Date;
  shiftActive: boolean;
  selectedActivities?: string[];
  freeText?: string;
  stressCount?: number;
  clientName?: string;
  shiftStartsAt?: Date;
  distanceMetres?: number | null;
}) {
  const ins = buildShiftAssistantInsights({
    now: ctx.time,
    shiftActive: ctx.shiftActive,
    clientName: ctx.clientName,
    shiftStartsAt: ctx.shiftStartsAt,
    stressCount: ctx.stressCount,
    distanceMetres: ctx.distanceMetres,
  });
  return [ins.primaryAction, ins.taskReminders[0] ?? ins.reminders[0] ?? ins.subtitle].filter(Boolean);
}

export function generateSmartLog(selectedActivities: string[], freeText: string) {
  const activitySentence =
    selectedActivities.length === 0
      ? "Provided scheduled support."
      : `Assisted client with ${selectedActivities.map((x) => x.toLowerCase()).join(", ")}.`;
  const extra = freeText.trim() ? ` ${freeText.trim()}` : "";
  return `${activitySentence}${extra}`.trim();
}

export function shouldSuggestIncident(stressCount: number) {
  return stressCount >= 3;
}

export function getComplianceChecklist(input: { hasNotes: boolean; hasActivities: boolean; hasIncidentReview: boolean }) {
  return [
    { key: "notes", label: "Shift notes submitted", done: input.hasNotes },
    { key: "activities", label: "Activities logged", done: input.hasActivities },
    { key: "incident", label: "Incident review completed", done: input.hasIncidentReview },
  ];
}
