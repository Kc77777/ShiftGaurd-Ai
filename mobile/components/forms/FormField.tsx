import { AppInput } from "@/components/ui/AppInput";
import { FieldErrorText } from "@/components/ui/FieldErrorText";
import { theme } from "@/constants/theme";
import { Text, View, type TextInputProps } from "react-native";

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
}) {
  return (
    <View>
      <Text style={{ color: theme.colors.textPrimary, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <AppInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
        keyboardType={keyboardType}
      />
      <FieldErrorText message={error} />
    </View>
  );
}
