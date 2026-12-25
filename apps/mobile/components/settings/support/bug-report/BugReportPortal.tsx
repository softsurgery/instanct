import React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react-native";
import { useApi } from "@softsurgery/contexts";
import { Button, Text, Icon } from "@softsurgery/mobile-ui";
import { View } from "react-native";
import { useBugReportFormStructure } from "./useBugReportFormStructure";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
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
import { createBugSchema } from "@/types/validations/system-reports.validation";
import { useReportBugStore } from "@/stores/useReportBugStore";
import {
  useCurrentDeviceFingerprint,
  useKeyboardVisible,
} from "@softsurgery/mobile-hooks";
import { toast } from "sonner-native";
import { CreateBugDto, ResponseUserDeviceDto } from "api-client";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import * as Haptics from "expo-haptics";
import { device as deviceUtils } from "@softsurgery/mobile-lib";
import { useLayoutConfig } from "@softsurgery/contexts";

interface BugReportPortalProps {
  className?: string;
}

export const BugReportPortal = ({ className }: BugReportPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { t } = useTranslation("settings");
  const isKeyboardVisible = useKeyboardVisible();
  const bugStore = useReportBugStore();
  const resetBugStore = useReportBugStore((s) => s.reset);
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
      resetBugStore();
    };
  }, [resetBugStore]);

  const { bugFormStructure } = useBugReportFormStructure({ store: bugStore });

  const { mutate: reportBug, isPending: isReportBugPending } = useMutation({
    mutationFn: async (payload: CreateBugDto) =>
      api.admin.bugReport.create(payload),
    onSuccess: () => {
      toast.success("Bug reported successfully", {
        description: "Your bug report has been successfully submitted.",
      });
      router.back();
      bugStore.reset();
    },
    onError: (error: ServerErrorResponse) => {
      toast.error("Oops! Failed to submit bug report", {
        description:
          error.response?.data?.message ||
          "An error occurred while submitting your bug report.",
      });
    },
  });

  const handleSubmit = () => {
    const payload: CreateBugDto = {
      ...bugStore.createDto,
      deviceId: currentDevice?.id,
    };
    const result = createBugSchema.safeParse(payload);
    if (!result.success) {
      bugStore.set("errors", result.error.flatten().fieldErrors);
    } else {
      reportBug(payload);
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
        title={t("settings.support.screens.report-bug.forms.title")}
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
            {t("settings.support.screens.report-bug.forms.description")}
          </Text>
        </View>
        <FormBuilder structure={bugFormStructure} className="px-2" />
      </StableKeyboardAwareScrollView>
      {!isKeyboardVisible && (
        <BottomButtonWrapper>
          <Button
            size="sm"
            className="rounded-xl"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleSubmit();
            }}
            disabled={isReportBugPending}
          >
            {isReportBugPending ? (
              <React.Fragment>
                <Icon
                  as={Loader2}
                  size={18}
                  className="text-primary-foreground animate-spin"
                />
                <Text className="text-primary-foreground text-md font-bold">
                  {t(
                    "settings.support.screens.report-bug.forms.actions.submit-bug-pending",
                  )}
                </Text>
              </React.Fragment>
            ) : (
              <Text className="text-md font-bold">
                {t(
                  "settings.support.screens.report-bug.forms.actions.submit-bug",
                )}
              </Text>
            )}
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
