import { cn } from "@softsurgery/lib";
import { useMapStore } from "api-client/hooks/stores/useMapStore";
import { View } from "react-native";
import { Text } from "@softsurgery/mobile-ui";

interface MapStatusProps {
  classNames?: {
    wrapper?: string;
    text?: string;
  };
}

export const MapStatus = ({ classNames }: MapStatusProps) => {
  const connected = useMapStore((s) => s.connected);
  const reconnectAttempt = useMapStore((s) => s.reconnection.reconnectAttempt);
  return (
    <View className={cn(classNames?.wrapper)}>
      <Text
        className={cn(
          "mx-4 bg-transparent text-sm font-bold",
          classNames?.text,
        )}
      >
        Status:
        <Text
          className={cn(
            "text-sm font-bold",
            connected ? "text-green-500" : "text-red-500",
          )}
        >
          {" "}
          {connected ? "Online" : "Offline"}
        </Text>{" "}
        {!connected && (
          <Text
            className={cn("text-xs font-bold text-gray-200 dark:text-gray-400")}
          >
            / Reconnecting ({reconnectAttempt})
          </Text>
        )}
      </Text>
      {/* <Text className="mx-4 bg-transparent text-xs font-bold">
        Coordinates:{" "}
        <Text className="text-xs">
          {mapStore.location?.coords.latitude.toFixed(3)},{" "}
          {mapStore.location?.coords.longitude.toFixed(3)}
        </Text>
      </Text>
      <Text className="mx-4 bg-transparent text-xs font-bold">
        Range: <Text className="text-xs">{mapStore.settings.radius} KM</Text>
      </Text> */}
    </View>
  );
};
