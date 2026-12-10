import type { AxiosInstance } from "axios";
import { createNotificationResource as createBaseNotificationResource } from "@softsurgery/notification-materials/shared";
import type {
  Paginated,
  QueryParams,
  ResponseNotificationDto,
} from "../types";

export function createNotificationResource(http: AxiosInstance) {
  return createBaseNotificationResource<
    ResponseNotificationDto,
    Paginated<ResponseNotificationDto>,
    QueryParams
  >(http);
}

export type NotificationResource = ReturnType<typeof createNotificationResource>;
