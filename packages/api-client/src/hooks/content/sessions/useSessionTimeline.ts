import { useQuery } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";

export const useSessionTimeline = (sessionId?: number, enabled = true) => {
  const api = useApi();

  const {
    data: timeline = [],
    isPending: isTimelinePending,
    refetch: refetchTimeline,
    isRefetching,
  } = useQuery({
    queryKey: ["session-timeline", sessionId],
    queryFn: () => api.session.timeline(sessionId as number),
    enabled: Boolean(enabled && sessionId && sessionId > 0),
  });

  return {
    timeline,
    isTimelinePending,
    refetchTimeline,
    isRefetching,
  };
};
