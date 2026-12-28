import { SessionType } from "api-client/types";
import { useInfiniteQuery } from "@tanstack/react-query";
import React from "react";
import { useApi } from "@softsurgery/contexts";
import { buildDateRangeFilter, type DateRange } from "@softsurgery/lib";

interface useInfiniteUserSessionsProps {
  search?: string;
  sessionType?: SessionType;
  dateRange?: DateRange;
  enabled?: boolean;
}

export const useInfiniteUserSessions = (
  {
    search = "",
    sessionType = SessionType.DEFAULT,
    dateRange,
    enabled = true,
  }: useInfiniteUserSessionsProps = {
    search: "",
    sessionType: SessionType.DEFAULT,
    enabled: true,
  },
) => {
  const api = useApi();
  const dateFilter = buildDateRangeFilter("createdAt", dateRange);
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchSessions,
    isRefetching,
    isPending: isSessionsPending,
  } = useInfiniteQuery({
    queryKey: ["sessions", search, sessionType, dateFilter ?? ""],
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      const filterConditions: string[] = [];
      if (sessionType) {
        filterConditions.push(`sessionType||$eq||${sessionType}`);
      }
      if (dateFilter) {
        filterConditions.push(dateFilter);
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
      if (filterConditions.length > 0) {
        queryParams.filter = filterConditions.join(";");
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
