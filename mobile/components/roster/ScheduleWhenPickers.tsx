import { theme } from "@/constants/theme";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useCallback, useEffect, useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** `YYYY-MM-DD` in local calendar. */
export function formatShiftDateLocal(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** `HH:mm` 24h local. */
export function formatShiftTimeLocal(d: Date) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

type PickerKind = "date" | "start" | "end" | null;

const row = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
  paddingVertical: 12,
  paddingHorizontal: 14,
  borderRadius: theme.radius.input,
  borderWidth: 1,
  borderColor: theme.colors.border,
  backgroundColor: "#fff",
};

type Props = {
  shiftDate: Date;
  onShiftDateChange: (d: Date) => void;
  startTime: Date;
  onStartTimeChange: (d: Date) => void;
  endTime: Date;
  onEndTimeChange: (d: Date) => void;
};

export function ScheduleWhenPickers({ shiftDate, onShiftDateChange, startTime, onStartTimeChange, endTime, onEndTimeChange }: Props) {
  const [active, setActive] = useState<PickerKind>(null);
  const [iosDraft, setIosDraft] = useState<Date>(new Date());

  useEffect(() => {
    if (active === "date") setIosDraft(new Date(shiftDate));
    else if (active === "start") setIosDraft(new Date(startTime));
    else if (active === "end") setIosDraft(new Date(endTime));
  }, [active, shiftDate, startTime, endTime]);

  const dateLabel = shiftDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const startLabel = startTime.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const endLabel = endTime.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  const applyIos = useCallback(() => {
    if (active === "date") onShiftDateChange(iosDraft);
    if (active === "start") onStartTimeChange(iosDraft);
    if (active === "end") onEndTimeChange(iosDraft);
    setActive(null);
  }, [active, iosDraft, onShiftDateChange, onStartTimeChange, onEndTimeChange]);

  const androidApply =
    (onApply: (d: Date) => void) =>
    (event: DateTimePickerEvent, selected?: Date) => {
      setActive(null);
      if (event.type === "set" && selected) onApply(selected);
    };

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", marginTop: 4 }}>When</Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: theme.type.caption, marginTop: -6 }}>
        Use your phone&apos;s calendar and clock — no typing needed.
      </Text>

      <Pressable onPress={() => setActive("date")} style={row}>
        <Text style={{ color: theme.colors.textSecondary, fontWeight: "600" }}>Date</Text>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{dateLabel}</Text>
      </Pressable>

      <View style={{ flexDirection: "row", gap: theme.spacing.xs }}>
        <Pressable onPress={() => setActive("start")} style={{ ...row, flex: 1, flexDirection: "column", alignItems: "stretch", gap: 4 }}>
          <Text style={{ color: theme.colors.textSecondary, fontWeight: "600", fontSize: 12 }}>Starts</Text>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{startLabel}</Text>
        </Pressable>
        <Pressable onPress={() => setActive("end")} style={{ ...row, flex: 1, flexDirection: "column", alignItems: "stretch", gap: 4 }}>
          <Text style={{ color: theme.colors.textSecondary, fontWeight: "600", fontSize: 12 }}>Ends</Text>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{endLabel}</Text>
        </Pressable>
      </View>

      {Platform.OS === "android" && active === "date" ? (
        <DateTimePicker value={shiftDate} mode="date" display="default" onChange={androidApply(onShiftDateChange)} />
      ) : null}
      {Platform.OS === "android" && active === "start" ? (
        <DateTimePicker value={startTime} mode="time" display="default" is24Hour={false} onChange={androidApply(onStartTimeChange)} />
      ) : null}
      {Platform.OS === "android" && active === "end" ? (
        <DateTimePicker value={endTime} mode="time" display="default" is24Hour={false} onChange={androidApply(onEndTimeChange)} />
      ) : null}

      {Platform.OS === "ios" && active !== null ? (
        <Modal transparent animationType="fade" visible={active !== null} onRequestClose={() => setActive(null)}>
          <View style={{ flex: 1, justifyContent: "flex-end" }}>
            <Pressable style={{ flex: 1, backgroundColor: "rgba(15,23,42,0.45)" }} onPress={() => setActive(null)} />
            <View style={{ backgroundColor: "#fff", borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 28 }}>
              <DateTimePicker
                value={iosDraft}
                mode={active === "date" ? "date" : "time"}
                display="spinner"
                onChange={(_, d) => {
                  if (d) setIosDraft(d);
                }}
              />
              <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 16, paddingHorizontal: 20, paddingTop: 8 }}>
                <Pressable onPress={() => setActive(null)} style={{ paddingVertical: 12 }}>
                  <Text style={{ color: theme.colors.textSecondary, fontWeight: "600", fontSize: 17 }}>Cancel</Text>
                </Pressable>
                <Pressable onPress={applyIos} style={{ paddingVertical: 12 }}>
                  <Text style={{ color: theme.colors.primary, fontWeight: "700", fontSize: 17 }}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
