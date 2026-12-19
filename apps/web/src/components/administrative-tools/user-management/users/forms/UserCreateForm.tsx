import React from "react";
import { useRouter } from "next/router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  useBreadcrumb,
  useFooter,
  useIntro,
  useUI,
} from "@softsurgery/contexts";
import { cn } from "@softsurgery/lib";
import { useUserStore } from "@/hooks/stores/useUserStore";
import { useRoles } from "@softsurgery/um";
import { FormBuilder } from "@softsurgery/form-builder";
import { mapToSelectOptions } from "@softsurgery/form-builder";
import { Button, defineStepper } from "@softsurgery/ui";
import { useCreateUserFormStructure } from "./useCreateUserFormStructure";
import { ArrowLeft, ArrowRight, Save } from "lucide-react";
import {
  createUserSchema,
  profileSchema,
} from "@/types/validations/user.validation";
import { Spinner } from "@softsurgery/components";
import { CreateUserDto } from "api-client";
import type { Upload } from "@softsurgery/storage-consumer";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { useUploadMutation } from "@softsurgery/storage-consumer";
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

interface UserCreateFormProps {
  className?: string;
  createUser?: (user: CreateUserDto) => void;
  isCreatePending?: boolean;
  onCancel?: () => void;
}

const UserCreateFormContent = ({
  className,
  createUser,
  isCreatePending,
}: UserCreateFormProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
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

  React.useEffect(() => {
    userStore.reset();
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
        title: tUser("userManagement.sheet.createUserTitle"),
        href: "/user-management/users/create",
      },
    ]);
    setIntro?.(
      tUser("userManagement.sheet.createUserTitle"),
      tUser("userManagement.sheet.createUserDescription"),
    );
    return () => {
      clearRoutes?.();
      clearIntro?.();
    };
  }, [clearIntro, clearRoutes, ready, setIntro, setRoutes, tUser]);

  const { mutate: internalCreateUser, isPending: isInternalCreatePending } =
    useMutation({
      mutationFn: (user: CreateUserDto) => api.admin.user.create(user),
      onSuccess: () => {
        toast.success(tUser("userManagement.messages.userCreatedSuccess"));
        queryClient.invalidateQueries({ queryKey: ["users"] });
        userStore.reset();
        router.push("/user-management/users");
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(error.response?.data?.message);
      },
    });

  const effectiveCreatePending = isCreatePending ?? isInternalCreatePending;

  const {
    uploadFiles: uploadProfilePicture,
    isUploadPending: isProfilePictureUploadPending,
  } = useUploadMutation({
    onSuccess: (response: Upload[]) => {
      userStore.setNested("createDto.pictureId", response?.[0]?.id);
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(error.response?.data?.message);
    },
  });

  const { userCreateFormStructure, profileCreateFormStructure } =
    useCreateUserFormStructure({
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
        const userResult = createUserSchema.safeParse({
          ...userStore.createDto,
          confirmPassword: userStore.confirmPassword,
        });
        if (!userResult.success) {
          userStore.set(
            "createDtoErrors",
            userResult.error.flatten().fieldErrors,
          );
          return false;
        }
      }

      if (stepId === "profile-information") {
        const profileResult = profileSchema.safeParse(userStore.createDto);
        if (!profileResult.success) {
          userStore.set(
            "createDtoErrors",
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
    if (createUser) {
      createUser(userStore.createDto);
    } else {
      internalCreateUser(userStore.createDto);
    }
  }, [createUser, internalCreateUser, userStore.createDto]);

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
            disabled={effectiveCreatePending}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            {tCommon("common.buttons.previous")}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          onClick={handleNext}
          disabled={effectiveCreatePending}
        >
          {methods.isLast ? (
            <React.Fragment>
              <Save className="h-4 w-4 mr-1" />
              {tCommon("common.buttons.save")}
              <Spinner show={Boolean(effectiveCreatePending)} />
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
    effectiveCreatePending,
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
            disabled={effectiveCreatePending}
          >
            <Stepper.Title>{tUser(step.title)}</Stepper.Title>
          </Stepper.Step>
        ))}
      </Stepper.Navigation>

      {/* Content */}
      {isFetchRolesPending ? (
        <Spinner />
      ) : (
        <div className="flex flex-col flex-1 h-full overflow-y-auto overflow-x-hidden my-4">
          {methods.current.id === "user-information" && (
            <FormBuilder structure={userCreateFormStructure} />
          )}
          {methods.current.id === "profile-information" && (
            <FormBuilder structure={profileCreateFormStructure} />
          )}
        </div>
      )}
    </div>
  );
};

export const UserCreateForm: React.FC<UserCreateFormProps> = (props) => {
  return (
    <Stepper.Provider
      className="flex flex-col flex-1 overflow-hidden"
      variant="horizontal"
    >
      <UserCreateFormContent {...props} />
    </Stepper.Provider>
  );
};
