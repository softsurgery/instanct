import React from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useApi } from "../context/ApiContext";
import {
  MessageVariant,
  ResponseConversationDto,
  ResponseMessageDto,
  ResponseUserDto,
  StaticMessageEnum,
} from "api-client";
import { getSocket, type Socket } from "@softsurgery/lib";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import {
  createAndroidChannel,
  requestNotificationPermissions,
} from "@softsurgery/notification-materials/mobile/lib";
import { useCurrentUser } from "../user-based/useCurrentUser";
import {
  CONVERSATIONS_UNREAD_COUNT_QUERY_KEY,
  CONVERSATION_LIST_JOIN,
  InfiniteConversationData,
  moveConversationToTop,
  prependConversationToPages,
  replaceConversationInPages,
} from "../lib/chat-cache";
import { useSegments, useGlobalSearchParams } from "expo-router";

export { CONVERSATIONS_UNREAD_COUNT_QUERY_KEY };

export interface ChatIncomingNotificationInput {
  conversationId: number;
  user?: ResponseUserDto | null;
  message?: Pick<ResponseMessageDto, "content" | "variant" | "static"> | null;
}

interface useChatProps {
  search?: string;
  limit?: number;
  join?: string;
  enabled?: boolean;
  fetchConversations?: boolean;
  onIncomingMessageNotification?: (
    input: ChatIncomingNotificationInput,
  ) => Promise<void> | void;
}

let hasActiveChatSocketOwner = false;

/**
 * Custom hook to manage paginated conversation lists, real-time socket events,
 * push notification triggers for incoming messages/pokes, and read-receipt emission.
 */
