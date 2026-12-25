import { useApi } from "@softsurgery/contexts";
import { Button, Text } from "@softsurgery/mobile-ui";
import { cn } from "@softsurgery/lib";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { requestSignInDtoSchema } from "@/types/validations/auth.validation";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";
import {
  DividedText,
  StableKeyboardAwareScrollView,
  StableSafeAreaView,
  ApplicationHeader,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useSignInFormStructure } from "./useSigninFormStructure";
import { SSOButtons } from "./SSOButtons";
import { toast } from "sonner-native";
import { useTranslation } from "react-i18next";
import { useLayoutConfig } from "@softsurgery/contexts";
import { useAuthStore } from "@softsurgery/auth/mobile";

interface SigninProps {
  className?: string;
}

export const SigninLayout = ({ className }: SigninProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { t } = useTranslation("auth");
  const authStore = useAuthStore();
  const resetAuthStore = useAuthStore((s) => s.reset);

  const { mutate: SignIn, isPending: isSignInPending } = useMutation({
    mutationFn: async () => api.clientAuth.signIn(authStore.signInRequest),
    onSuccess: () => {
      router.replace("/");
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(
        error.response?.data?.message || t("auth.signIn.toasts.error"),
        {},
      );
    },
  });

  const { signInFormStructure } = useSignInFormStructure({
    store: authStore,
    isPending: isSignInPending,
  });

  React.useEffect(() => {
    return () => {
      resetAuthStore();
    };
  }, [resetAuthStore]);

  const onSignInPress = () => {
    authStore.resetErrors();
    const result = requestSignInDtoSchema.safeParse(authStore.signInRequest);
    if (!result.success) {
      authStore.set("signInRequestErrors", result.error.flatten().fieldErrors);
    } else SignIn();
  };

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("auth.signIn.headerTitle")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      <View className="flex-1 rounded-b-xl">
        <StableKeyboardAwareScrollView className="flex-1">
          <View
            className={cn(
              "flex flex-col flex-1 justify-center gap-5 p-4 mx-auto",
              className,
            )}
          >
            <View className="my-5">
              <Text className="text-2xl font-extrabold text-center">
                {t("auth.signIn.title")}
              </Text>
              <Text className="text-2xl font-thin text-center">
                {t("auth.signIn.subtitle")}
              </Text>
            </View>

            <View className="flex flex-col gap-2 w-fit">
              <FormBuilder structure={signInFormStructure} />

              <Text className="text-base font-bold ml-auto my-1">
                {t("auth.signIn.forgotPassword")}
              </Text>

              <Button
                disabled={isSignInPending}
                variant="default"
                size="lg"
                className="relative flex flex-row items-center justify-center rounded-xl h-14"
                onPress={onSignInPress}
              >
                <Text className="text-lg font-bold text-white">
                  {t("auth.signIn.actions.continueWithEmail")}
                </Text>
              </Button>

              <DividedText text={t("auth.or")} />

              <SSOButtons isSignInPending={isSignInPending} />
            </View>

            <View className="flex flex-row gap-1 items-center justify-center mb-10">
              <Text className="text-base">{t("auth.signIn.noAccount")}</Text>
              <Text
                className="text-base font-bold"
                onPress={() => router.push("/auth/sign-up")}
              >
                {t("auth.signIn.createAccount")}
              </Text>
            </View>
          </View>
        </StableKeyboardAwareScrollView>
      </View>
    </StableSafeAreaView>
  );
};
