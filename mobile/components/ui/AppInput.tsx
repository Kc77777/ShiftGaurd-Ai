import { theme } from "@/constants/theme";
import { TextInput, type TextInputProps } from "react-native";

export function AppInput(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={theme.colors.muted}
      {...props}
      style={[
        {
          height: 52,
          borderRadius: theme.radius.input,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: "#fff",
          paddingHorizontal: 14,
          color: theme.colors.textPrimary,
        },
        props.style,
      ]}
    />
  );
}
