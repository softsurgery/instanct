import type {
  GroupedMessages as BaseGroupedMessages,
  ResponseConversationDto as BaseResponseConversationDto,
  ResponseConversationUserDto as BaseResponseConversationUserDto,
  ResponseMessageDto as BaseResponseMessageDto,
} from "@softsurgery/chat-materials/shared";
import type { ResponseUserDto } from "./user-management";

export interface ResponseConversationDto extends BaseResponseConversationDto<ResponseUserDto> {}

export interface ResponseMessageDto extends BaseResponseMessageDto<ResponseUserDto> {}

export interface ResponseConversationUserDto extends BaseResponseConversationUserDto<ResponseUserDto> {}

export type GroupedMessages = BaseGroupedMessages<ResponseUserDto>;
