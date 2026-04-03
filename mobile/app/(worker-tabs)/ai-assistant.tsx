import { ShiftGuardAgentChat } from "@/components/ai/ShiftGuardAgentChat";
import { useClientDistanceM } from "@/lib/hooks/useClientDistanceM";
import { useBuildShiftAssistantContext } from "@/lib/hooks/useShiftAssistantContext";
import { useWorkerShiftsData } from "@/lib/hooks/useWorkerShiftsData";
import { countPendingOffersForWorker } from "@/lib/services/shift-offers";
import { requestOpenAIWorkerReply } from "@/lib/services/openai-shift-chat";
import { pickFocusShiftForWorker } from "@/lib/worker-shift-helpers";
import { useWorkerFlowStore } from "@/state/worker-flow-store";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";

export default function WorkerAiAssistantScreen() {
  const { shiftStarted } = useWorkerFlowStore();
  const stressSignals = useWorkerFlowStore((s) => s.stressSignals);
  const { shifts } = useWorkerShiftsData("today");
  const [offerCount, setOfferCount] = useState(0);
  useFocusEffect(
    useCallback(() => {
      void countPendingOffersForWorker().then(setOfferCount);
    }, [])
  );

  const nextShift = useMemo(() => pickFocusShiftForWorker(shifts), [shifts]);
  const lat = nextShift?.clients?.latitude ?? null;
  const lng = nextShift?.clients?.longitude ?? null;
  const { metres: distanceM } = useClientDistanceM(lat ?? undefined, lng ?? undefined);
  const isActive = shiftStarted || nextShift?.status === "active";

  const buildContext = useBuildShiftAssistantContext({
    nextShift,
    isActive,
    stressSignals,
    distanceMetres: distanceM ?? null,
    offerCount,
  });

  return (
    <ShiftGuardAgentChat
      headerSubtitle="OpenAI · Worker · photo · file · voice"
      welcomeConfigured="Ask anything, attach a photo, or use voice. OpenAI uses your roster context — follow your care plan and coordinator for clinical decisions. Avoid photos of faces or IDs unless your policy allows."
      welcomeUnconfigured="Add EXPO_PUBLIC_OPENAI_API_KEY to your .env and restart Expo."
      onSend={async ({ text, image, priorTurns }) =>
        requestOpenAIWorkerReply({
          userMessage: text,
          context: buildContext(),
          priorTurns,
          image,
        })
      }
    />
  );
}
