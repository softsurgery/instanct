import React from "react";
import { useTranslation } from "react-i18next";
import { Separator } from "@softsurgery/ui";
import { FormBuilder, mapToSelectOptions } from "@softsurgery/form-builder";
import { useRoles } from "@softsurgery/um";
import { useUpload } from "api-client/hooks/content/useUpload";
import { useUserStore } from "@/hooks/stores/useUserStore";
import { useUpdateUserFormStructure } from "@/components/administrative-tools/user-management/users/forms/useUpdateUserFormStructure";
import { cn } from "@softsurgery/lib";
import { Gender, UpdateUserDto } from "api-client";
import { Car, FileText } from "lucide-react";
import { DocumentCard } from "./DocumentCard";

interface AboutProps {
  className?: string;
}

export const About = ({ className }: AboutProps) => {
  const { t } = useTranslation("user-management");
  const userStore = useUserStore();
  const user = userStore.response;
  const { roles, isFetchRolesPending } = useRoles();

  React.useEffect(() => {
    if (user) {
      const uploads = [...(user.uploads ?? [])].sort(
        (a, b) => a.order - b.order,
      );
      userStore.set<UpdateUserDto>("updateDto", {
        firstName: user.firstName,
        lastName: user.lastName,
        dateOfBirth: user.dateOfBirth,
        isActive: user.isActive,
        isApproved: user.isApproved,
        username: user.username,
        email: user.email,
        password: "",
        roleId: user.roleId,
        pictureId: user.pictureId,
        bio: user.bio,
        gender: user.gender as Gender,
        isPrivate: user.isPrivate,
        officialDocumentId: user.officialDocumentId,
        driverLicenseDocumentId: user.driverLicenseDocumentId,
        uploads: uploads.map((upload) => ({
          id: upload.id,
          uploadId: upload.uploadId,
        })),
      });
    }
  }, [user]);

  const { upload: officialDocument, isUploadPending: isOfficialDocPending } =
    useUpload({
      id: user?.officialDocumentId,
      enabled: Boolean(user?.officialDocumentId),
    });

  const { upload: driverLicenseDocument, isUploadPending: isDriverDocPending } =
    useUpload({
      id: user?.driverLicenseDocumentId,
      enabled: Boolean(user?.driverLicenseDocumentId),
    });

  const roleOptions = React.useMemo(() => {
    if (!isFetchRolesPending && roles?.length) {
      return mapToSelectOptions({
        data: roles,
        labelKey: "label",
        valueKey: "id",
      });
    }
    return user?.role ? [{ label: user.role.label, value: user.role.id }] : [];
  }, [isFetchRolesPending, roles, user?.role]);

  const { userUpdateFormStructure, profileUpdateFormStructure } =
    useUpdateUserFormStructure({
      userStore,
      roles: roleOptions,
      disabled: true,
      hidePhoto: true,
      hideTitles: true,
      hidePassword: true,
    });

  const hasDocuments = Boolean(
    officialDocument ||
      user?.officialDocumentId ||
      driverLicenseDocument ||
      user?.driverLicenseDocumentId,
  );

  return (
    <div className={cn("flex flex-col space-y-6 mb-5", className)}>
      <FormBuilder structure={userUpdateFormStructure} />
      <FormBuilder structure={profileUpdateFormStructure} />

      {hasDocuments && (
        <>
          <Separator />
          <div className="flex flex-col 2xl:flex-row items-center justify-between gap-6">
            {(officialDocument || user?.officialDocumentId) && (
              <DocumentCard
                title={t("userManagement.inspect.about.officialDocument")}
                icon={FileText}
                src={officialDocument}
                isLoading={isOfficialDocPending}
              />
            )}

            {(driverLicenseDocument || user?.driverLicenseDocumentId) && (
              <DocumentCard
                title={t("userManagement.inspect.about.driverLicense")}
                icon={Car}
                src={driverLicenseDocument}
                isLoading={isDriverDocPending}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
};
