import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";
import { CreateSessionDto, ResponseSessionDto, ResponseUserDto, SessionType } from "../../../types";
import { type Paginated, type ServerErrorResponse, SessionStatus } from "@softsurgery/x-materials";

export const SESSION_START_SYNC_QUERY_KEY = ["session-start-sync"] as const;

export interface PendingSessionStartSync<T = any> {
  createdSession: ResponseSessionDto<T>;
  optimisticId?: number;
  isImmediatelyActive?: boolean;
  at: number;
}

export interface StartSessionVariables<T = any> {
  dto: CreateSessionDto<T>;
  startNow?: boolean;
}

export interface UseStartSessionOptions<T = any> {
  onOptimisticStart?: (variables: StartSessionVariables<T>) => void;
  onSuccess?: (
    createdSession: ResponseSessionDto<T>,
    variables: StartSessionVariables<T>,
  ) => void;
  onError?: (
    error: ServerErrorResponse,
    variables: StartSessionVariables<T>,
  ) => void;
}

export const useStartSession = <T = any>({
  onOptimisticStart,
  onSuccess,
  onError,
}: UseStartSessionOptions<T> = {}) => {
  const api = useApi();
  const queryClient = useQueryClient();

  const {
    mutate: startSession,
    mutateAsync: startSessionAsync,
    isPending: isStartingSessionPending,
  } = useMutation({
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
    mutationFn: async ({ dto }: StartSessionVariables<T>) =>
      api.session.start(dto),
    onMutate: async (variables) => {
      const { dto, startNow } = variables;
      await queryClient.cancelQueries({ queryKey: ["active-sessions"] });
      await queryClient.cancelQueries({ queryKey: ["sessions"] });

      const previousActiveSessions = queryClient.getQueryData<
        Paginated<ResponseSessionDto>
      >(["active-sessions"]);

      const optimisticId = -Date.now();
      const now = new Date();
      const isImmediatelyActive =
        Boolean(startNow) || !dto.plannedStart || dto.plannedStart <= now;

      if (isImmediatelyActive) {
        const optimisticSession: ResponseSessionDto<T> = {
          id: optimisticId,
          user: {} as ResponseUserDto,
          sessionType: dto.sessionType ?? SessionType.MAP_SESSION,
          title: dto.title ?? null,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
          plannedStart: dto.plannedStart ?? now,
          plannedEnd: dto.plannedEnd,
          started: now,
          payload: dto.payload,
          status: SessionStatus.ACTIVE,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          isDeletionRestricted: false,
        };

        queryClient.setQueryData<Paginated<ResponseSessionDto>>(
          ["active-sessions"],
          (old) => {
            const existing = old?.data ?? [];
            const filtered = existing.filter(
              (s) => s.sessionType !== optimisticSession.sessionType,
            );
            return {
              data: [optimisticSession, ...filtered],
              meta: old?.meta ?? {
                page: 1,
                take: 10,
                itemCount: filtered.length + 1,
                pageCount: 1,
                hasPreviousPage: false,
                hasNextPage: false,
              },
            };
          },
        );
      }

      onOptimisticStart?.(variables);

      return { previousActiveSessions, optimisticId, isImmediatelyActive };
    },
    onSuccess: (createdSession, variables, context) => {
      queryClient.setQueryData<PendingSessionStartSync<T>>(
        SESSION_START_SYNC_QUERY_KEY,
        {
          createdSession: createdSession as ResponseSessionDto<T>,
          optimisticId: context?.optimisticId,
          isImmediatelyActive: context?.isImmediatelyActive,
          at: Date.now(),
        },
      );
      onSuccess?.(createdSession as ResponseSessionDto<T>, variables);
    },
    onError: (error: ServerErrorResponse, variables, context) => {
      if (context?.previousActiveSessions !== undefined) {
        queryClient.setQueryData(
          ["active-sessions"],
          context.previousActiveSessions,
        );
      } else if (context?.optimisticId !== undefined) {
        queryClient.setQueryData<Paginated<ResponseSessionDto>>(
          ["active-sessions"],
          (old) =>
            old
              ? {
                  ...old,
                  data: old.data.filter((s) => s.id !== context.optimisticId),
                }
              : old,
        );
      }

      onError?.(error, variables);
    },
  });

  return {
    startSession,
    startSessionAsync,
    isStartingSessionPending,
  };
};
