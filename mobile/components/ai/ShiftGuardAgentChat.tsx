import { theme } from "@/constants/theme";
import { getOpenAIConfig, type ChatTurn, type UserImagePayload } from "@/lib/services/openai-shift-chat";
import { transcribeAudioFile } from "@/lib/services/openai-whisper";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { ImagePlus, Mic, Paperclip, Search, X } from "lucide-react-native";
import { useCallback, useMemo, useRef, useState, type ComponentType } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Msg = { id: string; role: "user" | "assistant"; text: string; imageUri?: string };

type PendingImage = { base64: string; mimeType: string; uri: string };

const ICON_STROKE = theme.colors.muted;
const COMPOSER_PAD_BOTTOM = 8;
const COMPOSER_BLOCK_MIN = 168;

type StrokeIcon = ComponentType<{ size?: number; stroke?: string; strokeWidth?: number }>;
const IconX = X as StrokeIcon;
const IconImagePlus = ImagePlus as StrokeIcon;
const IconPaperclip = Paperclip as StrokeIcon;
const IconMic = Mic as StrokeIcon;
const IconSearch = Search as StrokeIcon;

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
}

/** Read a picked document URI without `expo-file-system` (avoids Metro / SDK 54 legacy API issues). */
async function readUriAsUtf8(uri: string): Promise<string> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`read failed (${res.status})`);
  return res.text();
}

async function readUriAsBase64(uri: string): Promise<string> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`read failed (${res.status})`);
  const buf = new Uint8Array(await res.arrayBuffer());
  return uint8ToBase64(buf);
}

export type ShiftGuardAgentChatProps = {
  headerTitle?: string;
  headerSubtitle: string;
  welcomeConfigured: string;
  welcomeUnconfigured: string;
  onSend: (args: {
    text: string;
    image: UserImagePayload | null;
    priorTurns: ChatTurn[];
  }) => Promise<{ ok: true; text: string } | { ok: false; error: string }>;
};

