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

interface useCreateExperienceFormStructureProps {
  experienceStore: ExperienceStore;
}

export const useCreateExperienceFormStructure = ({
  experienceStore,
}: useCreateExperienceFormStructureProps) => {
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
    error: t(experienceStore.createDtoErrors?.title?.[0]),
    props: {
      value: experienceStore.createDto.title,
      onChange: (value) => {
        experienceStore.setNested("createDto.title", value);
        experienceStore.setNested("createDtoErrors.title", []);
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
    error: t(experienceStore.createDtoErrors?.company?.[0]),
    props: {
      value: experienceStore.createDto.company,
      onChange: (value) => {
        experienceStore.setNested("createDto.company", value);
        experienceStore.setNested("createDtoErrors.company", []);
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
    error: t(experienceStore.createDtoErrors?.description?.[0]),
    props: {
      value: experienceStore.createDto.description,
      onChange: (value) => {
        experienceStore.setNested("createDto.description", value);
        experienceStore.setNested("createDtoErrors.description", []);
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
    error: t(experienceStore.createDtoErrors?.workType?.[0]),
    props: {
      value: experienceStore.createDto.workType,
      onValueChange: (value) => {
        experienceStore.setNested("createDto.workType", value);
        experienceStore.setNested("createDtoErrors.workType", []);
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
    error: t(experienceStore.createDtoErrors?.locationType?.[0]),
    props: {
      value: experienceStore.createDto.locationType,
      onValueChange: (value) => {
        experienceStore.setNested("createDto.locationType", value);
        experienceStore.setNested("createDtoErrors.locationType", []);
        if (value === LocationTypes.REMOTE) {
          experienceStore.setNested("createDto.location", undefined);
        }
        experienceStore.setNested("createDtoErrors.location", []);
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
    hidden: experienceStore.createDto.locationType === LocationTypes.REMOTE,
    placeholder: t(
      "userManagement.inspect.career.experience.forms.locationPlaceholder",
    ),
    description: t(
      "userManagement.inspect.career.experience.forms.locationDescription",
    ),
    error: t(experienceStore.createDtoErrors?.location?.[0]),
    props: {
      value: experienceStore.createDto.location || "",
      onChange: (value) => {
        experienceStore.setNested("createDto.location", value);
        experienceStore.setNested("createDtoErrors.location", []);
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
    error: t(experienceStore.createDtoErrors?.startDate?.[0]),
    props: {
      value: experienceStore.createDto.startDate,
      onDateChange: (value: Date | null) => {
        experienceStore.setNested("createDto.startDate", value);
        experienceStore.setNested("createDtoErrors.startDate", []);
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
          experienceStore.setNested("createDto.endDate", null);
        }
        experienceStore.setNested("createDtoErrors.endDate", []);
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
    error: t(experienceStore.createDtoErrors?.endDate?.[0]),
    props: {
      value: experienceStore.createDto.endDate,
      onDateChange: (value: Date | null) => {
        experienceStore.setNested("createDto.endDate", value);
        experienceStore.setNested("createDtoErrors.endDate", []);
      },
      nullable: true,
    },
  };

  const experienceCreateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "horizontal",
    fieldsets: [
      {
        title: t("userManagement.inspect.career.experience.forms.title"),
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
    experienceCreateFormStructure,
  };
};
