import React from "react";
import { AppState, type AppStateStatus } from "react-native";
import { disconnectSocket, type Socket } from "@softsurgery/lib";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { connectMobilePresence } from "@/lib/mobile-presence";

export interface UseMobilePresenceOptions {
  enabled?: boolean;
}

/**
 * App-level hook that maintains the mobile user's presence connection.
 * Leaves the socket connected across brief background transitions and
 * re-establishes it when returning to the foreground.
 */
export function useMobilePresence({
  enabled = true,
}: UseMobilePresenceOptions = {}) {
  const accessToken = useAuthPersistStore((s) => s.accessToken);
  const isAuthenticated = useAuthPersistStore((s) => s.isAuthenticated);
  const socketRef = React.useRef<Socket | null>(null);
  const connectingRef = React.useRef<Promise<void> | null>(null);

  React.useEffect(() => {
    if (!enabled || !isAuthenticated || !accessToken) {
      if (socketRef.current) {
        disconnectSocket("presence");
        socketRef.current = null;
      }
      return;
    }

    let isMounted = true;

    const establishPresence = () => {
      if (socketRef.current?.connected) return;
      if (connectingRef.current) return;

      const task = (async () => {
        try {
          const socket = await connectMobilePresence(accessToken);
          if (!isMounted) return;
          socketRef.current = socket;
        } catch (err) {
          console.warn("Failed to establish mobile presence:", err);
        } finally {
          connectingRef.current = null;
        }
      })();

      connectingRef.current = task;
    };

    establishPresence();

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === "active") {
        establishPresence();
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [enabled, isAuthenticated, accessToken]);
}
