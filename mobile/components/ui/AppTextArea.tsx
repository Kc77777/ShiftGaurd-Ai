import { theme } from "@/constants/theme";
import { TextInput, type TextInputProps } from "react-native";

export function AppTextArea(props: TextInputProps) {
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholderTextColor={theme.colors.muted}
      {...props}
      style={[
        {
          minHeight: 120,
          borderRadius: theme.radius.input,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: "#fff",
          paddingHorizontal: 14,
          paddingVertical: 12,
          color: theme.colors.textPrimary,
        },
        props.style,
      ]}
    />
  );
}
