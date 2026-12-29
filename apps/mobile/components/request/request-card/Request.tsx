import React from "react";
import { useApi, useLayoutConfig, useLoader } from "@softsurgery/contexts";
import { useIdentifiedUser } from "@softsurgery/um";
import {
  AppHeaderBack,
  ApplicationHeader,
  BottomButtonWrapper,
  DestructiveActionSheet,
  SeeMoreText,
  StableSafeAreaView,
  StableScrollView,
} from "@softsurgery/mobile-components";
import { Button, Icon, Text, Textarea } from "@softsurgery/mobile-ui";
import { cn, dateUtils } from "@softsurgery/lib";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, XCircle, type LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { type ActionSheetRef } from "react-native-actions-sheet";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { identifyUser, identifyUserAvatar } from "@softsurgery/um";
import { RequestEvent, RequestStatus } from "api-client";
import { refreshLiveGeolocationUsers } from "api-client/hooks/geolocation";
import { toast } from "sonner-native";
import { RequestLocationSection } from "../RequestLocationSection";
import { RequestSkeleton } from "./RequestSkeleton";
import { RequestBanner } from "./RequestBanner";

interface RequestProps {
  id: string;
  isIncoming?: boolean;
  hasLocation?: boolean;
  className?: string;
}

interface ActionConfig {
  key: string;
  label: string;
  onPress: () => void;
  variant?: "default" | "destructive-outline";
  icon?: LucideIcon;
  disabled?: boolean;
}

interface CancelSheetConfig {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  requiresReason: boolean;
  event: RequestEvent;
}

