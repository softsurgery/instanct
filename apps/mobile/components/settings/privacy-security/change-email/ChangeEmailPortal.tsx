import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Loader2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useChangeEmailFormStructure } from "./useChangeEmailFormStructure";
import { useUserStore } from "@/stores/useUserStore";
import { Text, Button, Icon } from "@softsurgery/mobile-ui";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import * as Haptics from "expo-haptics";
import { useCurrentUser } from "@softsurgery/um";
import { useMutation } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";
import { toast } from "sonner-native";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import {
  AppHeaderBack,
  ApplicationHeader,
  BottomButtonWrapper,
  StableKeyboardAwareScrollView,
  StableSafeAreaView,
} from "@softsurgery/mobile-components";
import { useLayoutConfig } from "@softsurgery/contexts";
import { cn } from "@softsurgery/lib";

interface ChangeEmailPortalProps {
  className?: string;
}

export const ChangeEmailPortal = ({ className }: ChangeEmailPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const isKeyboardVisible = useKeyboardVisible();
  const { t } = useTranslation("settings");
  const userStore = useUserStore();
  const setUserStore = useUserStore((s) => s.set);
  const { currentUser } = useCurrentUser();

  React.useEffect(() => {
    if (currentUser) {
      setUserStore("response", currentUser);
    }
  }, [currentUser, setUserStore]);

  const { updateMailFormStructure } = useChangeEmailFormStructure({
    store: userStore,
  });

  const { mutate: updateEmail, isPending } = useMutation({
    mutationFn: async () =>
      api.clientAuth.updateEmail({
        email: userStore.updateDto.email!,
        password: userStore.updateDto.password!,
      }),
    onSuccess: () => {
      toast.success(
        "Email update initiated. Please check your new email to verify.",
      );
      router.back();
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(error.response?.data?.message || "Failed to update email");
    },
  });

  const handleSave = () => {
    if (!userStore.updateDto.email || !userStore.updateDto.password) {
      toast.error("Please fill in all fields");
      return;
    }
    updateEmail();
  };

  if (!currentUser) return null;
  return (
    <StableSafeAreaView
      className={cn(className)}
      classNames={safeAreaClassNames}
    >
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t(
          "settings.account.screens.privacy-security.screens.account-security.change-email.title",
          "Update Email",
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
              "settings.account.screens.privacy-security.screens.account-security.change-email.forms.description",
            )}
          </Text>
        </View>
        <FormBuilder className="px-2" structure={updateMailFormStructure} />
      </StableKeyboardAwareScrollView>
      {!isKeyboardVisible && (
        <BottomButtonWrapper>
          <Button
            size="sm"
            className="rounded-xl"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleSave();
            }}
            disabled={isPending}
          >
            {isPending ? (
              <React.Fragment>
                <Icon
                  as={Loader2}
                  size={18}
                  className="text-primary-foreground animate-spin"
                />
                <Text className="text-primary-foreground text-md font-bold">
                  {t(
                    "settings.account.screens.privacy-security.screens.account-security.change-email.forms.actions.update-email-pending",
                  )}
                </Text>
              </React.Fragment>
            ) : (
              <Text className="text-md font-bold">
                {t(
                  "settings.account.screens.privacy-security.screens.account-security.change-email.forms.actions.update-email",
                )}
              </Text>
            )}
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
