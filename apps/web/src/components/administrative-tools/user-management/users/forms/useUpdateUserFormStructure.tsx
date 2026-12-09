import {
  CheckboxFieldProps,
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

interface useUpdateUserFormStructureProps {
  userStore: UserStore;
  roles: SelectOption[];

  uploadProfilePicture?: ReturnType<typeof useUploadMutation>["uploadFiles"];
  isProfilePictureUploadPending?: boolean;
  disabled?: boolean;
  hidePhoto?: boolean;
  hideTitles?: boolean;
  hidePassword?: boolean;
}

export const useUpdateUserFormStructure = ({
  userStore,
  roles,

  uploadProfilePicture,
  isProfilePictureUploadPending,
  disabled,
  hidePhoto,
  hideTitles,
  hidePassword,
}: useUpdateUserFormStructureProps) => {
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
    error: t(userStore.updateDtoErrors?.photo?.[0]),
    props: {
      image: userStore.picture,
      progress: userStore.progress,
      placeholder: "/unknown-user.jpg",
      disabled: Boolean(disabled || isProfilePictureUploadPending),
      fallback: identifyUserAvatar(userStore.response),
      onFileChange: (value) => {
        userStore.set("picture", value);
        userStore.setNested("updateDtoErrors.pictureId", []);
      },
      onUpload: (file, onProgress) => {
        userStore.set("progress", 0);
        uploadProfilePicture?.({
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
    error: t(userStore.updateDtoErrors?.firstName?.[0]),
    props: {
      disabled,
      value: userStore.updateDto.firstName || undefined,
      onChange: (value) => {
        userStore.setNested("updateDto.firstName", value);
        userStore.setNested("updateDtoErrors.firstName", []);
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
    error: t(userStore.updateDtoErrors?.lastName?.[0]),
    props: {
      disabled,
      value: userStore.updateDto.lastName || undefined,
      onChange: (value) => {
        userStore.setNested("updateDto.lastName", value);
        userStore.setNested("updateDtoErrors.lastName", []);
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
    error: t(userStore.updateDtoErrors?.email?.[0]),
    props: {
      disabled,
      value: userStore.updateDto.email || undefined,
      onChange: (value) => {
        userStore.setNested("updateDto.email", value);
        userStore.setNested("updateDtoErrors.email", []);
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
    error: t(userStore.updateDtoErrors?.dateOfBirth?.[0]),
    props: {
      disabled,
      value: userStore.updateDto.dateOfBirth || undefined,
      onDateChange: (value) => {
        userStore.setNested("updateDto.dateOfBirth", value?.toISOString());
        userStore.setNested("updateDtoErrors.dateOfBirth", []);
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
    error: t(userStore.updateDtoErrors?.username?.[0]),
    props: {
      disabled,
      value: userStore.updateDto.username || undefined,
      onChange: (value) => {
        userStore.setNested("updateDto.username", value);
        userStore.setNested("updateDtoErrors.username", []);
      },
    },
  };

  const checkPasswordField: Field<CheckboxFieldProps> = {
    id: "checkpassword",
    label: `${t("userManagement.forms.requirePasswordCheckTitle")}`,
    variant: FieldVariant.CHECK,
    required: true,
    description: `${t("userManagement.forms.requirePasswordCheckDescription")}`,
    props: {
      disabled,
      checked: userStore.setManualPassword,
      onCheckedChange: (e) => {
        userStore.set("setManualPassword", !!e);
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
    error: t(userStore.updateDtoErrors?.password?.[0]),
    hidden: !userStore.setManualPassword,
    props: {
      disabled,
      value: userStore.updateDto.password || undefined,
      onChange: (value) => {
        userStore.setNested("updateDto.password", value);
        userStore.setNested("updateDtoErrors.password", []);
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
    error: t(userStore.updateDtoErrors?.confirmPassword?.[0]),
    hidden: !userStore.setManualPassword,
    props: {
      disabled,
      value: userStore.confirmPassword || undefined,
      onChange: (value) => {
        userStore.set("confirmPassword", value);
        userStore.setNested("updateDtoErrors.confirmPassword", []);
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
    error: t(userStore.updateDtoErrors.roleId?.[0]),
    props: {
      disabled,
      options: roles,
      value: userStore.updateDto.roleId,
      onValueChange: (value: string) => {
        userStore.setNested("updateDto.roleId", value);
        userStore.setNested("updateDtoErrors.roleId", []);
      },
    },
  };

  const userUpdateFormStructure: FormStructure = {
    title: "",
    description: "",
    orientation: "horizontal",
    fieldsets: [
      {
        title: `${t("userManagement.forms.step1FieldTitle")}`,
        description: "",
        includeHeader: !hideTitles,
        rows: [
          ...(hidePhoto ? [] : [{ fields: [photoField] }]),
          {
            fields: [firstNameField, lastNameField],
          },
          {
            fields: [emailField, dateOfBirthField],
          },
        ],
      },
      {
        title: `${t("userManagement.forms.step1Title")}`,
        description: "",
        includeHeader: !hideTitles,
        rows: [
          {
            fields: [usernameField, roleField],
          },
          ...(hidePassword
            ? []
            : [
                { fields: [checkPasswordField] },
                {
                  fields: [passwordField, confirmPasswordField],
                },
              ]),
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
    error: t(userStore.updateDtoErrors?.bio?.[0]),
    props: {
      disabled,
      value: userStore.updateDto?.bio,
      onChange: (value) => {
        userStore.setNested("updateDto.bio", value);
        userStore.setNested("updateDtoErrors.bio", []);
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
    error: t(userStore.updateDtoErrors?.gender?.[0]),
    props: {
      disabled,
      options: Object.entries(Gender).map(([value, label]) => ({
        value,
        label,
      })),
      value: userStore.updateDto?.gender?.toString(),
      onValueChange: (value) => {
        userStore.setNested("updateDto.gender", value as Gender);
        userStore.setNested("updateDtoErrors.gender", []);
      },
    },
  };

  const isPrivateField: (defaultChecked: boolean) => Field<SwitchFieldProps> = (
    defaultChecked,
  ) => ({
    id: "isPrivate",
    label: `${t("userManagement.forms.isPrivate")}`,
    variant: FieldVariant.SWITCH,
    required: true,
    placeholder: `${t("userManagement.forms.isPrivatePlaceholder")}`,
    description: `${t("userManagement.forms.isPrivateDescription")}`,
    props: {
      disabled,
      defaultChecked,
      checked: userStore.updateDto?.isPrivate,
      onCheckedChange: (value) => {
        userStore.setNested("updateDto.isPrivate", value);
        userStore.setNested("updateDtoErrors.isPrivate", []);
      },
    },
  });

  const profileUpdateFormStructure: FormStructure = {
    title: `${t("userManagement.forms.step2Title")}`,
    description: `${t("userManagement.forms.step2Description")}`,
    orientation: "horizontal",
    fieldsets: [
      {
        title: `${t("userManagement.forms.step2FieldTitle")}`,
        description: "",
        includeHeader: !hideTitles,
        rows: [
          {
            fields: [genderField],
          },
          {
            fields: [bioField],
          },
          {
            fields: [isPrivateField(!!userStore.updateDto?.isPrivate)],
          },
        ],
      },
    ],
  };

  return {
    userUpdateFormStructure,
    profileUpdateFormStructure,
  };
};
