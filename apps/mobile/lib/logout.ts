import { router } from "expo-router";

import { useMapStore } from "api-client/hooks/stores/useMapStore";
import { useUserStore } from "@/stores/useUserStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useRequestStore } from "@/stores/useRequestStore";
import { useExploreFilterStore } from "@/stores/userExploreFilterStore";
import { useReportBugStore } from "@/stores/useReportBugStore";
import { useSendFeedbackStore } from "@/stores/useFeedbackStore";
import { disconnectAllSockets } from "@softsurgery/lib";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { useAuthStore } from "@softsurgery/auth/mobile";
import { useChatPendingStore } from "@softsurgery/chat-materials/mobile";
import { queryClient } from "@/lib/query-client";
import {
  setNotificationBadgeCount,
  unregisterCurrentPushToken,
} from "@softsurgery/notification-materials/mobile";

let isLoggingOut = false;

export const performLogout = () => {
  if (isLoggingOut) return;
  isLoggingOut = true;

  try {
    const { isAuthenticated, accessToken } = useAuthPersistStore.getState();
    // Best-effort token cleanup using the captured token before clearing auth state
    if (isAuthenticated && accessToken) {
      void unregisterCurrentPushToken(accessToken);
    }
    void setNotificationBadgeCount(0);

    // Clear query cache
    queryClient.clear();

    // Clear persisted auth
    useAuthPersistStore.getState().logout?.();

    // Reset all stores
    useMapStore.getState().reset();
    useUserStore.getState().reset();
    useAuthStore.getState().reset();
    useSessionStore.getState().reset();
    useRequestStore.getState().reset();
    useExploreFilterStore.getState().reset();
    useReportBugStore.getState().reset();
    useSendFeedbackStore.getState().reset();
    useChatPendingStore.getState().reset();

    // Disconnect sockets
    disconnectAllSockets();

    // Navigate to login/splash
    router.replace("/");
  } finally {
    setTimeout(() => {
      isLoggingOut = false;
    }, 0);
  }
};
