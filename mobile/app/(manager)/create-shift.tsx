import { CreateShiftForm } from "@/components/roster/CreateShiftForm";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { View } from "react-native";

export default function ManagerCreateShiftScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Add to roster" />
      <CreateShiftForm intro="Create a roster slot for your organisation. Assign someone now, or leave it open and send friendly shift offers from the roster or coverage board." />
    </View>
  );
}
