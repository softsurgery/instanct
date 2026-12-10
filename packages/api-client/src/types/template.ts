import type { ResponseTemplateDto as BaseResponseTemplateDto } from "@softsurgery/template";
import type { DatabaseEntity } from "@softsurgery/x-materials";

export interface ResponseTemplateDto
  extends
    Omit<BaseResponseTemplateDto, "createdAt" | "updatedAt">,
    DatabaseEntity {}
