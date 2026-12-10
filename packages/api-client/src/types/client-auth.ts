import type {
  PendingSsoProfile,
  RequestClientCompleteOAuthDto as BaseRequestClientCompleteOAuthDto,
  RequestClientOAuthDto,
  RequestClientSignInDto,
  RequestClientSignUpDto,
  RequestClientUpdateMailDto,
  RequestClientUpdatePasswordDto,
  RequestClientVerifyEmailDto,
  ResponseClientSigninDto,
  ResponseClientSignupDto as BaseResponseClientSignupDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export type {
  PendingSsoProfile,
  RequestClientOAuthDto,
  RequestClientSignInDto,
  RequestClientSignUpDto,
  RequestClientUpdateMailDto,
  RequestClientUpdatePasswordDto,
  RequestClientVerifyEmailDto,
  ResponseClientSigninDto,
};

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
