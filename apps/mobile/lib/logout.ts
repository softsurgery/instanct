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
import { useAuthStore } from "api-client/hooks/auth";
import {
  setNotificationBadgeCount,
  unregisterCurrentPushToken,
} from "@softsurgery/notification-materials/mobile";

export const performLogout = () => {
  const { isAuthenticated, accessToken } = useAuthPersistStore.getState();
  // Best-effort token cleanup using the captured token before clearing auth state
  if (isAuthenticated && accessToken) {
    void unregisterCurrentPushToken(accessToken);
  }
  void setNotificationBadgeCount(0);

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

  // Disconnect sockets
  disconnectAllSockets();

  // Navigate to login/splash
  router.replace("/");
};
