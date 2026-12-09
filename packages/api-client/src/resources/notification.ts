import type { AxiosInstance } from "axios";
import type {
  Paginated,
  QueryParams,
  ResponseNotificationDto,
} from "../types";
import { listParams } from "@softsurgery/lib";

export function createNotificationResource(http: AxiosInstance) {
  const findPaginated = async (
    query: QueryParams = {},
  ): Promise<Paginated<ResponseNotificationDto>> => {
    const response = await http.get<Paginated<ResponseNotificationDto>>(
      `/notification/list`,
      { params: listParams(query, { join: "user" }) },
    );
    return response.data;
  };

  const findPaginatedByUser = async (
    userId: string,
    query: QueryParams = {},
  ): Promise<Paginated<ResponseNotificationDto>> => {
    const response = await http.get<Paginated<ResponseNotificationDto>>(
      `/notification/list/${userId}`,
      { params: listParams(query) },
    );
    return response.data;
  };

  const findAll = async (): Promise<ResponseNotificationDto[]> => {
    const response = await http.get<ResponseNotificationDto[]>(
      `/notification/all`,
    );
    return response.data;
  };

  const findById = async (
    id: string | number,
  ): Promise<ResponseNotificationDto> => {
    const response = await http.get<ResponseNotificationDto>(
      `/notification/${id}`,
    );
    return response.data;
  };

  const getUnreadCount = async (): Promise<number> => {
    const response = await http.get<{ count: number }>(
      `/notification/unread-count`,
    );
    return response.data.count;
  };

  const markAllAsRead = async (): Promise<void> => {
    await http.post(`/notification/mark-read`);
  };

  const testNotify = async (id: string) => {
    const response = await http.post<ResponseNotificationDto>(
      `/notification/test/${id}`,
      {},
    );
    return response.data;
  };

  const registerPushToken = async (payload: {
    token: string;
    platform?: string;
    deviceName?: string;
  }): Promise<{ success: boolean }> => {
    const response = await http.post<{ success: boolean }>(
      `/notification/push-token`,
      payload,
    );
    return response.data;
  };

  const unregisterPushToken = async (
    token: string,
  ): Promise<{ success: boolean }> => {
    const response = await http.delete<{ success: boolean }>(
      `/notification/push-token`,
      { data: { token } },
    );
    return response.data;
  };

  return {
    findPaginated,
    findPaginatedByUser,
    findAll,
    findById,
    getUnreadCount,
    markAllAsRead,
    testNotify,
    registerPushToken,
    unregisterPushToken,
  };
}

export type NotificationResource = ReturnType<typeof createNotificationResource>;
