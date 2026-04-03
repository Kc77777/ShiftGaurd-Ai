import { FormField } from "@/components/forms/FormField";
import { AppButton } from "@/components/ui/AppButton";
import { theme } from "@/constants/theme";
import {
  completeStaffSignIn,
  requestPasswordReset,
  signInWithEmailPassword,
} from "@/lib/session";
import { router } from "expo-router";
import * as Linking from "expo-linking";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WEB_PORTAL = process.env.EXPO_PUBLIC_WEB_PORTAL_URL?.trim() ?? "";

type Mode = "login" | "reset";

export function StaffLoginScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submitLogin() {
    if (!email.includes("@")) return setError("Enter a valid email.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setSubmitting(true);
    setError("");
    const result = await signInWithEmailPassword(email, password);
    if (!result.ok) {
      setSubmitting(false);
      return setError(result.error);
    }
    const gate = await completeStaffSignIn();
    setSubmitting(false);
    if (!gate.ok) return setError(gate.error);
    router.replace("/");
  }

  async function submitReset() {
    if (!email.includes("@")) return setError("Enter the email for your account.");
    setSubmitting(true);
    setError("");
    const result = await requestPasswordReset(email.trim());
    setSubmitting(false);
    if (!result.ok) return setError(result.error);
    setMode("login");
    setError("");
    setPassword("");
    Alert.alert(
      "Check your email",
      "If an account exists for that address, you will receive a link to reset your password."
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View
        style={{
          backgroundColor: theme.colors.headerNavy,
          paddingTop: insets.top + 12,
          paddingHorizontal: 24,
          paddingBottom: 36,
        }}
      >
        <Text style={{ color: "#fff", fontSize: 30, fontWeight: "800", letterSpacing: -0.5 }}>ShiftGuard Care</Text>
        <Text style={{ color: "rgba(255,255,255,0.88)", fontSize: 15, marginTop: 8, lineHeight: 22 }}>
          Sign in for support workers and organisation admins. Coordinators and roster managers use the web portal.
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1, marginTop: -22 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 28,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: theme.radius.card,
              padding: 22,
              borderWidth: 1,
              borderColor: theme.colors.border,
              ...theme.shadow,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "700", color: theme.colors.textPrimary }}>
              {mode === "login" ? "Sign in" : "Reset password"}
            </Text>
            <Text style={{ color: theme.colors.textSecondary, marginTop: 6, fontSize: 14, lineHeight: 20 }}>
              {mode === "login"
                ? "Use the email and password issued by your organisation."
                : "We will email you a link to choose a new password."}
            </Text>

            <View style={{ gap: 4, marginTop: 20 }}>
              <FormField
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="name@yourorganisation.com"
                keyboardType="email-address"
              />
              {mode === "login" ? (
                <FormField
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Your password"
                  secureTextEntry
                />
              ) : null}
              {error ? (
                <Text style={{ color: theme.colors.danger, fontSize: 14, marginTop: 4 }}>{error}</Text>
              ) : null}
            </View>

            {mode === "login" ? (
              <>
                <View style={{ marginTop: 22 }}>
                  <AppButton
                    label={submitting ? "Signing in…" : "Sign in"}
                    onPress={() => void submitLogin()}
                    disabled={submitting}
                  />
                </View>
                <Pressable onPress={() => { setMode("reset"); setError(""); }} style={{ marginTop: 16, alignSelf: "center" }} hitSlop={12}>
                  <Text style={{ color: theme.colors.primary, fontWeight: "600", fontSize: 15 }}>Forgot password?</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={{ marginTop: 22 }}>
                  <AppButton
                    label={submitting ? "Sending…" : "Send reset link"}
                    onPress={() => void submitReset()}
                    disabled={submitting}
                  />
                </View>
                <Pressable onPress={() => { setMode("login"); setError(""); }} style={{ marginTop: 16, alignSelf: "center" }} hitSlop={12}>
                  <Text style={{ color: theme.colors.textSecondary, fontWeight: "600", fontSize: 15 }}>Back to sign in</Text>
                </Pressable>
              </>
            )}
          </View>

          {WEB_PORTAL ? (
            <View style={{ marginTop: 28, alignItems: "center", paddingHorizontal: 8 }}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 14, textAlign: "center", lineHeight: 20 }}>
                Need an account or manager access? Your organisation sets those up in the web portal.
              </Text>
              <Pressable
                onPress={() => void Linking.openURL(WEB_PORTAL)}
                style={{ marginTop: 12, paddingVertical: 8, paddingHorizontal: 12 }}
              >
                <Text style={{ color: theme.colors.link, fontWeight: "700", fontSize: 15 }}>Open web portal</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={{ marginTop: 24, color: theme.colors.muted, fontSize: 13, textAlign: "center", paddingHorizontal: 12 }}>
              New accounts and roster access are managed by your organisation — not in this app.
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
