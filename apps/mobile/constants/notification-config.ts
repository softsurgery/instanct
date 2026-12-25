import React from "react";
import { useLayoutConfig } from "@softsurgery/contexts";
import {
  buildChatNotificationDestination,
  createNotificationDestinationResolver,
  type ChatNotificationDestinationParams,
  type NotificationConfig,
} from "@softsurgery/notification-materials/mobile";
import { NotificationType, type ResponseNotificationDto } from "api-client";

export const getChatNotificationDestination = (
  input: ChatNotificationDestinationParams,
) => buildChatNotificationDestination(input, "/main/chat/conversation");

export const getNotificationDestination = createNotificationDestinationResolver<
  Pick<ResponseNotificationDto, "type" | "payload">
>({
  [NotificationType.REQUEST_RECEIVED]: (notification) => ({
    pathname: "/main/request/answer",
    params: {
      id: String(notification.payload?.requestId ?? ""),
      isIncoming: "1",
    },
  }),
  [NotificationType.REQUEST_ACCEPTED]: (notification) => ({
    pathname: "/main/request/answer",
    params: {
      id: String(notification.payload?.requestId ?? ""),
      isIncoming: "0",
    },
  }),
  [NotificationType.REQUEST_REJECTED]: (notification) => ({
    pathname: "/main/request/answer",
    params: {
      id: String(notification.payload?.requestId ?? ""),
      isIncoming: "0",
    },
  }),
  [NotificationType.REQUEST_CANCELLED]: (notification) => ({
    pathname: "/main/request/answer",
    params: {
      id: String(notification.payload?.requestId ?? ""),
      isIncoming: notification.payload?.isIncoming ? "1" : "0",
    },
  }),
  [NotificationType.NEW_SIGNIN]: (notification) => ({
    pathname: "/main/new-signin",
    params: {
      deviceId: String(notification.payload?.deviceId ?? ""),
      connectionId: String(notification.payload?.connectionId ?? ""),
    },
  }),
  [NotificationType.NEW_MESSAGE]: (notification) => {
    const conversationId =
      notification.payload?.conversationId ?? notification.payload?.id;
    if (conversationId == null) {
      return { pathname: "/main/chat" };
    }
    return {
      pathname: "/main/chat/conversation",
      params: {
        id: String(conversationId),
        ...(notification.payload?.userId != null
          ? { userId: String(notification.payload.userId) }
          : {}),
        ...(notification.payload?.identifier
          ? { identifier: String(notification.payload.identifier) }
          : {}),
        ...(notification.payload?.pictureId != null
          ? { pictureId: String(notification.payload.pictureId) }
          : {}),
      },
    };
  },
  [NotificationType.TEST]: () => ({ pathname: "/main/notifications" }),
});

export function useBootstrapNotificationConfig(): NotificationConfig {
  const { safeAreaClassNames, applicationHeaderClassNames, hasBackground } =
    useLayoutConfig();

  return React.useMemo<NotificationConfig>(
    () => ({
      hasBackground,
      safeAreaClassNames,
      applicationHeaderClassNames,
      getNotificationDestination,
      grouping: true,
      fallbackImageSource: require("@/assets/images/icon.png"),
      typeImageSources: {
        [NotificationType.NEW_SIGNIN]: require("@/assets/images/new-signin.png"),
      },
    }),
    [hasBackground, safeAreaClassNames, applicationHeaderClassNames],
  );
}
