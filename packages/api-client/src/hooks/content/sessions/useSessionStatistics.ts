import { useQuery } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";
import { SessionType } from "api-client/types";

interface UseSessionStatisticsOptions {
  sessionType?: SessionType;
  enabled?: boolean;
}

export const useSessionStatistics = ({
  sessionType,
  enabled = true,
}: UseSessionStatisticsOptions = {}) => {
  const api = useApi();

  const {
    data: statistics = { total: 0, completed: 0, totalDurationMs: 0 },
    isPending: isStatisticsPending,
    refetch: refetchStatistics,
    isRefetching,
  } = useQuery({
    queryKey: ["session-statistics", sessionType ?? ""],
    queryFn: () => api.statistics.sessions(sessionType),
    enabled,
  });

  return {
    statistics,
    isStatisticsPending,
    refetchStatistics,
    isRefetching,
  };
};
