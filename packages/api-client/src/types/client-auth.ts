import type {
  RequestClientCompleteOAuthDto as BaseRequestClientCompleteOAuthDto,
  RequestClientSignUpDto,
  ResponseClientSignupDto as BaseResponseClientSignupDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export interface ResponseClientSignupDto
  extends BaseResponseClientSignupDto<ResponseUserDto> {}

export interface RequestSpecializedClientSignUpDto
  extends RequestClientSignUpDto {
  industries: number[];
  pictureId?: number;
}

export interface RequestClientCompleteOAuthDto
  extends BaseRequestClientCompleteOAuthDto {
  industries?: number[];
}
