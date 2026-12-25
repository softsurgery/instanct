import { cn } from "@softsurgery/lib";
import { router } from "expo-router";
import { View } from "react-native";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useSignUpFormStructure } from "./useSignupFormStructure";
import { AcceptTerms } from "./AcceptTerms";
import {
  StableSafeAreaView,
  ApplicationHeader,
  Stepper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import React from "react";
import { useIndustries } from "api-client/hooks";
import { useUploadMutation } from "@softsurgery/storage-consumer";
import { useApi } from "@softsurgery/contexts";
import {
  useAuthValidation,
  validateFirstName,
  validateLastName,
} from "@softsurgery/auth/mobile";
import { useAuthStore } from "@/stores/useAuthStore";
import { validateIndustries } from "@/types/validations/auth.validation";
import type { Upload } from "@softsurgery/storage-consumer";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { toast } from "sonner-native";
import { useMutation } from "@tanstack/react-query";
import { useLayoutConfig } from "@softsurgery/contexts";
import { useTranslation } from "react-i18next";
import {
  useIsPickingPicture,
  useScreenOrientation,
} from "@softsurgery/mobile-hooks";

interface SsoCompleteLayoutProps {
  className?: string;
}

export const SsoCompleteLayout = ({ className }: SsoCompleteLayoutProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const { isLandscape } = useScreenOrientation();
  const api = useApi();
  const { t, i18n } = useTranslation("auth");
  const authStore = useAuthStore();
  const resetAuthStore = useAuthStore((s) => s.reset);
  const draft = authStore.ssoDraft;
  const { industries } = useIndustries({ locale: i18n.language });
  const [ssoToken, setSsoToken] = React.useState<string | null>(null);
  const [recoveredPictureUrl, setRecoveredPictureUrl] = React.useState<
    string | undefined
  >(undefined);
  const [isHydrated, setIsHydrated] = React.useState(false);

  React.useEffect(() => {
    if (!draft) {
      router.replace("/auth/sign-in");
      return;
    }

    setSsoToken(draft.ssoToken);
    setRecoveredPictureUrl(draft.pictureUrl);

    authStore.setNested("signUpRequest.firstName", draft.firstName || "");
    authStore.setNested("signUpRequest.lastName", draft.lastName || "");
    authStore.setNested("signUpRequest.username", draft.username || "");
    authStore.setNested("signUpRequest.email", draft.email || "");
    authStore.setNested(
      "signUpRequest.extra.industries",
      Array.isArray(draft.extra?.industries) ? draft.extra.industries : [],
    );
    authStore.setNested("signUpRequest.pictureId", draft.pictureId);
    authStore.setNested("utilities.picture", draft.pictureUrl);
    authStore.setNested("utilities.acceptedTerms", !!draft.acceptedTerms);
    setIsHydrated(true);

    return () => {
      resetAuthStore();
    };
  }, [resetAuthStore]);

  // Cache edits to the persisted SSO draft store
  React.useEffect(() => {
    if (!isHydrated || !ssoToken || !authStore.ssoDraft) return;
    authStore.set("ssoDraft", {
      ...authStore.ssoDraft,
      firstName: authStore.signUpRequest.firstName,
      lastName: authStore.signUpRequest.lastName,
      username: authStore.signUpRequest.username,
      extra: {
        ...authStore.ssoDraft.extra,
        industries: authStore.signUpRequest.extra.industries,
      },
      pictureId: authStore.signUpRequest.pictureId,
      acceptedTerms: authStore.utilities.acceptedTerms,
      pictureUrl:
        typeof authStore.utilities.picture === "string"
          ? authStore.utilities.picture
          : recoveredPictureUrl,
    });
  }, [
    isHydrated,
    ssoToken,
    recoveredPictureUrl,
    authStore.signUpRequest.firstName,
    authStore.signUpRequest.lastName,
    authStore.signUpRequest.username,
    authStore.signUpRequest.extra,
    authStore.signUpRequest.pictureId,
    authStore.utilities.acceptedTerms,
    authStore.utilities.picture,
  ]);

  const {
    uploadFiles: uploadProfilePicture,
    isUploadPending: isProfilePictureUploadPending,
  } = useUploadMutation({
    onProgress: (progress: number) => {
      authStore.setNested("utilities.progress", progress);
    },
    onSuccess: (response: Upload[]) => {
      authStore.setNested("signUpRequest.pictureId", response?.[0]?.id);
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(
        error.response?.data?.message || t("auth.signUp.toasts.uploadError"),
        {},
      );
    },
  });

  const { usernameValidation, emailValidation } = useAuthValidation();

  const { onPickStart, onPickEnd } = useIsPickingPicture(
    isProfilePictureUploadPending,
  );

  const {
    signUpFormStructure,
    industriesFormStructure,
    profilePictureFieldset,
  } = useSignUpFormStructure({
    store: authStore,
    usernameValidation,
    emailValidation,
    industriesOptions: industries.map((industry) => ({
      label: industry.label,
      value: String(industry.id),
    })),
    uploadPicture: uploadProfilePicture,
    isProfilePictureUploadPending,
    onPickStart,
    onPickEnd,
    includeCredentials: false,
  });

  const { mutate: completeSsoSignUp, isPending: isCompletePending } =
    useMutation({
      mutationFn: async () => {
        if (!ssoToken) {
          throw new Error("Missing SSO session token");
        }
        return api.clientAuth.completeSsoSignUp({
          ssoToken,
          firstName: authStore.signUpRequest.firstName?.trim() || undefined,
          lastName: authStore.signUpRequest.lastName?.trim() || undefined,
          pictureId: authStore.signUpRequest.pictureId,
          industries: authStore.signUpRequest.extra.industries,
        });
      },
      onSuccess: () => {
        authStore.set("ssoDraft", null);
        toast.success(t("auth.signUp.toasts.success"));
        router.replace("/");
      },
      onError: (error: ServerErrorResponse) => {
        const message =
          error.response?.data?.message || t("auth.signUp.toasts.error");
        toast.error(message);
      },
    });

  const validateStep1 = () => {
    const fnError = validateFirstName(authStore.signUpRequest.firstName);
    const lnError = validateLastName(authStore.signUpRequest.lastName);
    const termsError = !authStore.utilities.acceptedTerms
      ? "auth.validation.signUp.termsRequired"
      : null;

    const errors: Record<string, string[]> = {};
    if (fnError) errors.firstName = [fnError];
    if (lnError) errors.lastName = [lnError];
    if (termsError) errors.terms = [termsError];

    authStore.set("signUpRequestErrors", errors);

    return !fnError && !lnError && !termsError;
  };

  const validateStep2 = () => {
    const error = validateIndustries(authStore.signUpRequest.extra.industries);
    if (error) {
      authStore.setNested("signUpRequestErrors.industries", [error]);
      return false;
    }
    authStore.setNested("signUpRequestErrors.industries", []);
    return true;
  };

  const step1Validation =
    !validateFirstName(authStore.signUpRequest.firstName) &&
    !validateLastName(authStore.signUpRequest.lastName) &&
    authStore.utilities.acceptedTerms;

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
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
        <View className={cn("flex-1", className)}>
          <Stepper
            classNames={{
              wrapper: "px-2",
              controlsWrapper: isLandscape ? "pb-2" : "pb-8",
            }}
            steps={[
              {
                title: t("auth.signUp.steps.identity.title"),
                description: t("auth.signUp.steps.identity.description"),
                component: (
                  <View key="step-0">
                    <FormBuilder structure={signUpFormStructure} />
                    <AcceptTerms
                      className="px-2 pt-2 pb-4"
                      checked={authStore.utilities.acceptedTerms}
                      onCheckedChange={(checked) => {
                        authStore.setNested("utilities.acceptedTerms", checked);
                        if (checked) {
                          authStore.setNested("signUpRequestErrors.terms", []);
                        }
                      }}
                      error={
                        authStore.signUpRequestErrors?.terms?.[0]
                          ? t(authStore.signUpRequestErrors.terms[0])
                          : undefined
                      }
                      required
                    />
                  </View>
                ),
                validation: step1Validation,
                onNext: () => validateStep1(),
              },
              {
                title: t("auth.signUp.steps.industries.title"),
                description: t("auth.signUp.steps.industries.description"),
                component: (
                  <FormBuilder
                    key="step-1"
                    structure={industriesFormStructure}
                  />
                ),
                validation: !!authStore.signUpRequest.extra.industries.length,
                onNext: () => validateStep2(),
              },
              {
                title: t("auth.signUp.steps.picture.title"),
                description: t("auth.signUp.steps.picture.description"),
                component: (
                  <FormBuilder
                    key="step-2"
                    structure={profilePictureFieldset}
                  />
                ),
                validation:
                  !!authStore.signUpRequest.pictureId || !!recoveredPictureUrl,
              },
            ]}
            closingActions={[
              {
                label: t("auth.signUp.actions.createAccount"),
                onPress: () => completeSsoSignUp(),
                disabled: isCompletePending || isProfilePictureUploadPending,
              },
            ]}
          />
        </View>
      </View>
    </StableSafeAreaView>
  );
};
