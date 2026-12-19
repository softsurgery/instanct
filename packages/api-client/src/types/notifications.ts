import type { ResponseNotificationDto as BaseResponseNotificationDto } from "@softsurgery/notification-materials/shared";
import type { ResponseUserDto } from "./user-management";

export enum NotificationType {
  TEST = "TEST",
  NEW_SIGNIN = "NEW_SIGNIN",
  NEW_MESSAGE = "NEW_MESSAGE",
  REQUEST_RECEIVED = "REQUEST_RECEIVED",
  REQUEST_ACCEPTED = "REQUEST_ACCEPTED",
  REQUEST_REJECTED = "REQUEST_REJECTED",
  REQUEST_CANCELLED = "REQUEST_CANCELLED",
}

export interface ResponseNotificationDto
  extends BaseResponseNotificationDto<ResponseUserDto, NotificationType> {
  id: string;
}
