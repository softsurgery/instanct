import type { AxiosInstance } from "axios";
import { createChatResource as createBaseChatResource } from "@softsurgery/chat-materials/shared";
import type {
  CreateConversationDto,
  CreateConversationReportDto,
  Paginated,
  QueryParams,
  ResponseConversationDto,
  ResponseMessageDto,
} from "../types";

export function createChatResource(http: AxiosInstance) {
  const base = createBaseChatResource<
    ResponseConversationDto,
    ResponseMessageDto,
    CreateConversationDto,
    CreateConversationReportDto,
    Paginated<ResponseConversationDto>,
    Paginated<ResponseMessageDto>,
    QueryParams
  >(http);

  const blockUser = async (userId: string): Promise<void> => {
    await http.post(`/user-block/${userId}`);
  };

  return {
    ...base,
    conversation: {
      ...base.conversation,
      blockUser,
    },
  };
}

export type ChatResource = ReturnType<typeof createChatResource>;
