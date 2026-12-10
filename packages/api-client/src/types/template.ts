import type {
  CreateTemplateDto,
  ResponseTemplateDto as BaseResponseTemplateDto,
  UpdateTemplateDto,
} from "@softsurgery/template";
import type { DatabaseEntity } from "@softsurgery/x-materials";

export type { CreateTemplateDto, UpdateTemplateDto };

export interface ResponseTemplateDto
  extends
    Omit<BaseResponseTemplateDto, "createdAt" | "updatedAt">,
    DatabaseEntity {}
