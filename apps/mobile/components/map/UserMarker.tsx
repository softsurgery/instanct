import { useIdentifiedUser } from "@softsurgery/um";
import { usePulseAnimation } from "@softsurgery/mobile-hooks";
import { identifyUserAvatar } from "@softsurgery/um";
import { cn } from "@softsurgery/lib";
import { useMapStore } from "api-client/hooks/stores/useMapStore";
import React from "react";
import { Platform, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import { Text } from "@softsurgery/mobile-ui";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";

const MARKER_AVATAR_SIZE = { width: 40, height: 40 };

interface UserMarkerProps {
  className?: string;
  userId: string;
  isOnline?: boolean;
  isCurrentUser?: boolean;
  animatePulse?: boolean;
  pulseStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
}

export const UserMarker = React.memo(function UserMarker({
  className,
  userId,
  isOnline,
  isCurrentUser = false,
  animatePulse = true,
  pulseStyle: sharedPulseStyle,
}: UserMarkerProps) {
  const { width, height } = MARKER_AVATAR_SIZE;
  const activeBackgroundColor = "rgba(34,197,94,0.8)";
  const isAndroid = Platform.OS === "android";

  const showUsernames = useMapStore((s) => s.settings.showUsernames);
  const storeUser = useMapStore(
    React.useCallback((s) => s.usersById[userId] ?? null, [userId]),
  );
  const { user: fetchedUser } = useIdentifiedUser({
    id: userId,
    enabled: !storeUser && Boolean(userId),
  });
  const user = storeUser ?? fetchedUser;

  const fallback = React.useMemo(() => identifyUserAvatar(user), [user]);
  const imageIds = React.useMemo(() => [user?.pictureId], [user?.pictureId]);
  const imageFallbacks = React.useMemo(() => [fallback], [fallback]);

  const { jsxArray: profilePictures } = useRNServerImages({
    ids: imageIds,
    fallbacks: imageFallbacks,
    className: "rounded-full",
    wrapperClassName: "bg-foreground/25",
    fallbackClassName: "text-xs",
    imageOptions: MARKER_AVATAR_SIZE,
  });

  // Pulse animation (iOS only — Android renders markers as static ViewShot bitmaps).
  // Prefer shared driver values from MapRenderer to avoid running N concurrent Reanimated loops.
  const hasSharedPulse = Boolean(sharedPulseStyle);
  const localPulse = usePulseAnimation({
    active: Boolean(isOnline) && !isAndroid && animatePulse && !hasSharedPulse,
  });
  const pulseStyle = sharedPulseStyle ?? localPulse.animatedStyle;

  const onlinePulseBlock = React.useMemo(() => {
    return (
      <Animated.View
        style={[
          {
            width,
            height,
            borderRadius: width / 2,
            position: "absolute",
            backgroundColor: activeBackgroundColor,
          },
          pulseStyle,
        ]}
      />
    );
  }, [width, height, pulseStyle]);

  return (
    <View
      className={cn("flex flex-col items-center justify-center", className)}
      pointerEvents="none"
    >
      <View>
        {/* Online pulsing highlight (iOS only; Android uses AnimatedMarker in MapRenderer) */}
        {isOnline && !isAndroid ? onlinePulseBlock : null}
        {/* Avatar */}
        <View
          style={{
            width,
            height,
            borderRadius: width / 2,
            overflow: "hidden",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {profilePictures[0]}
        </View>
      </View>

      {/* Username */}
      {showUsernames && (
        <Text className="mt-1 text-xs font-extrabold bg-background/50 p-1 rounded-lg text-center">
          {!isCurrentUser ? user?.username : "You"}
        </Text>
      )}
    </View>
  );
});
