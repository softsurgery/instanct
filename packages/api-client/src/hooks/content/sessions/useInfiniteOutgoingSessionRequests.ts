import React from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";

interface useInfiniteOutgoingSessionRequestsProps {
  limit?: number;
  join?: string[];
  sessionId?: number;
  enabled?: boolean;
}

export const useInfiniteOutgoingSessionRequests = (
  {
    limit = 5,
    join = [],
    sessionId,
    enabled = true,
  }: useInfiniteOutgoingSessionRequestsProps = {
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
    refetch: refetchOutgoingRequests,
    isRefetching,
    isLoading: isOutgoingRequestsPending,
  } = useInfiniteQuery({
    queryKey: ["outgoing-requests", sessionId],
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
      return api.request.findAllOutgoingPaginated(queryParams);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled,
  });

  const outgoingRequests = React.useMemo(() => {
    return data?.pages.flatMap((page) => page.data || []) ?? [];
  }, [data]);

  return {
    outgoingRequests,
    isOutgoingRequestsPending,
    refetchOutgoingRequests,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  };
};
