import {
  DateFieldProps,
  Field,
  FieldVariant,
  FormStructure,
  ImageFieldProps,
  PasswordFieldProps,
  SelectFieldProps,
  SelectOption,
  SwitchFieldProps,
  TextareaFieldProps,
  TextFieldProps,
} from "@softsurgery/form-builder";
import { UserStore } from "@/hooks/stores/useUserStore";
import { useUploadMutation } from "@softsurgery/storage-consumer";
import { Gender } from "api-client";
import { useTranslation } from "react-i18next";
import { identifyUserAvatar } from "@softsurgery/um";

interface useCreateUserFormStructureProps {
  userStore: UserStore;
  roles: SelectOption[];

  uploadProfilePicture: ReturnType<typeof useUploadMutation>["uploadFiles"];
  isProfilePictureUploadPending?: boolean;
}

export const useCreateUserFormStructure = ({
  userStore,
  roles,
  uploadProfilePicture,
  isProfilePictureUploadPending,
}: useCreateUserFormStructureProps) => {
  const { t } = useTranslation("user-management");

  // Step 1 *************************************************************************************

  //photo
  const photoField: Field<ImageFieldProps> = {
    id: "photo",
    label: t("userManagement.forms.photo"),
    variant: FieldVariant.IMAGE,
    className: "bg-muted border-2 w-40 h-40 my-2 rounded-full",
    wrapperClassName: "flex flex-col gap-2 items-center",
    required: true,
    description: t("userManagement.forms.photoDescription"),
    error: t(userStore.createDtoErrors?.photo?.[0]),
    props: {
      image: userStore.picture,
      progress: userStore.progress,
      placeholder: "/unknown-user.jpg",
      disabled: isProfilePictureUploadPending,
      fallback: identifyUserAvatar(userStore.response),
      onFileChange: (value) => {
        userStore.set("picture", value);
        userStore.setNested("createDtoErrors.pictureId", []);
      },
      onUpload: (file, onProgress) => {
        userStore.set("progress", 0);
        uploadProfilePicture({
          files: [file],
          onProgress: (progress: number) => {
            userStore.set("progress", progress);
            onProgress(progress);
          },
        });
      },
    },
  };

  //first name
  const firstNameField: Field<TextFieldProps> = {
    id: "firstname",
    label: t("userManagement.forms.firstName"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: "John",
    description: t("userManagement.forms.firstNameDescription"),
    error: t(userStore.createDtoErrors?.firstName?.[0]),
    props: {
      value: userStore.createDto.firstName || undefined,
      onChange: (value) => {
        userStore.setNested("createDto.firstName", value);
        userStore.setNested("createDtoErrors.firstName", []);
      },
    },
  };

  //last name
  const lastNameField: Field<TextFieldProps> = {
    id: "lastname",
    label: t("userManagement.forms.lastName"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: "Doe",
    description: t("userManagement.forms.lastNameDescription"),
    error: t(userStore.createDtoErrors?.lastName?.[0]),
    props: {
      value: userStore.createDto.lastName || undefined,
      onChange: (value) => {
        userStore.setNested("createDto.lastName", value);
        userStore.setNested("createDtoErrors.lastName", []);
      },
    },
  };

  //email
  const emailField: Field<TextFieldProps> = {
    id: "email",
    label: t("userManagement.forms.email"),
    variant: FieldVariant.EMAIL,
    required: true,
    placeholder: "john@doe.com",
    description: t("userManagement.forms.emailDescription"),
    error: t(userStore.createDtoErrors?.email?.[0]),
    props: {
      value: userStore.createDto.email || undefined,
      onChange: (value) => {
        userStore.setNested("createDto.email", value);
        userStore.setNested("createDtoErrors.email", []);
      },
    },
  };

  //date of birth
  const dateOfBirthField: Field<DateFieldProps> = {
    id: "dateofbirth",
    label: t("userManagement.forms.dateOfBirth"),
    variant: FieldVariant.DATE,
    required: false,
    placeholder: "YYYY-MM-DD",
    description: t("userManagement.forms.dateOfBirthDescription"),
    error: t(userStore.createDtoErrors?.dateOfBirth?.[0]),
    props: {
      value: userStore.createDto.dateOfBirth || undefined,
      onDateChange: (value: Date | null) => {
        userStore.setNested("createDto.dateOfBirth", value?.toISOString());
        userStore.setNested("createDtoErrors.dateOfBirth", []);
      },
      nullable: true,
    },
  };

  //username
  const usernameField: Field<TextFieldProps> = {
    id: "username",
    label: t("userManagement.forms.username"),
    variant: FieldVariant.TEXT,
    required: true,
    placeholder: t("userManagement.forms.usernamePlaceholder"),
    description: t("userManagement.forms.usernameDescription"),
    error: t(userStore.createDtoErrors?.username?.[0]),
    props: {
      value: userStore.createDto.username || undefined,
      onChange: (value) => {
        userStore.setNested("createDto.username", value);
        userStore.setNested("createDtoErrors.username", []);
      },
    },
  };

  //password
  const passwordField: Field<PasswordFieldProps> = {
    id: "password",
    label: t("userManagement.forms.password"),
    variant: FieldVariant.PASSWORD,
    required: true,
    placeholder: t("userManagement.forms.passwordPlaceholder"),
    description: t("userManagement.forms.passwordDescription"),
    error: t(userStore.createDtoErrors?.password?.[0]),
    props: {
      value: userStore.createDto.password || undefined,
      onChange: (value) => {
        userStore.setNested("createDto.password", value);
        userStore.setNested("createDtoErrors.password", []);
      },
    },
  };

  //confirm password
  const confirmPasswordField: Field<PasswordFieldProps> = {
    id: "confirmpassword",
    label: t("userManagement.forms.confirmPassword"),
    variant: FieldVariant.PASSWORD,
    required: true,
    placeholder: t("userManagement.forms.confirmPasswordPlaceholder"),
    description: t("userManagement.forms.confirmPasswordDescription"),
    error: t(userStore.createDtoErrors?.confirmPassword?.[0]),
    props: {
      value: userStore.confirmPassword || undefined,
      onChange: (value) => {
        userStore.set("confirmPassword", value);
        userStore.setNested("createDtoErrors.confirmPassword", []);
      },
    },
  };

  //roles
  const roleField: Field<SelectFieldProps> = {
    id: "role",
    label: t("userManagement.forms.role"),
    variant: FieldVariant.SELECT,
    required: true,
    description: t("userManagement.forms.roleDescription"),
    placeholder: t("userManagement.forms.rolePlaceholder"),
    error: t(userStore.createDtoErrors?.roleId?.[0]),
    props: {
      options: roles,
      value: userStore.createDto.roleId,
      onValueChange: (value: string) => {
        userStore.setNested("createDto.roleId", value);
        userStore.setNested("createDtoErrors.roleId", []);
      },
    },
  };

  const userCreateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "horizontal",
    fieldsets: [
      {
        title: t("userManagement.forms.step1Title"),
        description: "",
        includeHeader: true,
        rows: [
          { fields: [photoField] },
          {
            fields: [firstNameField, lastNameField],
          },
          {
            fields: [emailField, dateOfBirthField],
          },
        ],
      },
      {
        title: t("userManagement.forms.step2Title"),
        description: "",
        includeHeader: true,
        rows: [
          {
            fields: [usernameField, roleField],
          },
          {
            fields: [passwordField, confirmPasswordField],
          },
        ],
      },
    ],
  };
  // Step 2 *************************************************************************************

  const bioField: Field<TextareaFieldProps> = {
    id: "bio",
    label: `${t("userManagement.forms.bio")}`,
    variant: FieldVariant.TEXTAREA,
    required: false,
    placeholder: `${t("userManagement.forms.bioPlaceholder")}`,
    description: `${t("userManagement.forms.bioDescription")}`,
    error: t(userStore.createDtoErrors?.bio?.[0]),
    props: {
      value: userStore.createDto?.bio,
      onChange: (value) => {
        userStore.setNested("createDto.bio", value);
        userStore.setNested("createDtoErrors.bio", []);
      },
    },
  };

  const genderField: Field<SelectFieldProps> = {
    id: "gender",
    label: `${t("userManagement.forms.gender")}`,
    variant: FieldVariant.SELECT,
    required: false,
    placeholder: `${t("userManagement.forms.genderPlaceholder")}`,
    description: `${t("userManagement.forms.genderDescription")}`,
    error: t(userStore.createDtoErrors?.gender?.[0]),
    props: {
      options: Object.entries(Gender).map(([value, label]) => ({
        value,
        label,
      })),
      value: userStore.createDto?.gender,
      onValueChange: (value) => {
        userStore.setNested("createDto.gender", value);
        userStore.setNested("createDtoErrors.gender", []);
      },
    },
  };

  const isPrivateField: Field<SwitchFieldProps> = {
    id: "isPrivate",
    label: `${t("userManagement.forms.isPrivate")}`,
    variant: FieldVariant.SWITCH,
    required: true,
    placeholder: `${t("userManagement.forms.isPrivatePlaceholder")}`,
    description: `${t("userManagement.forms.isPrivateDescription")}`,
    error: t(userStore.createDtoErrors?.isPrivate?.[0]),
    props: {
      checked: userStore.createDto?.isPrivate,
      onCheckedChange: (value) => {
        userStore.setNested("createDto.isPrivate", value);
        userStore.setNested("createDtoErrors.isPrivate", []);
      },
    },
  };

  const profileCreateFormStructure: FormStructure = {
    title: "Profile Information",
    description: "Please fill out your profile details",
    orientation: "horizontal",
    fieldsets: [
      {
        title: "Profile Details",
        description: "",
        includeHeader: true,
        rows: [
          {
            fields: [genderField],
          },
          {
            fields: [bioField],
          },
          {
            fields: [isPrivateField],
          },
        ],
      },
    ],
  };

  return {
    userCreateFormStructure,
    profileCreateFormStructure,
  };
};
