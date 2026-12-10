import {
  ConversationReportReason,
  MessageVariant,
  StaticMessageEnum,
  type CreateConversationDto,
  type CreateConversationReportDto,
  type GroupedMessages as BaseGroupedMessages,
  type ResponseConversationDto as BaseResponseConversationDto,
  type ResponseConversationUserDto as BaseResponseConversationUserDto,
  type ResponseMessageDto as BaseResponseMessageDto,
  type ResponseMessageLinkDto,
  type ResponseMessageUploadDto,
  type ResponseMessageUploadFileDto,
} from "@softsurgery/chat-materials/shared";
import type { ResponseUserDto } from "./user-management";

export { ConversationReportReason, MessageVariant, StaticMessageEnum };

export type {
  CreateConversationDto,
  CreateConversationReportDto,
  ResponseMessageLinkDto,
  ResponseMessageUploadDto,
  ResponseMessageUploadFileDto,
};

export interface ResponseConversationDto extends BaseResponseConversationDto<ResponseUserDto> {}

export interface ResponseMessageDto extends BaseResponseMessageDto<ResponseUserDto> {}

export interface ResponseConversationUserDto extends BaseResponseConversationUserDto<ResponseUserDto> {}

export type GroupedMessages = BaseGroupedMessages<ResponseUserDto>;
