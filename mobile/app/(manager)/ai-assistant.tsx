import { ShiftGuardAgentChat } from "@/components/ai/ShiftGuardAgentChat";
import { buildManagerAgentContext, requestOpenAIManagerReply } from "@/lib/services/openai-manager-chat";

export default function ManagerAIAssistantScreen() {
  return (
    <ShiftGuardAgentChat
      headerTitle="Operations assistant"
      headerSubtitle="OpenAI · Manager · photo · file · voice"
      welcomeConfigured="Ask about coverage, sick cover, offers, incidents, or messaging. Each reply uses a fresh snapshot of your dashboard, coverage list, and open incidents. Avoid sharing confidential client details you wouldn’t put in a roster note."
      welcomeUnconfigured="Add EXPO_PUBLIC_OPENAI_API_KEY to your .env and restart Expo."
      onSend={async ({ text, image, priorTurns }) => {
        const context = await buildManagerAgentContext();
        return requestOpenAIManagerReply({
          userMessage: text,
          context,
          priorTurns,
          image,
        });
      }}
    />
  );
}
