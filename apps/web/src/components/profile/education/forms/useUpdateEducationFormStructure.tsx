import {
  Field,
  FieldVariant,
  FormStructure,
  TextFieldProps,
  TextareaFieldProps,
} from "@softsurgery/form-builder";
import { EducationStore } from "../../../../hooks/stores/useEducation.store";
import { useTranslation } from "react-i18next";

interface useUpdateEducationFormStructureProps {
  educationStore: EducationStore;
}

export const useUpdateEducationFormStructure = ({
  educationStore,
}: useUpdateEducationFormStructureProps) => {
  const { t } = useTranslation("user-management");

  const titleField: Field<TextFieldProps> = {
    id: "title",
    label: t("userManagement.inspect.career.education.forms.title"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: t(
      "userManagement.inspect.career.education.forms.titlePlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.education.forms.titleDescription",
    ),
    error: t(educationStore.updateDtoErrors?.title?.[0]),
    props: {
      value: educationStore.updateDto.title || undefined,
      onChange: (value) => {
        educationStore.setNested("updateDto.title", value);
        educationStore.setNested("updateDtoErrors.title", []);
      },
    },
  };

  const institutionField: Field<TextFieldProps> = {
    id: "institution",
    label: t("userManagement.inspect.career.education.forms.institution"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: t(
      "userManagement.inspect.career.education.forms.institutionPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.education.forms.institutionDescription",
    ),
    error: t(educationStore.updateDtoErrors?.institution?.[0]),
    props: {
      value: educationStore.updateDto.institution || undefined,
      onChange: (value) => {
        educationStore.setNested("updateDto.institution", value);
        educationStore.setNested("updateDtoErrors.institution", []);
      },
    },
  };

  const descriptionField: Field<TextareaFieldProps> = {
    id: "description",
    label: t("userManagement.inspect.career.education.forms.description"),
    variant: FieldVariant.TEXTAREA,
    required: false,
    placeholder: t(
      "userManagement.inspect.career.education.forms.descriptionPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.education.forms.descriptionDescription",
    ),
    error: t(educationStore.updateDtoErrors?.description?.[0]),
    props: {
      value: educationStore.updateDto.description || undefined,
      onChange: (value) => {
        educationStore.setNested("updateDto.description", value);
        educationStore.setNested("updateDtoErrors.description", []);
      },
    },
  };

  const educationUpdateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "vertical",
    fieldsets: [
      {
        title: "",
        description: "",
        rows: [
          { fields: [titleField] },
          { fields: [institutionField] },
          { fields: [descriptionField] },
        ],
      },
    ],
  };

  return {
    educationUpdateFormStructure,
  };
};
