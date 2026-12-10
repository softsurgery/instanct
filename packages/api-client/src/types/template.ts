import type {
  CreateTemplateDto,
  ResponseTemplateDto as BaseResponseTemplateDto,
  UpdateTemplateDto,
} from "@softsurgery/template";
import type { DatabaseEntity } from "./utils/database-entity";

export type { CreateTemplateDto, UpdateTemplateDto };

export interface ResponseTemplateDto
  extends
    Omit<BaseResponseTemplateDto, "createdAt" | "updatedAt">,
    DatabaseEntity {}
