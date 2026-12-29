import React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useApi, useLayoutConfig, useLoader } from "@softsurgery/contexts";
import { View } from "react-native";
import { Text, Button } from "@softsurgery/mobile-ui";
import { createFeedbackSchema } from "~/types/validations/system-reports.validation";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useSendFeedbackFormStructure } from "./useSendFeedbackFormStructure";
import { cn } from "@softsurgery/lib";
import {
  StableKeyboardAwareScrollView,
  StableSafeAreaView,
  ApplicationHeader,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSendFeedbackStore } from "@/stores/useFeedbackStore";
import {
  useCurrentDeviceFingerprint,
  useKeyboardVisible,
} from "@softsurgery/mobile-hooks";
import { ResponseUserDeviceDto, CreateFeedbackDto } from "api-client";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { toast } from "sonner-native";
import { device as deviceUtils, triggerHaptic } from "@softsurgery/mobile-lib";

interface SendFeedbackPortalProps {
  className?: string;
}

export const SendFeedbackPortal = ({ className }: SendFeedbackPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { setLoading } = useLoader();
  const { t } = useTranslation("settings");
  const isKeyboardVisible = useKeyboardVisible();
  const sendFeedbackStore = useSendFeedbackStore();
  const resetSendFeedbackStore = useSendFeedbackStore((s) => s.reset);
  const currentFingerprint = useCurrentDeviceFingerprint();

  const { data: devices = [] } = useQuery<ResponseUserDeviceDto[]>({
    queryKey: ["user-devices"],
    queryFn: async () => api.userDevices.getAll(),
  });

  const currentDevice = React.useMemo(
    () => deviceUtils.common.getCurrent(devices, currentFingerprint),
    [devices, currentFingerprint],
  );

  React.useEffect(() => {
    return () => {
      resetSendFeedbackStore();
    };
  }, [resetSendFeedbackStore]);

  const { feedbackFormStructure } = useSendFeedbackFormStructure({
    store: sendFeedbackStore,
  });

  const { mutate: sendFeedback, isPending: isSendFeedbackPending } =
    useMutation({
      mutationFn: async (payload: CreateFeedbackDto) =>
        api.admin.feedback.create(payload),
      onMutate: () => {
        setLoading(true);
      },
      onSettled: () => {
        setLoading(false);
      },
      onSuccess: () => {
        toast.success("Feedback submitted successfully", {
          description: "Your feedback has been successfully submitted.",
        });
        router.back();
        sendFeedbackStore.reset();
      },
      onError: (error: ServerErrorResponse) => {
        toast.error("Oops! Failed to submit feedback", {
          description:
            error.response?.data?.message ||
            "An error occurred while submitting your feedback.",
        });
      },
    });

  React.useEffect(() => {
    return () => {
      setLoading(false);
    };
  }, [setLoading]);

  const handleSubmit = () => {
    const payload: CreateFeedbackDto = {
      ...sendFeedbackStore.createDto,
      deviceId: currentDevice?.id,
    };
    const result = createFeedbackSchema.safeParse(payload);
    if (!result.success) {
      sendFeedbackStore.set("errors", result.error.flatten().fieldErrors);
    } else {
      sendFeedback(payload);
    }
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
        title={t("settings.support.screens.send-feedback.title")}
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
            {t("settings.support.screens.send-feedback.description")}
          </Text>
        </View>
        <FormBuilder structure={feedbackFormStructure} className="px-2" />
      </StableKeyboardAwareScrollView>
      {!isKeyboardVisible && (
        <BottomButtonWrapper>
          <Button
            size="sm"
            className="rounded-xl"
            onPress={() => {
              triggerHaptic();
              handleSubmit();
            }}
            disabled={isSendFeedbackPending}
          >
            <Text className="text-md font-bold">
              {t(
                "settings.support.screens.send-feedback.forms.actions.submit-feedback",
              )}
            </Text>
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
