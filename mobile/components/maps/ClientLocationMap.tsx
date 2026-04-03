import { theme } from "@/constants/theme";
import { Text, View } from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";

type Props = {
  latitude: number;
  longitude: number;
  radiusMetres?: number;
  title?: string;
};

export function ClientLocationMap({ latitude, longitude, radiusMetres = 200, title }: Props) {
  const region = {
    latitude,
    longitude,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  };

  return (
    <View style={{ height: 200, borderRadius: theme.radius.card, overflow: "hidden", borderWidth: 1, borderColor: theme.colors.border }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={region}
        scrollEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      >
        <Marker coordinate={{ latitude, longitude }} title={title ?? "Shift location"} />
        <Circle center={{ latitude, longitude }} radius={radiusMetres} strokeColor="#0E7490" fillColor="rgba(14, 116, 144, 0.12)" />
      </MapView>
    </View>
  );
}

export function MapUnavailable({ message }: { message: string }) {
  return (
    <View
      style={{
        height: 160,
        borderRadius: theme.radius.card,
        borderWidth: 1,
        borderColor: theme.colors.border,
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        backgroundColor: "#F8FAFC",
      }}
    >
      <Text style={{ color: theme.colors.textSecondary, textAlign: "center" }}>{message}</Text>
    </View>
  );
}
