import { Bell, CalendarDays, Clock3, Home, MoreHorizontal } from "lucide-react-native";

export function TabIcon({ name }: { name: "home" | "shifts" | "clock" | "alerts" | "more" }) {
  if (name === "home") return <Home size={20} />;
  if (name === "shifts") return <CalendarDays size={20} />;
  if (name === "clock") return <Clock3 size={20} />;
  if (name === "alerts") return <Bell size={20} />;
  return <MoreHorizontal size={20} />;
}
