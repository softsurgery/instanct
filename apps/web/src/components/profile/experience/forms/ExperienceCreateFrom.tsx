import React from "react";
import { cn } from "@softsurgery/lib";
import { useExperienceStore } from "@/hooks/stores/useExperienceStore";
import { FormBuilder } from "@softsurgery/form-builder";
import { Button } from "@softsurgery/ui";
import { useCreateExperienceFormStructure } from "./useCreateExperienceFormStructure";
import { Save } from "lucide-react";
import { createExperienceSchema } from "@/types/validations/experience.validation";
import { Spinner } from "@softsurgery/components";
import { CreateExperienceDto } from "api-client";
import { useTranslation } from "react-i18next";

interface ExperienceCreateFormProps {
  className?: string;
  addExperience?: (experience: CreateExperienceDto) => void;
  isAddPending?: boolean;
  onCancel?: () => void;
  // userId?: string;
}

export const ExperienceCreateForm: React.FC<ExperienceCreateFormProps> = ({
  className,
  addExperience,
  isAddPending,
  onCancel,
  // userId,
}) => {
  const { t: tCommon } = useTranslation("common");
  const experienceStore = useExperienceStore();

  const { experienceCreateFormStructure } = useCreateExperienceFormStructure({
    experienceStore,
  });

  const validateForm = React.useCallback(() => {
    const experienceResult = createExperienceSchema.safeParse({
      ...experienceStore.createDto,
    });
    if (!experienceResult.success) {
      experienceStore.set(
        "createDtoErrors",
        experienceResult.error.flatten().fieldErrors,
      );
      return false;
    }
    return true;
  }, [experienceStore]);

  const handleSubmit = () => {
    const valid = validateForm();
    if (!valid) return;

    addExperience?.({
      ...experienceStore.createDto,
    });
  };

  return (
    <div
      className={cn("flex flex-col flex-1 overflow-hidden gap-4", className)}
    >
      {/* Content */}
      <div className="flex flex-col flex-1 h-full overflow-y-auto overflow-x-hidden">
        <FormBuilder structure={experienceCreateFormStructure} />
      </div>

      {/* Controls */}
      <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-3 border-t">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isAddPending}
          >
            {tCommon("common.buttons.cancel")}
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={isAddPending}>
          <Save /> {tCommon("common.buttons.save")}
          <Spinner show={isAddPending} />
        </Button>
      </div>
    </div>
  );
};
