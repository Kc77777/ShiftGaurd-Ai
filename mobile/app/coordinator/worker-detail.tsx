import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { ScrollView, Text, View } from "react-native";

export default function CoordinatorWorkerDetailScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Worker Detail" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Taylor Morris</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Certifications: All valid</Text>
        </AppCard>
      </ScrollView>
    </View>
  );
}
