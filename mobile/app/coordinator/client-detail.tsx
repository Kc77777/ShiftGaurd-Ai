import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { ScrollView, Text, View } from "react-native";

export default function CoordinatorClientDetailScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Client Detail" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>John Smith</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Support plan active · Radius: 200m</Text>
        </AppCard>
      </ScrollView>
    </View>
  );
}
