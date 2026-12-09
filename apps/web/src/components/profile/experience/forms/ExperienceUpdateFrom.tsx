import React from "react";
import { cn } from "@softsurgery/lib";
import { useExperienceStore } from "@/hooks/stores/useExperienceStore";
import { FormBuilder } from "@softsurgery/form-builder";
import { Button } from "@softsurgery/ui";
import { useUpdateExperienceFormStructure } from "./useUpdateExperienceFormStructure";
import { Save } from "lucide-react";
import { updateExperienceSchema } from "@/types/validations/experience.validation";
import { Spinner } from "@softsurgery/components";
import { UpdateExperienceDto } from "api-client";
import { useTranslation } from "react-i18next";

interface ExperienceUpdateFormProps {
  className?: string;
  updateExperience?: (experience: UpdateExperienceDto) => void;
  isUpdatePending?: boolean;
  onCancel?: () => void;
}

export const ExperienceUpdateForm: React.FC<ExperienceUpdateFormProps> = ({
  className,
  updateExperience,
  isUpdatePending,
  onCancel,
}) => {
  const { t: tCommon } = useTranslation("common");
  const experienceStore = useExperienceStore();

  // These would come from your API or constants

  const { experienceUpdateFormStructure } = useUpdateExperienceFormStructure({
    experienceStore,
  });

  const validateForm = React.useCallback(() => {
    const experienceResult = updateExperienceSchema.safeParse(
      experienceStore.updateDto,
    );
    if (!experienceResult.success) {
      experienceStore.set(
        "updateDtoErrors",
        experienceResult.error.flatten().fieldErrors,
      );
      return false;
    }
    return true;
  }, [experienceStore]);

  const handleSubmit = () => {
    const valid = validateForm();
    if (!valid) return;

    updateExperience?.(experienceStore.updateDto);
  };

  return (
    <div
      className={cn("flex flex-col flex-1 overflow-hidden gap-4", className)}
    >
      {/* Content */}
      <div className="flex flex-col flex-1 h-full overflow-y-auto overflow-x-hidden">
        <FormBuilder structure={experienceUpdateFormStructure} />
      </div>

      {/* Controls */}
      <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-3 border-t">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isUpdatePending}
          >
            {tCommon("common.buttons.cancel")}
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={isUpdatePending}>
          <Save /> {tCommon("common.buttons.update")}
          <Spinner show={isUpdatePending} />
        </Button>
      </div>
    </div>
  );
};
