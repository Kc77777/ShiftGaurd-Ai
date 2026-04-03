import { AppInput } from "@/components/ui/AppInput";

export function SearchBar({ value, onChangeText, placeholder = "Search" }: { value: string; onChangeText: (v: string) => void; placeholder?: string }) {
  return <AppInput value={value} onChangeText={onChangeText} placeholder={placeholder} />;
}
