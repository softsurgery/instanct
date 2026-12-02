import React from "react";
import { useRouter } from "next/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  useBreadcrumb,
  useFooter,
  useIntro,
  useUI,
} from "@softsurgery/contexts";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/hooks/stores/useUserStore";
import { useRoles } from "api-client/hooks/content/useRoles";
import { FormBuilder } from "@softsurgery/form-builder";
import { mapToSelectOptions } from "@softsurgery/form-builder";
import { useUpdateUserFormStructure } from "./useUpdateUserFormStructure";
import { Button, defineStepper } from "@softsurgery/ui";
import { ArrowLeft, ArrowRight, Save } from "lucide-react";
import { Gender, ServerErrorResponse, UpdateUserDto, Upload } from "@/types";
import {
  profileSchema,
  updateUserSchema,
} from "@/types/validations/user.validation";
import { Spinner } from "@softsurgery/components";
import { useUploadMutation } from "api-client/hooks";
import { useUploads } from "api-client/hooks/content/useUploads";
import { useUpload } from "api-client/hooks/content/useUpload";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const steps = [
  {
    id: "user-information",
    title: "userManagement.forms.step1Title",
  },
  {
    id: "profile-information",
    title: "userManagement.forms.step2Title",
  },
];

const { Stepper, useStepper } = defineStepper(...steps);

interface UserUpdateFormProps {
  className?: string;
  id?: string;
  updateUser?: (user: UpdateUserDto) => void;
  isUpdatePending?: boolean;
  onCancel?: () => void;
}

