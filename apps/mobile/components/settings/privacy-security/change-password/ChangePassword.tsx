import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { cn } from "@softsurgery/lib";
import {
  ApplicationHeader,
  StableSafeAreaView,
  StableKeyboardAwareScrollView,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { Button, Text } from "@softsurgery/mobile-ui";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useChangePasswordFormStructure } from "./useChangePasswordFormStructure";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { useUserStore } from "@/stores/useUserStore";
import { useMutation } from "@tanstack/react-query";
import { useApi, useLayoutConfig, useLoader } from "@softsurgery/contexts";
import { toast } from "sonner-native";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { triggerHaptic } from "@softsurgery/mobile-lib";
import { useLogout } from "@/hooks/useLogout";

interface ChangePasswordProps {
  className?: string;
}

export const ChangePassword = ({ className }: ChangePasswordProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { setLoading } = useLoader();
  const { t } = useTranslation("settings");
  const userStore = useUserStore();
  const isKeyboardVisible = useKeyboardVisible();
  const logout = useLogout();

  const { structure } = useChangePasswordFormStructure({
    store: userStore,
  });

  const { mutate: updatePassword, isPending } = useMutation({
    mutationFn: async () =>
      api.clientAuth.updatePassword({
        currentPassword: userStore.updatePasswordDto.currentPassword!,
        newPassword: userStore.updatePasswordDto.newPassword!,
      }),
    onMutate: () => {
      setLoading(true);
    },
    onSettled: () => {
      setLoading(false);
    },
    onSuccess: () => {
      toast.success("Password updated successfully.");
      logout();
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(error.response?.data?.message || "Failed to update password");
    },
  });

  React.useEffect(() => {
    return () => {
      setLoading(false);
    };
  }, [setLoading]);

  const handleSave = () => {
    const { currentPassword, newPassword, confirmPassword } =
      userStore.updatePasswordDto;
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    updatePassword();
  };

  return (
    <StableSafeAreaView
      classNames={safeAreaClassNames}
      className={cn(className)}
    >
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t(
          "settings.account.screens.privacy-security.screens.account-security.change-password.forms.title",
        )}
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
            {t(
              "settings.account.screens.privacy-security.screens.account-security.change-password.forms.description",
            )}
          </Text>
        </View>
        <FormBuilder structure={structure} className="px-2" />
      </StableKeyboardAwareScrollView>

      {!isKeyboardVisible && (
        <BottomButtonWrapper>
          <Button
            size="sm"
            className="rounded-xl"
            onPress={() => {
              triggerHaptic();
              handleSave();
            }}
            disabled={isPending}
          >
            <Text className="text-md font-bold">
              {t(
                "settings.account.screens.privacy-security.screens.account-security.change-password.forms.actions.update-password",
              )}
            </Text>
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
