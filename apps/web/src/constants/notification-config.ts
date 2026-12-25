import type { NotificationConfig } from "@softsurgery/notification-materials/web";
import { NotificationType, type ResponseNotificationDto } from "api-client";

type NotificationDestinationInput = Pick<
  ResponseNotificationDto,
  "type" | "payload"
>;

const NOTIFICATION_DESTINATION_HANDLERS: Partial<
  Record<
    NotificationType,
    (notification: NotificationDestinationInput) => string | null
  >
> = {
  [NotificationType.NEW_MESSAGE]: (notification) => {
    const conversationId =
      notification.payload?.conversationId ?? notification.payload?.id;
    return conversationId != null ? `/chat/${conversationId}` : "/chat";
  },
  [NotificationType.NEW_SIGNIN]: () => "/profile",
  [NotificationType.TEST]: () => "/notifications",
};

export const getNotificationDestination = (
  notification: NotificationDestinationInput,
): string | null => {
  return (
    NOTIFICATION_DESTINATION_HANDLERS[notification.type]?.(notification) ?? null
  );
};

export const NOTIFICATION_CONFIG: NotificationConfig = {
  getNotificationDestination,
  fallbackImageSource: "/logo.png",
  typeImageSources: {
    [NotificationType.NEW_SIGNIN]: "/new-signin.png",
  },
  grouping: true,
  layout: {
    width: "w-112 max-w-[calc(100vw-2rem)]",
    maxHeight: "max-h-[80vh]",
    listMaxHeight: "max-h-[75vh]",
  },
};
