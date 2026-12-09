import {
  CheckboxFieldProps,
  DateFieldProps,
  Field,
  FieldVariant,
  FormStructure,
  SelectFieldProps,
  TextFieldProps,
  TextareaFieldProps,
} from "@softsurgery/form-builder";
import { ExperienceStore } from "@/hooks/stores/useExperienceStore";
import { LocationTypes, WorkTypes } from "api-client";
import { useTranslation } from "react-i18next";

interface useUpdateExperienceFormStructureProps {
  experienceStore: ExperienceStore;
}

export const useUpdateExperienceFormStructure = ({
  experienceStore,
}: useUpdateExperienceFormStructureProps) => {
  const { t } = useTranslation("user-management");

  const titleField: Field<TextFieldProps> = {
    id: "title",
    label: t("userManagement.inspect.career.experience.forms.title"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.titlePlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.titleDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.title?.[0]),
    props: {
      value: experienceStore.updateDto.title,
      onChange: (value) => {
        experienceStore.setNested("updateDto.title", value);
        experienceStore.setNested("updateDtoErrors.title", []);
      },
    },
  };

  const companyField: Field<TextFieldProps> = {
    id: "company",
    label: t("userManagement.inspect.career.experience.forms.company"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.companyPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.companyDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.company?.[0]),
    props: {
      value: experienceStore.updateDto.company,
      onChange: (value) => {
        experienceStore.setNested("updateDto.company", value);
        experienceStore.setNested("updateDtoErrors.company", []);
      },
    },
  };

  const descriptionField: Field<TextareaFieldProps> = {
    id: "description",
    label: t("userManagement.inspect.career.experience.forms.description"),
    variant: FieldVariant.TEXTAREA,
    required: false,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.descriptionPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.descriptionDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.description?.[0]),
    props: {
      value: experienceStore.updateDto.description,
      onChange: (value) => {
        experienceStore.setNested("updateDto.description", value);
        experienceStore.setNested("updateDtoErrors.description", []);
      },
    },
  };

  const workTypeField: Field<SelectFieldProps> = {
    id: "workType",
    label: t("userManagement.inspect.career.experience.forms.workType"),
    variant: FieldVariant.SELECT,
    required: true,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.workTypePlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.workTypeDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.workType?.[0]),
    props: {
      value: experienceStore.updateDto.workType,
      onValueChange: (value) => {
        experienceStore.setNested("updateDto.workType", value);
        experienceStore.setNested("updateDtoErrors.workType", []);
      },
      options: Object.values(WorkTypes).map((type) => ({
        label: t(
          `userManagement.inspect.career.experience.forms.workTypes.${type}`,
        ),
        value: type,
      })),
    },
  };

  const locationTypeField: Field<SelectFieldProps> = {
    id: "locationType",
    label: t("userManagement.inspect.career.experience.forms.locationType"),
    variant: FieldVariant.SELECT,
    required: false,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.locationTypePlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.locationTypeDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.locationType?.[0]),
    props: {
      value: experienceStore.updateDto.locationType,
      onValueChange: (value) => {
        experienceStore.setNested("updateDto.locationType", value);
        experienceStore.setNested("updateDtoErrors.locationType", []);
        if (value === LocationTypes.REMOTE) {
          experienceStore.setNested("updateDto.location", undefined);
        }
        experienceStore.setNested("updateDtoErrors.location", []);
      },
      options: Object.values(LocationTypes).map((type) => ({
        label: t(
          `userManagement.inspect.career.experience.forms.locationTypes.${type}`,
        ),
        value: type,
      })),
    },
  };

  const locationField: Field<TextFieldProps> = {
    id: "location",
    label: t("userManagement.inspect.career.experience.forms.location"),
    variant: FieldVariant.TEXT,
    required: false,
    hidden: experienceStore.updateDto.locationType === LocationTypes.REMOTE,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.locationPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.locationDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.location?.[0]),
    props: {
      value: experienceStore.updateDto.location || "",
      onChange: (value) => {
        experienceStore.setNested("updateDto.location", value);
        experienceStore.setNested("updateDtoErrors.location", []);
      },
    },
  };

  const startDateField: Field<DateFieldProps> = {
    id: "startDate",
    label: t("userManagement.inspect.career.experience.forms.startDate"),
    variant: FieldVariant.DATE,
    required: true,
    placeholder: "YYYY-MM-DD",
    description: t(
      "userManagement.inspect.career.experience.forms.startDateDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.startDate?.[0]),
    props: {
      value: experienceStore.updateDto.startDate,
      onDateChange: (value: Date | null) => {
        experienceStore.setNested("updateDto.startDate", value);
        experienceStore.setNested("updateDtoErrors.startDate", []);
      },
      nullable: false,
    },
  };

  const stillWorkHereField: Field<CheckboxFieldProps> = {
    id: "stillWorkHere",
    label: "",
    variant: FieldVariant.CHECKBOX,
    required: false,
    description: t(
      "userManagement.inspect.career.experience.forms.stillWorkHere",
    ),
    props: {
      checked: experienceStore.present,
      onCheckedChange: (value) => {
        const checked = Boolean(value);
        experienceStore.set("present", checked);
        if (checked) {
          experienceStore.setNested("updateDto.endDate", null);
        }
        experienceStore.setNested("updateDtoErrors.endDate", []);
      },
    },
  };

  const endDateField: Field<DateFieldProps> = {
    id: "endDate",
    label: t("userManagement.inspect.career.experience.forms.endDate"),
    variant: FieldVariant.DATE,
    required: false,
    hidden: experienceStore.present,
    placeholder: "YYYY-MM-DD",
    description: t(
      "userManagement.inspect.career.experience.forms.endDateDescription",
    ),
    error: t(experienceStore.updateDtoErrors?.endDate?.[0]),
    props: {
      value: experienceStore.updateDto.endDate,
      onDateChange: (value: Date | null) => {
        experienceStore.setNested("updateDto.endDate", value);
        experienceStore.setNested("updateDtoErrors.endDate", []);
      },
      nullable: true,
    },
  };

  const experienceUpdateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "horizontal",
    fieldsets: [
      {
        title: t("userManagement.inspect.career.experience.forms.updateTitle"),
        description: "",
        rows: [
          { fields: [titleField] },
          { fields: [companyField] },
          { fields: [descriptionField] },
          { fields: [workTypeField] },
          { fields: [locationTypeField, locationField] },
          { fields: [startDateField] },
          { fields: [stillWorkHereField, endDateField] },
        ],
      },
    ],
  };

  return {
    experienceUpdateFormStructure,
  };
};
