import { useQueryClient } from "@tanstack/react-query";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { useMapStore } from "api-client/hooks/stores/useMapStore";
import { useUserStore } from "@/stores/useUserStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useRequestStore } from "@/stores/useRequestStore";
import { useExploreFilterStore } from "@/stores/userExploreFilterStore";
import { useReportBugStore } from "@/stores/useReportBugStore";
import { useSendFeedbackStore } from "@/stores/useFeedbackStore";
import { useChatPendingStore } from "api-client/hooks/stores/useChatPendingStore";
import { disconnectAllSockets } from "@softsurgery/lib";
import { router } from "expo-router";
import { useAuthStore } from "api-client/hooks/auth";

export const useLogout = () => {
  const queryClient = useQueryClient();

  const logout = () => {
    // 1. Clear query cache
    queryClient.clear();

    // 2. Clear persist auth token
    useAuthPersistStore.getState().logout?.();

    // 3. Reset all zustand stores without subscribing components to every store
    useMapStore.getState().reset();
    useUserStore.getState().reset();
    useAuthStore.getState().reset();
    useSessionStore.getState().reset();
    useRequestStore.getState().reset();
    useExploreFilterStore.getState().reset();
    useReportBugStore.getState().reset();
    useSendFeedbackStore.getState().reset();
    useChatPendingStore.getState().reset();

    // 4. Disconnect all sockets
    disconnectAllSockets();

    // 5. Navigate to splash / login
    router.replace("/");
  };

  return logout;
};