export const useChat = (
  {
    search = "",
    limit = 20,
    join = CONVERSATION_LIST_JOIN,
    enabled = true,
    fetchConversations = true,
    onIncomingMessageNotification,
  }: useChatProps = {
    search: "",
    limit: 20,
    join: CONVERSATION_LIST_JOIN,
    enabled: true,
    fetchConversations: true,
  },
) => {
  const api = useApi();
  const segments = useSegments();
  const params = useGlobalSearchParams();

  const { currentUser } = useCurrentUser();
  const isAuthenticated = useAuthPersistStore((s) => s.isAuthenticated);
  const accessToken = useAuthPersistStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const socketRef = React.useRef<Socket | null>(null);
  const routeRef = React.useRef({ segments, params });
  const currentUserIdRef = React.useRef(currentUser?.id);
  const onIncomingNotificationRef = React.useRef(onIncomingMessageNotification);
  currentUserIdRef.current = currentUser?.id;
  onIncomingNotificationRef.current = onIncomingMessageNotification;

  React.useEffect(() => {
    routeRef.current = { segments, params };
  }, [segments, params]);

  React.useEffect(() => {
    if (!enabled || !isAuthenticated) return;
    (async () => {
      await requestNotificationPermissions();
      await createAndroidChannel();
    })();
  }, [enabled, isAuthenticated]);

  const { data: count = 0 } = useQuery({
    queryKey: CONVERSATIONS_UNREAD_COUNT_QUERY_KEY,
    queryFn: () => api.chat.conversation.getUnreadCount(),
    enabled: enabled && isAuthenticated,
  });

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
    isPending: isConversationsPending,
  } = useInfiniteQuery({
    queryKey: ["conversations", limit, search, join],
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) =>
      api.chat.conversation.findPaginatedUserConversations({
        page: String(pageParam),
        limit: String(limit),
        search,
        join,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled: enabled && isAuthenticated && fetchConversations,
  });

  const conversations = React.useMemo(() => {
    return data?.pages.flatMap((page) => page.data) ?? [];
  }, [data]);

  const isPending = isConversationsPending || isFetchingNextPage;

  const invalidateUnreadCount = React.useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: CONVERSATIONS_UNREAD_COUNT_QUERY_KEY,
    });
  }, [queryClient]);

  React.useEffect(() => {
    if (!enabled || !isAuthenticated) return;

    const s = getSocket("chat", { token: accessToken });

    socketRef.current = s;

    if (hasActiveChatSocketOwner) {
      return;
    }
    hasActiveChatSocketOwner = true;

    /**
     * Handler triggered when a new conversation is created.
     * Prepends the conversation to the list and notifies the recipient.
     */
    const onConversationCreated = async ({
      conversation,
      creatorUserId,
    }: {
      conversation: ResponseConversationDto;
      creatorUserId?: string;
    }) => {
      const { segments: currentSegments, params: currentParams } =
        routeRef.current;
      const currentRoute = currentSegments[currentSegments.length - 1];
      const currentConversationId = currentParams.id;

      const isCurrentConversation =
        currentRoute === "conversation" &&
        currentConversationId &&
        Number(currentConversationId) === conversation.id;

      const isOnChatPortal = currentRoute === "chat";

      const sender = conversation.participants.find(
        (p) => p.userId === creatorUserId,
      )?.user;

      if (
        sender?.id !== currentUserIdRef.current &&
        !isCurrentConversation &&
        !isOnChatPortal
      ) {
        await onIncomingNotificationRef.current?.({
          conversationId: conversation.id,
          user: sender,
          message: conversation.lastMessage ?? conversation.messages?.[0],
        });
      }

      queryClient.setQueriesData(
        { queryKey: ["conversations"] },
        (oldData: InfiniteConversationData | undefined) =>
          prependConversationToPages(oldData, conversation),
      );
      invalidateUnreadCount();
    };

    /**
     * Handler triggered via Socket.io when a conversation receives a new message.
     * Triggers local push notifications if user is not viewing the active room and moves conversation to top.
     */
    const onConversationUpdatedMessage = async (
      updated: ResponseConversationDto,
    ) => {
      const messageUserId =
        updated.messages?.[0]?.userId ?? updated.lastMessage?.userId;

      const user = updated.participants.find(
        (p) => p.userId === messageUserId,
      )?.user;

      const { segments: currentSegments, params: currentParams } =
        routeRef.current;
      const currentRoute = currentSegments[currentSegments.length - 1];
      const currentConversationId = currentParams.id;

      const isCurrentConversation =
        currentRoute === "conversation" &&
        currentConversationId &&
        Number(currentConversationId) === updated.id;

      const isOnChatPortal = currentRoute === "chat";

      if (
        user?.id !== currentUserIdRef.current &&
        !isCurrentConversation &&
        !isOnChatPortal
      ) {
        const incomingMessage =
          updated.messages?.[0] ?? updated.lastMessage ?? null;

        const shouldNotify =
          (incomingMessage?.variant === MessageVariant.STATIC &&
            incomingMessage?.static === StaticMessageEnum.POKE) ||
          updated.lastMessage?.static === StaticMessageEnum.FIRST_MESSAGE ||
          updated.messages?.[0]?.id === updated?.lastMessage?.id ||
          (!updated.messages?.length && !!updated.lastMessage);

        if (shouldNotify) {
          await onIncomingNotificationRef.current?.({
            conversationId: updated.id,
            user,
            message: incomingMessage,
          });
        }
      }

      queryClient.setQueriesData(
        { queryKey: ["conversations"] },
        (oldData: InfiniteConversationData | undefined) =>
          moveConversationToTop(oldData, updated),
      );
      invalidateUnreadCount();
    };

    /**
     * Handler triggered via Socket.io when participant last-check timestamps are updated.
     */
    const onConversationUpdatedLastCheck = (
      updated: ResponseConversationDto,
    ) => {
      queryClient.setQueryData(["conversation", updated.id], updated);
      queryClient.setQueriesData(
        { queryKey: ["conversations"] },
        (oldData: InfiniteConversationData | undefined) =>
          replaceConversationInPages(oldData, updated),
      );
      invalidateUnreadCount();
    };

    const onUnreadCountUpdated = ({ count }: { count: number }) => {
      queryClient.setQueryData(CONVERSATIONS_UNREAD_COUNT_QUERY_KEY, count);
    };

    s.on("conversation-created", onConversationCreated);
    s.on("conversation-updated-message", onConversationUpdatedMessage);
    s.on("conversation-updated-last-check", onConversationUpdatedLastCheck);
    s.on("conversations-unread-count", onUnreadCountUpdated);

    return () => {
      hasActiveChatSocketOwner = false;
      s.off("conversation-created", onConversationCreated);
      s.off("conversation-updated-message", onConversationUpdatedMessage);
      s.off("conversation-updated-last-check", onConversationUpdatedLastCheck);
      s.off("conversations-unread-count", onUnreadCountUpdated);
    };
  }, [
    enabled,
    isAuthenticated,
    accessToken,
    queryClient,
    invalidateUnreadCount,
  ]);

  /**
   * Emits a socket event to mark a specific conversation as seen by the current user.
   */
  const seeConversation = React.useCallback(
    (id: number) => {
      const s = socketRef.current;
      if (!s) return;
      s.emit("see-conversation", { conversationId: id });
      queryClient.setQueriesData(
        { queryKey: ["conversations"] },
        (oldData: InfiniteConversationData | undefined) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.map((conv) =>
                conv.id === id ? { ...conv, unreadCount: 0 } : conv,
              ),
            })),
          };
        },
      );
      invalidateUnreadCount();
    },
    [queryClient, invalidateUnreadCount],
  );

  const resetCount = React.useCallback(() => {
    queryClient.setQueryData(CONVERSATIONS_UNREAD_COUNT_QUERY_KEY, 0);
    invalidateUnreadCount();
  }, [queryClient, invalidateUnreadCount]);

  return {
    conversations,
    hasNextPage,
    isPending,
    isRefetching,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
    seeConversation,

    count,
    resetCount,
  };
};
