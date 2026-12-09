import React from "react";
import { cn } from "@softsurgery/lib";
import { useEducationStore } from "../../../../hooks/stores/useEducation.store";
import { FormBuilder } from "@softsurgery/form-builder";
import { Button } from "@softsurgery/ui";
import { useCreateEducationFormStructure } from "./useCreateEducationFormStructure";
import { Save } from "lucide-react";
import { createEducationSchema } from "@/types/validations/education.validation";
import { Spinner } from "@softsurgery/components";
import { CreateEducationDto } from "api-client";
import { useTranslation } from "react-i18next";

interface EducationCreateFormProps {
  className?: string;
  addEducation?: (education: CreateEducationDto) => void;
  isAddPending?: boolean;
  onCancel?: () => void;
  // userId?: string;
}

export const EducationCreateForm: React.FC<EducationCreateFormProps> = ({
  className,
  addEducation,
  isAddPending,
  onCancel,
  // userId,
}) => {
  const { t: tCommon } = useTranslation("common");
  const { t } = useTranslation("education");
  const educationStore = useEducationStore();

  const { educationCreateFormStructure } = useCreateEducationFormStructure({
    educationStore,
  });

  const validateForm = React.useCallback(() => {
    const educationResult = createEducationSchema.safeParse({
      ...educationStore.createDto,
      // userId,
    });
    if (!educationResult.success) {
      educationStore.set(
        "createDtoErrors",
        educationResult.error.flatten().fieldErrors,
      );
      return false;
    }
    return true;
  }, [educationStore]);

  const handleSubmit = () => {
    const valid = validateForm();
    if (!valid) return;

    addEducation?.({
      ...educationStore.createDto,
    });
  };

  return (
    <div
      className={cn("flex flex-col flex-1 overflow-hidden gap-4", className)}
    >
      {/* Content */}
      <div className="flex flex-col flex-1 h-full overflow-y-auto overflow-x-hidden">
        <FormBuilder structure={educationCreateFormStructure} />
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
