import { CreateShiftForm } from "@/components/roster/CreateShiftForm";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { View } from "react-native";

export default function CoordinatorCreateShiftScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Create shift" />
      <CreateShiftForm />
    </View>
  );
}