const UserUpdateFormContent: React.FC<UserUpdateFormProps> = ({
  className,
  id,
  updateUser,
  isUpdatePending,
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const effectiveId = (id || (router.query.id as string)) ?? "";
  const { t: tCommon } = useTranslation("common");
  const { t: tUser, ready } = useTranslation("user-management");
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro } = useIntro();
  const { setContent, clearContent } = useFooter();
  const {
    setEnableMainOverflow,
    clearEnableMainOverflow,
    setEnableContainer,
    clearEnableContainer,
  } = useUI();
  const userStore = useUserStore();
  const { roles, isFetchRolesPending } = useRoles();
  const methods = useStepper();

  React.useEffect(() => {
    setEnableMainOverflow?.(true);
    setEnableContainer?.(true);
    return () => {
      clearEnableMainOverflow?.();
      clearEnableContainer?.();
    };
  }, [
    clearEnableContainer,
    clearEnableMainOverflow,
    setEnableContainer,
    setEnableMainOverflow,
  ]);

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["user", effectiveId],
    queryFn: () => api.admin.user.findById(effectiveId),
    enabled: Boolean(effectiveId),
  });

  React.useEffect(() => {
    if (user) {
      const uploads = [...(user.uploads ?? [])].sort(
        (a, b) => a.order - b.order,
      );
      userStore.set("response", user);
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

  React.useEffect(() => {
    return () => {
      useUserStore.getState().reset();
    };
  }, []);

  React.useEffect(() => {
    setRoutes?.([
      { title: tUser("userManagement.page.title") },
      {
        title: tUser("userManagement.page.users"),
        href: "/user-management/users",
      },
      {
        title: user?.username
          ? `${tUser("userManagement.sheet.updateUserTitle")}: ${user.username}`
          : tUser("userManagement.sheet.updateUserTitle"),
        href: `/user-management/users/${effectiveId}/edit`,
      },
    ]);
    setIntro?.(
      user?.username
        ? `${tUser("userManagement.sheet.updateUserTitle")}: ${user.username}`
        : tUser("userManagement.sheet.updateUserTitle"),
      tUser("userManagement.sheet.updateUserDescription"),
    );
    return () => {
      clearRoutes?.();
      clearIntro?.();
    };
  }, [
    clearIntro,
    clearRoutes,
    effectiveId,
    ready,
    setIntro,
    setRoutes,
    tUser,
    user?.username,
  ]);

  const uploadIds = Array.isArray(userStore.updateDto?.uploads)
    ? userStore.updateDto.uploads.map((u) => u.uploadId)
    : [];

  const { uploads: images } = useUploads(uploadIds);

  React.useEffect(() => {
    if (
      images.length > 0 &&
      !userStore.hasInitializedImages &&
      userStore.images.length === 0
    ) {
      userStore.set("images", images);
      userStore.set("hasInitializedImages", true);
    }
  }, [images, userStore.hasInitializedImages]);

  const { upload: profilePicture } = useUpload({
    id: userStore.updateDto?.pictureId,
    enabled: Boolean(userStore.updateDto?.pictureId),
  });

  React.useEffect(() => {
    if (profilePicture) {
      userStore.set("picture", profilePicture);
    }
  }, [profilePicture]);

  const { mutate: internalUpdateUser, isPending: isInternalUpdatePending } =
    useMutation({
      mutationFn: (data: UpdateUserDto) =>
        api.admin.user.update(effectiveId, data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["users"] });
        queryClient.invalidateQueries({ queryKey: ["user", effectiveId] });
        queryClient.invalidateQueries({
          queryKey: ["user", userStore.response?.email],
        });
        toast.success(tUser("userManagement.messages.userUpdatedSuccess"));
        userStore.reset();
        router.push("/user-management/users");
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(error.response?.data?.message);
      },
    });

  const effectiveUpdatePending = isUpdatePending ?? isInternalUpdatePending;

  const {
    uploadFiles: uploadProfilePicture,
    isUploadPending: isProfilePictureUploadPending,
  } = useUploadMutation({
    onSuccess: (response: Upload[]) => {
      userStore.setNested("updateDto.pictureId", response?.[0]?.id);
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(error.response?.data?.message);
    },
  });

  const { userUpdateFormStructure, profileUpdateFormStructure } =
    useUpdateUserFormStructure({
      userStore,
      roles: mapToSelectOptions({
        data: isFetchRolesPending ? [] : roles,
        labelKey: "label",
        valueKey: "id",
      }),
      uploadProfilePicture,
      isProfilePictureUploadPending,
    });

  const validateStep = React.useCallback(
    (stepId: string) => {
      if (stepId === "user-information") {
        const userResult = updateUserSchema(
          userStore.setManualPassword,
        ).safeParse({
          ...userStore.updateDto,
          confirmPassword: userStore.confirmPassword,
        });

        if (!userResult.success) {
          userStore.set(
            "updateDtoErrors",
            userResult.error.flatten().fieldErrors,
          );
          return false;
        }
        return true;
      }

      if (stepId === "profile-information") {
        const profileResult = profileSchema.safeParse({
          ...userStore.updateDto,
          confirmPassword: userStore.confirmPassword,
        });
        if (!profileResult.success) {
          userStore.set(
            "updateDtoErrors",
            profileResult.error.flatten().fieldErrors,
          );
          return false;
        }
      }
      return true;
    },
    [userStore],
  );

  const handleSubmit = React.useCallback(() => {
    if (updateUser) {
      updateUser(userStore.updateDto);
    } else {
      internalUpdateUser(userStore.updateDto);
    }
  }, [internalUpdateUser, updateUser, userStore.updateDto]);

  const activeIndex = steps.findIndex((step) => step.id === methods.current.id);

  const handleNext = React.useCallback(() => {
    const valid = validateStep(methods.current.id);
    if (!valid) return;

    if (methods.isLast) {
      handleSubmit();
    } else {
      methods.next();
    }
  }, [handleSubmit, methods, validateStep]);

  React.useEffect(() => {
    setContent?.(
      <div className="flex items-center gap-2 sm:justify-end">
        {!methods.isFirst && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={methods.prev}
            disabled={effectiveUpdatePending}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            {tCommon("common.buttons.previous")}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          onClick={handleNext}
          disabled={effectiveUpdatePending}
        >
          {methods.isLast ? (
            <React.Fragment>
              <Save className="h-4 w-4 mr-1" />
              {tCommon("common.buttons.update")}
              <Spinner show={Boolean(effectiveUpdatePending)} />
            </React.Fragment>
          ) : (
            <React.Fragment>
              {tCommon("common.buttons.next")}
              <ArrowRight className="h-4 w-4 ml-1" />
            </React.Fragment>
          )}
        </Button>
      </div>,
    );

    return () => {
      clearContent?.();
    };
  }, [
    clearContent,
    effectiveUpdatePending,
    handleNext,
    methods.isFirst,
    methods.isLast,
    methods.prev,
    setContent,
    tCommon,
  ]);

  return (
    <div
      className={cn(
        "flex flex-col flex-1 overflow-hidden gap-2 mt-4",
        className,
      )}
    >
      {/* Navigation */}
      <Stepper.Navigation className="flex-shrink-0">
        {methods.all.map((step, index) => (
          <Stepper.Step
            key={step.id}
            of={step.id}
            onClick={() => {
              if (index > activeIndex) {
                let valid = true;
                for (let i = 0; i <= activeIndex; i++) {
                  valid = valid && validateStep(steps[i].id);
                }
                if (!valid) return;
              }
              methods.goTo(step.id);
            }}
            disabled={effectiveUpdatePending}
          >
            <Stepper.Title>{tUser(step.title)}</Stepper.Title>
          </Stepper.Step>
        ))}
      </Stepper.Navigation>

      {/* Content */}
      {isFetchRolesPending || isUserLoading ? (
        <Spinner />
      ) : (
        <div className="flex flex-col flex-1 h-full overflow-y-auto overflow-x-hidden my-4">
          {methods.current.id === "user-information" && (
            <FormBuilder structure={userUpdateFormStructure} />
          )}
          {methods.current.id === "profile-information" && (
            <FormBuilder structure={profileUpdateFormStructure} />
          )}
        </div>
      )}
    </div>
  );
};

export const UserUpdateForm: React.FC<UserUpdateFormProps> = (props) => {
  return (
    <Stepper.Provider
      className="flex flex-col flex-1 overflow-hidden"
      variant="horizontal"
    >
      <UserUpdateFormContent {...props} />
    </Stepper.Provider>
  );
};
