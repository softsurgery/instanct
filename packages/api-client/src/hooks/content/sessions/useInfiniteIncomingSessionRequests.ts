import React from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";

interface useInfiniteIncomingSessionRequestsProps {
  limit?: number;
  join?: string[];
  sessionId?: number;
  enabled?: boolean;
}

export const useInfiniteIncomingSessionRequests = (
  {
    limit = 5,
    join = [],
    sessionId,
    enabled = true,
  }: useInfiniteIncomingSessionRequestsProps = {
    limit: 10,
    join: [],
    enabled: true,
  },
) => {
  const api = useApi();
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchIncomingRequests,
    isRefetching,
    isLoading: isIncomingRequestsPending,
  } = useInfiniteQuery({
    queryKey: ["incoming-requests", sessionId],
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      const queryParams: Record<string, string> = {
        page: String(pageParam),
        limit: String(limit),
        sort: "createdAt,desc",
        join: join.join(","),
      };
      if (sessionId !== undefined) {
        queryParams.filter = `sessionId||$eq||${sessionId}`;
      }
      return api.request.findAllIncomingPaginated(queryParams);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled,
  });

  const incomingRequests = React.useMemo(() => {
    return data?.pages.flatMap((page) => page.data || []) ?? [];
  }, [data]);

  return {
    incomingRequests,
    isIncomingRequestsPending,
    refetchIncomingRequests,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  };
};
