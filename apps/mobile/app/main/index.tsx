import OnBoarding from "@/components/auth/OnBoarding";
import { performLogout } from "@/lib/logout";
import { hasUsableSession } from "@softsurgery/auth/mobile";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, View } from "react-native";

export default function Screen() {
  const {
    isAuthenticated,
    accessToken,
    refreshToken,
    isReady: isAuthPersistStoreReady,
  } = useAuthPersistStore();
  const hasRedirected = React.useRef(false);
  const hasLoggedOutExpired = React.useRef(false);

  const hasValidSession = hasUsableSession({
    isAuthenticated,
    accessToken,
    refreshToken,
  });

  React.useEffect(() => {
    if (!isAuthPersistStoreReady) return;

    if (isAuthenticated && !hasValidSession) {
      if (!hasLoggedOutExpired.current) {
        hasLoggedOutExpired.current = true;
        performLogout();
      }
      return;
    }

    if (hasValidSession && !hasRedirected.current) {
      hasRedirected.current = true;
      if (router.canDismiss()) {
        router.dismissAll?.();
      }
      router.replace("/main/(tabs)");
    }
  }, [isAuthenticated, hasValidSession, isAuthPersistStoreReady]);

  return (
    <View className="flex-1 flex items-center justify-center w-full">
      {!hasValidSession && isAuthPersistStoreReady ? (
        <OnBoarding className="w-full" />
      ) : (
        <ActivityIndicator size="large" />
      )}
    </View>
  );
}