export const Request = ({
  id,
  className,
  isIncoming,
  hasLocation,
}: RequestProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { setLoading } = useLoader();
  const { t } = useTranslation("activities");
  const queryClient = useQueryClient();

  const cancelSheetRef = React.useRef<ActionSheetRef>(null);
  const [cancelConfig, setCancelConfig] =
    React.useState<CancelSheetConfig | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");

  const { data: request, isPending: isRequestPending } = useQuery({
    queryKey: ["request", id],
    queryFn: () =>
      api.request.findOneById(
        id,
        ["session", "session.user", "receivers"].join(","),
      ),
  });

  const displayUserId = isIncoming
    ? request?.session?.user?.id
    : request?.receivers?.[0]?.id;

  const { mutate: updateStatus, isPending: isUpdating } = useMutation({
    mutationFn: ({ event, reason }: { event: RequestEvent; reason?: string }) =>
      api.request.updateStatus(Number(id), event, reason),
    onMutate: () => {
      setLoading(true);
    },
    onSettled: () => {
      setLoading(false);
    },
    onSuccess: (_data, { event }) => {
      cancelSheetRef.current?.hide();
      setCancelReason("");
      ["request", "requests", "incoming-requests", "outgoing-requests"].forEach(
        (key) => queryClient.invalidateQueries({ queryKey: [key] }),
      );
      if (event === RequestEvent.Accept) {
        refreshLiveGeolocationUsers();
      }
      toast.success(
        event === RequestEvent.Accept
          ? t("activities.incomming.request.toasts.accepted")
          : event === RequestEvent.Cancel
            ? t("activities.request.toasts.cancelled")
            : t("activities.incomming.request.toasts.rejected"),
      );
    },
    onError: () => {
      toast.error(t("activities.request.toasts.error"));
    },
  });

  React.useEffect(() => {
    return () => {
      setLoading(false);
    };
  }, [setLoading]);

  const openCancelSheet = React.useCallback(
    (prefix: string, event: RequestEvent, requiresReason = true) => {
      setCancelReason("");
      setCancelConfig({
        title: t(`${prefix}.title`),
        message: t(`${prefix}.message`),
        confirmLabel: t(`${prefix}.confirm`),
        cancelLabel: t(`${prefix}.cancel`),
        requiresReason,
        event,
      });
      cancelSheetRef.current?.show();
    },
    [t],
  );

  const closeCancelSheet = React.useCallback(() => {
    setCancelReason("");
    cancelSheetRef.current?.hide();
  }, []);

  const { user, isUserPending } = useIdentifiedUser({ id: displayUserId! });
  const fallback = React.useMemo(() => identifyUserAvatar(user), [user]);

  const { jsxArray: profilePictures } = useRNServerImages({
    ids: [user?.pictureId],
    fallbacks: [fallback],
    className: "h-12 w-12 rounded-full",
    wrapperClassName:
      "h-12 w-12 rounded-full border border-border bg-background shadow-sm",
    imageOptions: { width: 48, height: 48 },
  });

  const isPending = isRequestPending || isUserPending;

  const startDate = dateUtils.toDateOrNull(
    request?.time || request?.session?.plannedStart,
  );
  const endDate = dateUtils.toDateOrNull(request?.session?.plannedEnd);

  const isArchived = React.useMemo(() => {
    if (!request?.session) return false;
    if (request.session.ended) return true;
    return endDate ? endDate.getTime() <= Date.now() : false;
  }, [request?.session, endDate]);

  const actions = React.useMemo<ActionConfig[]>(() => {
    if (!request || isPending || isArchived) return [];

    const cancelAction = (
      key: string,
      labelKey: string,
      sheetPrefix: string,
      event: RequestEvent,
      requiresReason: boolean,
      icon?: LucideIcon,
    ): ActionConfig => ({
      key,
      label: t(labelKey),
      onPress: () => openCancelSheet(sheetPrefix, event, requiresReason),
      variant: "destructive-outline",
      icon,
      disabled: isUpdating,
    });

    const statusActionsMap: Record<RequestStatus, ActionConfig[]> = {
      [RequestStatus.Accepted]: [
        cancelAction(
          "cancelMeeting",
          "activities.request.actions.cancelMeeting",
          "activities.request.actionSheet.cancelMeeting",
          RequestEvent.Cancel,
          true,
        ),
      ],
      [RequestStatus.Cancelled]: [],
      [RequestStatus.Rejected]: [],
      [RequestStatus.Expired]: [],
      [RequestStatus.Sent]: isIncoming
        ? [
            {
              key: "accept",
              label: t("activities.incomming.request.actions.accept"),
              onPress: () => updateStatus({ event: RequestEvent.Accept }),
              variant: "default",
              icon: CheckCheck,
              disabled: isUpdating,
            },
            cancelAction(
              "reject",
              "activities.incomming.request.actions.reject",
              "activities.incomming.request.actionSheet.reject",
              RequestEvent.Reject,
              false,
              XCircle,
            ),
          ]
        : [
            cancelAction(
              "cancelRequest",
              "activities.request.actions.cancelRequest",
              "activities.outgoing.request.actionSheet.cancel",
              RequestEvent.Cancel,
              true,
            ),
          ],
    };

    return statusActionsMap[request.status ?? RequestStatus.Sent] ?? [];
  }, [
    request,
    isPending,
    isArchived,
    isIncoming,
    isUpdating,
    t,
    openCancelSheet,
    updateStatus,
  ]);

  const isCancelDisabled =
    Boolean(cancelConfig?.requiresReason) && !cancelReason.trim();

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{ wrapper: applicationHeaderClassNames.wrapper }}
        title={t("activities.request.title")}
        titleVariant="large"
        reverse
        shortcuts={[{ key: "back", render: <AppHeaderBack /> }]}
      />

      <StableScrollView className="flex-1 rounded-b-xl">
        {isPending ? (
          <View className="p-4">
            <RequestSkeleton hasLocation={hasLocation} />
          </View>
        ) : (
          <View className="p-4 gap-6">
            {user && (
              <Pressable
                className="flex-row items-center justify-between gap-3 active:opacity-75 pt-2"
                onPress={() =>
                  router.push({
                    pathname: "/main/profile/inspect-profile",
                    params: { id: user.id },
                  })
                }
              >
                <View className="flex-row items-center gap-3 flex-1 min-w-0">
                  <View className="overflow-hidden rounded-full">
                    {profilePictures[0] ?? fallback}
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      className="text-base font-bold text-foreground"
                      numberOfLines={1}
                    >
                      {identifyUser(user)}
                    </Text>
                    <Text
                      className="text-xs text-muted-foreground mt-0.5"
                      numberOfLines={1}
                    >
                      {user.username ? `@${user.username}` : user.email}
                    </Text>
                  </View>
                </View>
              </Pressable>
            )}

            {/* Date and time */}
            <View className="gap-2.5">
              <Text className="text-base font-semibold text-muted-foreground">
                {t("activities.request.labels.dateTime")}
              </Text>
              {startDate ? (
                <View className="flex-col gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm text-muted-foreground">
                      {t("activities.sessionDetails.starts")}
                    </Text>
                    <Text className="text-sm font-semibold text-foreground">
                      {dateUtils.toLongDateString(startDate)} ·{" "}
                      {dateUtils.toTimeOnly(startDate)}
                    </Text>
                  </View>
                  {endDate && (
                    <View className="flex-row items-center justify-between">
                      <Text className="text-sm text-muted-foreground">
                        {t("activities.sessionDetails.ends")}
                      </Text>
                      <Text className="text-sm font-semibold text-foreground">
                        {dateUtils.toLongDateString(endDate)} ·{" "}
                        {dateUtils.toTimeOnly(endDate)}
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <Text className="text-sm italic text-muted-foreground">
                  {t("activities.request.placeholders.dateTime")}
                </Text>
              )}
            </View>

            {/* Message */}
            {Boolean(request?.message) && (
              <View className="gap-2">
                <Text className="text-base font-semibold text-muted-foreground">
                  {t("activities.request.labels.message")}
                </Text>
                <SeeMoreText
                  numberOfLines={4}
                  textClassname="text-sm leading-5 text-foreground"
                >
                  {request!.message!}
                </SeeMoreText>
              </View>
            )}

            {/* Cancellation reason */}
            {(request?.status === RequestStatus.Cancelled ||
              request?.status === RequestStatus.Rejected) &&
              Boolean(request?.cancelReason) && (
                <View className="gap-2">
                  <Text className="text-base font-semibold text-destructive">
                    {t("activities.request.labels.cancelReason")}
                  </Text>
                  <SeeMoreText
                    numberOfLines={4}
                    textClassname="text-sm leading-5 text-foreground"
                  >
                    {request.cancelReason!}
                  </SeeMoreText>
                </View>
              )}

            {/* Location */}
            {Boolean(
              request?.location ||
              (request?.latitude != null && request?.longitude != null),
            ) && (
              <View className="gap-3">
                <Text className="text-base font-semibold text-muted-foreground">
                  {t("activities.sessionDetails.location")}
                </Text>
                <RequestLocationSection
                  location={request?.location}
                  latitude={request?.latitude}
                  longitude={request?.longitude}
                />
              </View>
            )}

            <RequestBanner
              status={request?.status}
              isIncoming={Boolean(isIncoming)}
            />
          </View>
        )}
      </StableScrollView>

      {!isPending && actions.length > 0 && (
        <BottomButtonWrapper
          orientation={actions.length > 1 ? "horizontal" : "vertical"}
        >
          {actions.map((action) => (
            <Button
              key={action.key}
              variant={action.variant ?? "default"}
              className={cn(
                "min-h-11 py-2.5 rounded-xl",
                actions.length > 1 && "flex-1 min-w-[130px]",
              )}
              onPress={action.onPress}
              disabled={action.disabled}
            >
              <View className="flex-row items-center justify-center gap-2">
                {action.icon && <Icon as={action.icon} size={18} />}
                <Text
                  className="text-base font-semibold"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {action.label}
                </Text>
              </View>
            </Button>
          ))}
        </BottomButtonWrapper>
      )}

      <DestructiveActionSheet
        ref={cancelSheetRef}
        renderTrigger={false}
        title={cancelConfig?.title}
        message={cancelConfig?.message}
        confirmLabel={cancelConfig?.confirmLabel}
        cancelLabel={cancelConfig?.cancelLabel}
        confirmIcon={XCircle}
        disabled={isCancelDisabled}
        customContentSide="bottom"
        customContent={
          cancelConfig?.requiresReason ? (
            <View className="w-full mt-3 pb-6 px-4">
              <Textarea
                value={cancelReason}
                onChangeText={setCancelReason}
                placeholder={t("activities.request.placeholders.cancelReason")}
                numberOfLines={3}
                maxLength={500}
              />
            </View>
          ) : undefined
        }
        onConfirm={() => {
          if (!cancelConfig) return;
          updateStatus({
            event: cancelConfig.event,
            reason: cancelReason.trim() || undefined,
          });
        }}
        onCancel={closeCancelSheet}
        onClose={closeCancelSheet}
        isPending={isUpdating}
      />
    </StableSafeAreaView>
  );
};
