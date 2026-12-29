import React from "react";
import { cn } from "@softsurgery/lib";
import { View } from "react-native";
import { Text, Button } from "@softsurgery/mobile-ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { useSessionStore } from "@/stores/useSessionStore";
import { toast } from "sonner-native";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { router } from "expo-router";
import { useObjectives } from "api-client/hooks";
import { useSessionManagementFormStructure } from "./useSessionManagementFormStructure";
import {
  mapToSelectOptions,
  FormBuilder,
} from "@softsurgery/mobile-form-builder";
import { updateSessionSchema } from "@/types/validations/session.validation";
import { objectUtils } from "@softsurgery/lib";
import {
  StableSafeAreaView,
  ApplicationHeader,
  StableKeyboardAwareScrollView,
  Loader,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { useApi, useLayoutConfig, useLoader } from "@softsurgery/contexts";
import { useActiveSessions } from "api-client/hooks/content/sessions/useActiveSessions";
import { ActionSheetRef } from "react-native-actions-sheet";
import { EndSessionActionSheet } from "../EndSessionActionSheet";

import { useTranslation } from "react-i18next";
interface SessionManagePortalProps {
  className?: string;
}

export const SessionManagePortal = ({
  className,
}: SessionManagePortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { setLoading } = useLoader();
  const { t, i18n } = useTranslation("explore");
  const { mapSession, refetchSessions, isSessionsPending } =
    useActiveSessions();
  const endSessionSheetRef = React.useRef<ActionSheetRef>(null);
  const [currentSessionId, setCurrentSessionId] = React.useState<number | null>(
    null,
  );

  const queryClient = useQueryClient();
  const isKeyboardVisible = useKeyboardVisible();
  const sessionStore = useSessionStore();
  const setSessionStore = useSessionStore((s) => s.set);
  const resetSessionStore = useSessionStore((s) => s.reset);

  React.useEffect(() => {
    if (mapSession) {
      setSessionStore("updateDto", {
        payload: mapSession.payload,
        plannedEnd: mapSession.plannedEnd
          ? new Date(mapSession.plannedEnd)
          : new Date(),
      });
    }
    return () => {
      resetSessionStore();
    };
  }, [mapSession, setSessionStore, resetSessionStore]);

  const { mutate: endSession, isPending: isEndingSessionPending } = useMutation(
    {
      mutationFn: async () => api.session.end(mapSession?.id!),
      onMutate: () => {
        setLoading(true);
      },
      onSettled: () => {
        setLoading(false);
      },
      onSuccess: (data) => {
        toast.success("Session ended successfully!", {});
        queryClient.invalidateQueries({
          queryKey: ["sessions"],
        });
        queryClient.invalidateQueries({
          queryKey: ["active-sessions"],
        });
        queryClient.invalidateQueries({
          queryKey: ["session-statistics"],
        });
        refetchSessions();
        router.replace(`/main/(tabs)`);
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(error.response?.data?.message || "An error occurred", {});
      },
    },
  );

  // session start mutation
  const { mutate: updateSession, isPending: isUpdatingSession } = useMutation({
    mutationFn: async () =>
      api.session.update(mapSession?.id!, sessionStore.updateDto),
    onMutate: () => {
      setLoading(true);
    },
    onSettled: () => {
      setLoading(false);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["active-sessions"],
      });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      queryClient.invalidateQueries({ queryKey: ["session-statistics"] });
      toast.success("Session updated successfully!", {
        description: "Your session has been successfully updated.",
      });
      router.replace(`/main/(tabs)`);
      sessionStore.reset();
    },
    onError: (error: ServerErrorResponse) => {
      toast.error("Failed to update session", {
        description:
          error.message || "An error occurred while updating the session.",
      });
    },
  });

  React.useEffect(() => {
    return () => {
      setLoading(false);
    };
  }, [setLoading]);

  const { objectives, isObjectivesSubTypePending } = useObjectives({
    locale: i18n.language,
  });

  const { structure } = useSessionManagementFormStructure({
    store: sessionStore,
    objectives: mapToSelectOptions({
      data: objectives,
      labelKey: "label",
      valueKey: "id",
    }),
    isPending: isUpdatingSession || isObjectivesSubTypePending,
  });

  // const isEndDateNextDay = React.useMemo(() => {
  //   const { plannedStart, plannedEnd } = sessionStore.createDto;

  //   if (!plannedStart || !plannedEnd) return false;

  //   const start = new Date(plannedStart);
  //   const end = new Date(plannedEnd);

  //   return end < start;
  // }, [sessionStore.createDto]);

  const handleSessionEdit = () => {
    const result = updateSessionSchema.safeParse(sessionStore.updateDto);
    if (!result.success) {
      sessionStore.set("errors", objectUtils.zodErrorsToNested(result.error));
    } else {
      updateSession();
    }
  };

  const onEndSessionPress = (sessionId: number) => {
    setCurrentSessionId(sessionId);
    endSessionSheetRef.current?.show();
  };

  const onCancelPress = () => {
    endSessionSheetRef.current?.hide();
    setCurrentSessionId(null);
  };
  const onConfirmEndSession = () => {
    if (!currentSessionId) {
      return;
    }
    endSession();
  };
  const isPending = isEndingSessionPending || isUpdatingSession;

  return (
    <StableSafeAreaView
      classNames={safeAreaClassNames}
      className={cn(className)}
    >
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("session.manage.title")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      {isSessionsPending || isObjectivesSubTypePending ? (
        <Loader className="flex flex-1 justify-center items-center rounded-b-xl" />
      ) : (
        <>
          <StableKeyboardAwareScrollView className="flex-1 rounded-b-xl">
            <View className="p-4">
              <Text className="text-sm text-muted-foreground leading-relaxed">
                {t("session.manage.description")}
              </Text>
            </View>
            <FormBuilder structure={structure} className="px-2" />
            {/* {isEndDateNextDay && sessionStore.createDto && (
          <View className="mx-4 mt-4 p-4 rounded-lg bg-destructive/25">
            <Text className="text-sm">
              Votre session se terminera le jour suivant car l&apos;heure de fin
              est antérieure à l&apos;heure de début.
            </Text>
          </View>
        )} */}
          </StableKeyboardAwareScrollView>
          {!isKeyboardVisible && (
            <BottomButtonWrapper orientation="horizontal">
              <Button
                variant="destructive-outline"
                className="min-h-11 py-2.5 rounded-xl flex-1 min-w-[140px]"
                onPress={() => {
                  onEndSessionPress(mapSession?.id!);
                }}
                disabled={isPending}
              >
                <Text
                  className="text-base font-semibold"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t("session.manage.actions.endSession")}
                </Text>
              </Button>
              <Button
                className="min-h-11 py-2.5 rounded-xl flex-1 min-w-[140px]"
                onPress={() => handleSessionEdit()}
                disabled={isPending}
              >
                <Text
                  className="text-base font-semibold"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t("session.manage.actions.confirm")}
                </Text>
              </Button>
            </BottomButtonWrapper>
          )}
        </>
      )}
      <EndSessionActionSheet
        ref={endSessionSheetRef}
        onConfirm={onConfirmEndSession}
        onClose={onCancelPress}
        isPending={isEndingSessionPending}
      />
    </StableSafeAreaView>
  );
};
