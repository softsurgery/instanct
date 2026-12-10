import { useApi } from "@softsurgery/contexts";
import { ResponseSessionDto, SessionType } from "../../../types";
import type { Paginated } from "@softsurgery/x-materials";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@softsurgery/lib";
import React from "react";
import {
  PendingSessionStartSync,
  SESSION_START_SYNC_QUERY_KEY,
} from "./useStartSession";

interface useActiveSessionsProps {
  refetchInterval?: number;
  enabled?: boolean;
}

export const useActiveSessions = ({
  enabled = true,
  refetchInterval = 15_000,
}: useActiveSessionsProps = {}) => {
  const api = useApi();
  const queryClient = useQueryClient();

  const { data: pendingSessionSync } =
    useQuery<PendingSessionStartSync | null>({
      queryKey: SESSION_START_SYNC_QUERY_KEY,
      queryFn: () =>
        queryClient.getQueryData<PendingSessionStartSync>(
          SESSION_START_SYNC_QUERY_KEY,
        ) ?? null,
      enabled: false,
      initialData: null,
    });

  const { value: debouncedSessionSync } = useDebounce(
    pendingSessionSync,
    2000,
  );

  React.useEffect(() => {
    if (!debouncedSessionSync) return;

    const { createdSession, optimisticId, isImmediatelyActive } =
      debouncedSessionSync;

    if (isImmediatelyActive) {
      queryClient.setQueryData<Paginated<ResponseSessionDto>>(
        ["active-sessions"],
        (old) => {
          const existing = old?.data ?? [];
          const hasOptimistic =
            optimisticId !== undefined &&
            existing.some((s) => s.id === optimisticId);
          const nextData = hasOptimistic
            ? existing.map((s) => (s.id === optimisticId ? createdSession : s))
            : [
                createdSession,
                ...existing.filter(
                  (s) => s.sessionType !== createdSession.sessionType,
                ),
              ];

          return {
            data: nextData,
            meta: old?.meta ?? {
              page: 1,
              take: 10,
              itemCount: nextData.length,
              pageCount: 1,
              hasPreviousPage: false,
              hasNextPage: false,
            },
          };
        },
      );
    }

    queryClient.setQueryData(SESSION_START_SYNC_QUERY_KEY, null);
    queryClient.invalidateQueries({ queryKey: ["active-sessions"] });
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
  }, [debouncedSessionSync, queryClient]);

  const {
    data: sessionsResp,
    isPending: isSessionsPending,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["active-sessions"],
    queryFn: () => api.session.findAllActivePaginated({}),
    refetchInterval,
    enabled,
  });

  const activeSessions = React.useMemo(
    () => sessionsResp?.data || [],
    [sessionsResp],
  );

  const mapSession = React.useMemo(
    () =>
      activeSessions.find(
        (session) => session.sessionType === SessionType.MAP_SESSION,
      ),
    [activeSessions],
  );

  return {
    activeSessions,
    mapSession,
    isSessionsPending,
    refetchSessions,
  };
};
