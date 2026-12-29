import { useUserStore } from "@/stores/useUserStore";
import { router } from "expo-router";
import {
  ApplicationHeader,
  StableKeyboardAwareScrollView,
  StableSafeAreaView,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useUpdateProfileFormStructure } from "./useUpdateProfileFormStructure";
import { UpdateUserDto } from "api-client";
import type { Upload } from "@softsurgery/storage-consumer";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateUserSchema } from "@/types/validations/user.validation";
import { Button, Text } from "@softsurgery/mobile-ui";
import { useCurrentUser } from "@softsurgery/um";
import React from "react";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { identifyUserAvatar } from "@softsurgery/um";
import { useUploadMutation } from "@softsurgery/storage-consumer";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { toast } from "sonner-native";
import { useTranslation } from "react-i18next";
import { useApi, useLayoutConfig } from "@softsurgery/contexts";
import { useIsPickingPicture } from "@softsurgery/mobile-hooks";
import { View } from "react-native";

interface UpdateProfileProps {
  className?: string;
}

export const UpdateProfile = ({ className }: UpdateProfileProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const isKeyboardVisible = useKeyboardVisible();
  const userStore = useUserStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("settings");
  const { onPickStart, onPickEnd } = useIsPickingPicture();

  const { mutate: updateUser, isPending: isUpdatePending } = useMutation({
    mutationFn: (user: UpdateUserDto) => api.currentUser.update(user),
    onSuccess: () => {
      router.back();
      toast.success(t("settings.account.screens.profile.toasts.updated"), {
        description: t(
          "settings.account.screens.profile.toasts.updated-description",
        ),
      });
      userStore.reset();
      queryClient.invalidateQueries({ queryKey: ["user", currentUser?.id] });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      queryClient.invalidateQueries({
        queryKey: ["server-image", currentUser?.pictureId],
      });
      refetchCurrentUser();
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(
        error.response?.data?.message ||
          t("settings.account.screens.profile.toasts.update-error"),
        {},
      );
    },
  });

  const handleUpdateSubmit = () => {
    const data = userStore.updateDto;
    const result = updateUserSchema().safeParse({
      ...data,
    });
    if (!result.success) {
      userStore.set("errors", result.error.flatten().fieldErrors);
    } else {
      updateUser(data);
    }
  };

  const {
    uploadFiles: uploadProfilePicture,
    isUploadPending: isProfilePictureUploadPending,
  } = useUploadMutation({
    onProgress: (progress: number) => {
      userStore.set("progress", progress);
    },
    onSuccess: (response: Upload[]) => {
      userStore.setNested("updateDto.pictureId", response?.[0]?.id);
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(
        error.response?.data?.message ||
          t("settings.account.screens.profile.toasts.upload-error"),
        {},
      );
    },
  });

  const { currentUser, refetchCurrentUser } = useCurrentUser();

  const fallback = React.useMemo(
    () => identifyUserAvatar(currentUser),
    [currentUser],
  );

  const { structure } = useUpdateProfileFormStructure({
    store: userStore,
    fallback,
    uploadPicture: uploadProfilePicture,
    isProfilePictureUploadPending,
    onPickStart,
    onPickEnd,
  });

  const setUserStore = useUserStore((s) => s.set);
  const resetUserStore = useUserStore((s) => s.reset);
  const hasInitializedPicture = useUserStore((s) => s.hasInitializedPicture);

  React.useEffect(() => {
    if (currentUser) {
      setUserStore("updateDto", {
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        dateOfBirth: currentUser.dateOfBirth
          ? new Date(currentUser.dateOfBirth)
          : undefined,
        bio: currentUser.bio ?? "",
        gender: currentUser.gender,
        website: currentUser.website,
        linkedin: currentUser.linkedin,
      });
    }
    return () => {
      resetUserStore();
    };
  }, [currentUser, setUserStore, resetUserStore]);

  const { uploads: profileUploads } = useRNServerImages({
    ids: [currentUser?.pictureId],
    fallbacks: [fallback],
    imageOptions: { width: 100, height: 100 },
  });

  React.useEffect(() => {
    if (profileUploads && profileUploads[0] && !hasInitializedPicture) {
      setUserStore("picture", profileUploads[0] as string);
      setUserStore("hasInitializedPicture", true);
    }
  }, [
    profileUploads,
    currentUser?.pictureId,
    hasInitializedPicture,
    setUserStore,
  ]);

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("settings.account.screens.profile.title")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      <StableKeyboardAwareScrollView className="flex-1 rounded-b-xl">
        <View className="p-4">
          <Text className="text-sm text-muted-foreground leading-relaxed">
            {t("settings.account.screens.profile.description")}
          </Text>
        </View>
        <FormBuilder structure={structure} className="px-2" />
      </StableKeyboardAwareScrollView>
      {!isKeyboardVisible && (
        <BottomButtonWrapper>
          <Button
            size="sm"
            variant="default"
            className="rounded-xl"
            onPress={() => {
              handleUpdateSubmit();
            }}
            disabled={isUpdatePending}
          >
            <Text className="text-md font-bold">
              {isUpdatePending
                ? t(
                    "settings.account.screens.profile.actions.update-profile-pending",
                  )
                : t("settings.account.screens.profile.actions.update-profile")}
            </Text>
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
