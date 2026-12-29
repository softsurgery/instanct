import { SessionType } from "api-client/types";
import { useInfiniteQuery } from "@tanstack/react-query";
import React from "react";
import { useApi } from "@softsurgery/contexts";
import {
  buildDateRangeFilter,
  dateUtils,
  type DateRange,
} from "@softsurgery/lib";

export type SessionStatusFilter = "completed" | "terminated";

interface useInfiniteUserSessionsProps {
  search?: string;
  sessionType?: SessionType;
  dateRange?: DateRange;
  statuses?: SessionStatusFilter[];
  enabled?: boolean;
}

export const useInfiniteUserSessions = (
  {
    search = "",
    sessionType = SessionType.DEFAULT,
    dateRange,
    statuses = [],
    enabled = true,
  }: useInfiniteUserSessionsProps = {
    search: "",
    sessionType: SessionType.DEFAULT,
    enabled: true,
  },
) => {
  const api = useApi();
  const dateFilter = buildDateRangeFilter("createdAt", dateRange);
  const statusesKey = [...statuses].sort().join(",");
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchSessions,
    isRefetching,
    isPending: isSessionsPending,
  } = useInfiniteQuery({
    queryKey: ["sessions", search, sessionType, dateFilter ?? "", statusesKey],
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      const baseConditions: string[] = [];
      if (sessionType) {
        baseConditions.push(`sessionType||$eq||${sessionType}`);
      }
      if (dateFilter) {
        baseConditions.push(dateFilter);
      }

      const branches: string[] = [];
      const hasCompleted = statuses.includes("completed");
      const hasTerminated = statuses.includes("terminated");

      if (hasCompleted) {
        const now = dateUtils.formatSqlDateTime(new Date());
        branches.push(
          [...baseConditions, "ended||$isnull||", `plannedEnd||$lt||${now}`].join(
            ";",
          ),
        );
      }
      if (hasTerminated) {
        branches.push([...baseConditions, "ended||!$isnull||"].join(";"));
      }

      const queryParams: {
        page: string;
        limit: string;
        sort: string;
        search: string;
        filter?: string;
      } = {
        page: String(pageParam),
        limit: "20",
        sort: "createdAt,desc",
        search,
      };
      if (branches.length > 0) {
        queryParams.filter = branches.join("||$or||");
      } else if (baseConditions.length > 0) {
        queryParams.filter = baseConditions.join(";");
      }
      return api.session.findAllPaginated(queryParams);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled,
  });

  const sessions = React.useMemo(() => {
    return data?.pages.flatMap((page) => page.data) ?? [];
  }, [data]);

  return {
    sessions,
    isSessionsPending,
    refetchSessions,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  };
};
