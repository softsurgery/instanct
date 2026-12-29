import React from "react";
import { FormBuilder, mapToSelectOptions } from "@softsurgery/form-builder";
import { useRoles } from "@softsurgery/um";
import { useUserStore } from "@/hooks/stores/useUserStore";
import { useUpdateUserFormStructure } from "@/components/administrative-tools/user-management/users/forms/useUpdateUserFormStructure";
import { cn } from "@softsurgery/lib";
import { Gender, UpdateUserDto } from "api-client";

interface AboutProps {
  className?: string;
}

export const About = ({ className }: AboutProps) => {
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
        bio: user.bio ?? "",
        gender: user.gender as Gender,
        isPrivate: user.isPrivate,
        uploads: uploads.map((upload) => ({
          id: upload.id,
          uploadId: upload.uploadId,
        })),
      });
    }
  }, [user]);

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

  return (
    <div className={cn("flex flex-col space-y-6 mb-5", className)}>
      <FormBuilder structure={userUpdateFormStructure} />
      <FormBuilder structure={profileUpdateFormStructure} />
    </div>
  );
};
