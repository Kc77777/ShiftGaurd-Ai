import { SendShiftOfferContent } from "@/components/roster/SendShiftOfferContent";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function CoordinatorSendOfferScreen() {
  const { shiftId } = useLocalSearchParams<{ shiftId: string }>();
  const id = shiftId ? String(shiftId) : "";

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Send shift offer" />
      {!id ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: theme.colors.danger }}>Missing shift. Open this screen from a shift on the roster.</Text>
        </View>
      ) : (
        <SendShiftOfferContent shiftId={id} />
      )}
    </View>
  );
}
