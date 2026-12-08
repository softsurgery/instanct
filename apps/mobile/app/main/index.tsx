import OnBoarding from "@/components/auth/OnBoarding";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, View } from "react-native";

export default function Screen() {
  const { isAuthenticated, isReady: isAuthPersistStoreReady } =
    useAuthPersistStore();
  const hasRedirected = React.useRef(false);

  React.useEffect(() => {
    if (
      isAuthenticated &&
      isAuthPersistStoreReady &&
      !hasRedirected.current
    ) {
      hasRedirected.current = true;
      if (router.canDismiss()) {
        router.dismissAll?.();
      }
      router.replace("/main/(tabs)");
    }
  }, [isAuthenticated, isAuthPersistStoreReady]);

  return (
    <View className="flex-1 flex items-center justify-center w-full">
      {!isAuthenticated && isAuthPersistStoreReady ? (
        <OnBoarding className="w-full" />
      ) : (
        <ActivityIndicator size="large" />
      )}
    </View>
  );
}
