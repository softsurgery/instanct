import {
  Field,
  FieldVariant,
  FormStructure,
  TextFieldProps,
  TextareaFieldProps,
} from "@softsurgery/form-builder";
import { EducationStore } from "../../../../hooks/stores/useEducation.store";
import { useTranslation } from "react-i18next";

interface useCreateEducationFormStructureProps {
  educationStore: EducationStore;
}

export const useCreateEducationFormStructure = ({
  educationStore,
}: useCreateEducationFormStructureProps) => {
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
    error: t(educationStore.createDtoErrors?.title?.[0]),
    props: {
      value: educationStore.createDto.title || undefined,
      onChange: (value) => {
        educationStore.setNested("createDto.title", value);
        educationStore.setNested("createDtoErrors.title", []);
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
    error: t(educationStore.createDtoErrors?.institution?.[0]),
    props: {
      value: educationStore.createDto.institution || undefined,
      onChange: (value) => {
        educationStore.setNested("createDto.institution", value);
        educationStore.setNested("createDtoErrors.institution", []);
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
    error: t(educationStore.createDtoErrors?.description?.[0]),
    props: {
      value: educationStore.createDto.description || undefined,
      onChange: (value) => {
        educationStore.setNested("createDto.description", value);
        educationStore.setNested("createDtoErrors.description", []);
      },
    },
  };

  const educationCreateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "horizontal",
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
    educationCreateFormStructure,
  };
};