export function ShiftGuardAgentChat({
  headerTitle = "Assistant",
  headerSubtitle,
  welcomeConfigured,
  welcomeUnconfigured,
  onSend,
}: ShiftGuardAgentChatProps) {
  const insets = useSafeAreaInsets();
  const tabBarH = useBottomTabBarHeight();

  const openaiReady = useMemo(() => !!getOpenAIConfig(), []);

  const scrollRef = useRef<ScrollView>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [messages, setMessages] = useState<Msg[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      text: openaiReady ? welcomeConfigured : welcomeUnconfigured,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const priorTurnsFrom = useCallback((list: Msg[]): ChatTurn[] => {
    return list
      .filter((m) => (m.role === "user" || m.role === "assistant") && m.id !== "welcome")
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.text }));
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Photos", "Allow photo library access to attach images.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.55,
      base64: true,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (!a.base64) {
      Alert.alert("Photo", "Could not read this image. Try another file.");
      return;
    }
    setPendingImage({
      base64: a.base64,
      mimeType: a.mimeType ?? "image/jpeg",
      uri: a.uri,
    });
  };

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets[0]) return;
      const f = res.assets[0];
      const mime = f.mimeType ?? "";
      const name = f.name ?? "file";

      if (mime.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp)$/i.test(name)) {
        const b64 =
          f.base64 ??
          (f.file
            ? uint8ToBase64(new Uint8Array(await f.file.arrayBuffer()))
            : await readUriAsBase64(f.uri));
        setPendingImage({
          base64: b64,
          mimeType: mime || "image/jpeg",
          uri: f.uri,
        });
        return;
      }

      if (mime === "text/plain" || /\.txt$/i.test(name)) {
        const txt = f.file ? await f.file.text() : await readUriAsUtf8(f.uri);
        setInput((p) => {
          const block = `[File: ${name}]\n${txt.slice(0, 8000)}`;
          return p.trim() ? `${p.trim()}\n\n${block}` : block;
        });
        return;
      }

      setInput((p) => {
        const line = `[Attached: ${name} — type: ${mime || "unknown"}. What should I ask the assistant about this file?]`;
        return p.trim() ? `${p.trim()}\n\n${line}` : line;
      });
    } catch {
      Alert.alert("File", "Could not open this file.");
    }
  };

  const toggleRecording = async () => {
    if (transcribing) return;
    if (isRecording) {
      setIsRecording(false);
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        /* noop */
      }
      try {
        await recorder.stop();
        const uri = recorder.uri;
        if (!uri) return;
        if (!getOpenAIConfig()) {
          Alert.alert("Voice", "Configure OpenAI for transcription.");
          return;
        }
        setTranscribing(true);
        const tr = await transcribeAudioFile(uri);
        setTranscribing(false);
        if (tr.ok) {
          setInput((prev) => (prev.trim() ? `${prev.trim()} ${tr.text}` : tr.text));
        } else {
          Alert.alert("Voice", tr.error);
        }
      } catch (e) {
        setTranscribing(false);
        Alert.alert("Voice", e instanceof Error ? e.message : "Recording failed.");
      }
      return;
    }

    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Microphone", "Allow microphone access to use voice.");
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    } catch (e) {
      Alert.alert("Voice", e instanceof Error ? e.message : "Could not start recording.");
    }
  };

  const canSend = (input.trim().length > 0 || pendingImage != null) && !sending && !transcribing && !isRecording;

  const send = async () => {
    if (!canSend) return;
    if (!getOpenAIConfig()) {
      setMessages((m) => [
        ...m,
        { id: `e-${Date.now()}`, role: "assistant", text: "Add EXPO_PUBLIC_OPENAI_API_KEY to .env and restart." },
      ]);
      return;
    }

    const trimmed = input.trim();
    const pic = pendingImage;
    setPendingImage(null);
    setInput("");

    const userLine = pic ? `[Photo]${trimmed ? ` ${trimmed}` : ""}`.trim() : trimmed;
    const userMsg: Msg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: userLine || "(Photo)",
      imageUri: pic?.uri,
    };

    const priorFixed = priorTurnsFrom(messages);
    setMessages((m) => [...m, userMsg]);
    setSending(true);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

    const result = await onSend({
      text: trimmed,
      image: pic ? { base64: pic.base64, mimeType: pic.mimeType } : null,
      priorTurns: priorFixed,
    });

    setSending(false);
    if (result.ok) {
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", text: result.text }]);
    } else {
      setMessages((m) => [
        ...m,
        { id: `a-${Date.now()}`, role: "assistant", text: `Couldn’t get a reply: ${result.error}` },
      ]);
    }
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const composerBottom = tabBarH;
  const scrollBottomPad = COMPOSER_BLOCK_MIN + composerBottom + Math.max(insets.bottom, COMPOSER_PAD_BOTTOM);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ backgroundColor: theme.colors.headerNavy, paddingTop: insets.top }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 12, gap: 8 }}>
          <Pressable onPress={() => router.back()} hitSlop={14} style={{ width: 40, height: 40, justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontSize: 28, lineHeight: 32 }}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>{headerTitle}</Text>
            <Text style={{ color: "rgba(255,255,255,0.82)", fontSize: 12, marginTop: 2 }}>{headerSubtitle}</Text>
          </View>
          {openaiReady ? (
            <View style={{ backgroundColor: "rgba(16,185,129,0.25)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: "#A7F3D0", fontSize: 11, fontWeight: "700" }}>LIVE</Text>
            </View>
          ) : (
            <View style={{ backgroundColor: "rgba(248,113,113,0.2)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: "#FECACA", fontSize: 11, fontWeight: "700" }}>SETUP</Text>
            </View>
          )}
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            padding: 16,
            gap: 12,
            paddingBottom: scrollBottomPad,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((m) => (
            <View
              key={m.id}
              style={{
                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "92%",
                backgroundColor: m.role === "user" ? theme.colors.primary : "#FFFFFF",
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 18,
                borderBottomRightRadius: m.role === "user" ? 4 : 18,
                borderBottomLeftRadius: m.role === "assistant" ? 4 : 18,
                borderWidth: m.role === "assistant" ? 1 : 0,
                borderColor: theme.colors.border,
                gap: 8,
              }}
            >
              {m.imageUri ? (
                <Image source={{ uri: m.imageUri }} style={{ width: 200, height: 160, borderRadius: 12 }} resizeMode="cover" />
              ) : null}
              <Text
                style={{
                  color: m.role === "user" ? "#fff" : theme.colors.textPrimary,
                  fontSize: 15,
                  lineHeight: 22,
                }}
              >
                {m.text}
              </Text>
            </View>
          ))}
          {sending ? (
            <View
              style={{
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: "#F1F5F9",
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 18,
                borderBottomLeftRadius: 4,
              }}
            >
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>Thinking…</Text>
            </View>
          ) : null}
        </ScrollView>

        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: composerBottom,
            paddingBottom: Math.max(insets.bottom, COMPOSER_PAD_BOTTOM),
            backgroundColor: "#FFFFFF",
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
            paddingHorizontal: 12,
            paddingTop: 10,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -3 },
            shadowOpacity: 0.08,
            shadowRadius: 6,
            elevation: 12,
          }}
        >
          {pendingImage ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <Image source={{ uri: pendingImage.uri }} style={{ width: 52, height: 52, borderRadius: 10 }} resizeMode="cover" />
              <Text style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 13 }}>Ready to send with your message</Text>
              <Pressable onPress={() => setPendingImage(null)} hitSlop={10} style={{ padding: 6 }}>
                <IconX size={22} stroke={theme.colors.danger} strokeWidth={2.2} />
              </Pressable>
            </View>
          ) : null}

          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: isRecording ? 6 : 10 }}>
            <Pressable
              onPress={() => void pickImage()}
              disabled={sending || transcribing}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: pressed ? "#E0F2FE" : "#F1F5F9",
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              <IconImagePlus size={22} stroke={ICON_STROKE} strokeWidth={2} />
            </Pressable>
            <Pressable
              onPress={() => void pickFile()}
              disabled={sending || transcribing}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: pressed ? "#E0F2FE" : "#F1F5F9",
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              <IconPaperclip size={22} stroke={ICON_STROKE} strokeWidth={2} />
            </Pressable>
            <Pressable
              onPress={() => void toggleRecording()}
              disabled={sending || transcribing}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: isRecording ? "#FEE2E2" : pressed ? "#E0F2FE" : "#F1F5F9",
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              {transcribing ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <IconMic size={22} stroke={isRecording ? theme.colors.danger : ICON_STROKE} strokeWidth={2} />
              )}
            </Pressable>
          </View>
          {isRecording ? (
            <Text style={{ color: theme.colors.danger, fontWeight: "700", fontSize: 12, marginBottom: 10 }}>
              Recording — tap mic again to stop and transcribe
            </Text>
          ) : null}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#F1F5F9",
              borderRadius: 26,
              paddingLeft: 14,
              paddingRight: 6,
              paddingVertical: Platform.OS === "ios" ? 6 : 4,
              minHeight: 48,
              borderWidth: 1,
              borderColor: "#E2E8F0",
            }}
          >
            <IconSearch size={20} stroke={theme.colors.muted} strokeWidth={2} />
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Search or ask anything…"
              placeholderTextColor={theme.colors.muted}
              multiline
              maxLength={2000}
              editable={!sending && !transcribing && !isRecording}
              style={{
                flex: 1,
                marginLeft: 8,
                marginRight: 6,
                maxHeight: 88,
                paddingVertical: Platform.OS === "ios" ? 8 : 6,
                fontSize: 16,
                color: theme.colors.textPrimary,
              }}
              onSubmitEditing={() => void send()}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={() => void send()}
              disabled={!canSend}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: !canSend ? theme.colors.border : theme.colors.primary,
                opacity: pressed && canSend ? 0.92 : 1,
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>↑</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
