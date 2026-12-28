import React from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { format } from "date-fns";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bookmark,
  ChevronRight,
  Clock,
  Flag,
  Play,
} from "lucide-react-native";
import { Text, Icon } from "@softsurgery/mobile-ui";
import { Loader, LocationMap } from "@softsurgery/mobile-components";
import { cn, dateUtils, getDateFnsLocale } from "@softsurgery/lib";
import { identifyUser, identifyUserAvatar } from "@softsurgery/um";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import {
  useColorPalette,
  useScreenOrientation,
} from "@softsurgery/mobile-hooks";
import {
  RequestStatus,
  SessionTimelineEventKind,
  type MapSessionPayload,
  type ResponseSessionDto,
  type ResponseSessionTimelineEntryDto,
  type ResponseUserDto,
} from "api-client";
import { useObjectives, useSessionTimeline } from "api-client/hooks";

interface SessionDetailsContentProps {
  session: ResponseSessionDto<MapSessionPayload>;
}

const SectionHeading = ({ title }: { title: string }) => (
  <Text className="text-base font-semibold text-muted-foreground">{title}</Text>
);

const NODE_SIZE = 60;

const REQUEST_STATUS_COLOR_MAP: Record<string, string> = {
  [RequestStatus.Sent]: "#fbbf24",
  [RequestStatus.Accepted]: "#34d399",
  [RequestStatus.Rejected]: "#f87171",
  [RequestStatus.Cancelled]: "#f87171",
};

const TimelineUserAvatar = ({
  user,
  badgeColor,
  badgeIcon,
  fillIcon = false,
  iconSize = 16,
}: {
  user: ResponseUserDto;
  badgeColor: string;
  badgeIcon: React.ComponentProps<typeof Icon>["as"];
  fillIcon?: boolean;
  iconSize?: number;
}) => {
  const ids = React.useMemo(() => [user.pictureId], [user.pictureId]);
  const fallbacks = React.useMemo(() => [identifyUserAvatar(user)], [user]);

  const { jsxArray } = useRNServerImages({
    ids,
    fallbacks,
    className: "rounded-full border border-border",
    imageOptions: { width: NODE_SIZE, height: NODE_SIZE },
  });

  return (
    <View className="relative h-[60px] w-[60px]">
      {jsxArray[0]}
      <View
        className="absolute -bottom-0.5 -right-0.5 h-6 w-6 items-center justify-center rounded-full border-2 border-card"
        style={{ backgroundColor: badgeColor }}
      >
        <Icon
          as={badgeIcon}
          size={iconSize}
          color="#ffffff"
          fill={fillIcon ? "#ffffff" : "none"}
        />
      </View>
    </View>
  );
};

export const SessionDetailsContent = ({
  session,
}: SessionDetailsContentProps) => {
  const { t, i18n } = useTranslation("activities");
  const { palette } = useColorPalette();
  const { isLandscape } = useScreenOrientation();
  const layout = useWindowDimensions();
  const { objectives } = useObjectives({
    locale: i18n.language,
  });

  const { timeline, isTimelinePending } = useSessionTimeline(session.id);

  const dateLocale = React.useMemo(
    () => getDateFnsLocale(i18n.language),
    [i18n.language],
  );

  const payloadObjectiveIds = React.useMemo(
    () => (session.payload?.objectives ?? []).map(String),
    [session.payload?.objectives],
  );

  const objectivesById = React.useMemo(
    () => new Map(objectives.map((o) => [String(o.id), o.label])),
    [objectives],
  );

  const selectedObjectives = React.useMemo(
    () =>
      payloadObjectiveIds
        .map((id) => ({ id, label: objectivesById.get(id) }))
        .filter((item): item is { id: string; label: string } =>
          Boolean(item.label),
        ),
    [payloadObjectiveIds, objectivesById],
  );

  const startDate = React.useMemo(
    () => dateUtils.toDateOrNull(session.started ?? session.plannedStart),
    [session.started, session.plannedStart],
  );
  const endDate = React.useMemo(
    () => dateUtils.toDateOrNull(session.ended ?? session.plannedEnd),
    [session.ended, session.plannedEnd],
  );
  const duration = React.useMemo(
    () => dateUtils.formatDuration(startDate, endDate),
    [startDate, endDate],
  );

  const hasLocationInfo = Boolean(
    session.title || (session.latitude != null && session.longitude != null),
  );

  const displayLocation =
    session.title ||
    (session.latitude != null && session.longitude != null
      ? `${Number(session.latitude).toFixed(4)}, ${Number(session.longitude).toFixed(4)}`
      : null);

  const getEntryVisuals = (entry: ResponseSessionTimelineEntryDto) => {
    switch (entry.kind) {
      case SessionTimelineEventKind.START:
        return {
          icon: Play,
          dotBg: "bg-green-500/15",
          iconClass: "text-green-600 dark:text-green-400",
          badgeColor: "#22c55e",
          fillIcon: false,
          badgeIconSize: 16,
          label: t("activities.sessionDetails.timeline.started"),
        };
      case SessionTimelineEventKind.END:
        return {
          icon: Flag,
          dotBg: "bg-destructive/15",
          iconClass: "text-destructive",
          badgeColor: "#ef4444",
          fillIcon: false,
          badgeIconSize: 16,
          label: t("activities.sessionDetails.timeline.ended"),
        };
      case SessionTimelineEventKind.SCHEDULED_END:
        return {
          icon: Clock,
          dotBg: "bg-muted",
          iconClass: "text-muted-foreground",
          badgeColor: "#94a3b8",
          fillIcon: false,
          badgeIconSize: 16,
          label: t("activities.sessionDetails.timeline.scheduledEnd"),
        };
      case SessionTimelineEventKind.INCOMING_REQUEST:
        return {
          icon: ArrowDownLeft,
          dotBg: "bg-sky-500/15",
          iconClass: "text-sky-600 dark:text-sky-400",
          badgeColor:
            REQUEST_STATUS_COLOR_MAP[entry.request?.status ?? ""] ?? "#94a3b8",
          fillIcon: false,
          badgeIconSize: 16,
          label: t("activities.sessionDetails.timeline.incoming"),
        };
      case SessionTimelineEventKind.OUTGOING_REQUEST:
        return {
          icon: ArrowUpRight,
          dotBg: "bg-primary/15",
          iconClass: "text-primary",
          badgeColor:
            REQUEST_STATUS_COLOR_MAP[entry.request?.status ?? ""] ?? "#94a3b8",
          fillIcon: false,
          badgeIconSize: 16,
          label: t("activities.sessionDetails.timeline.outgoing"),
        };
      case SessionTimelineEventKind.BOOKMARK:
        return {
          icon: Bookmark,
          dotBg: "bg-primary/15",
          iconClass: "text-primary",
          badgeColor: palette.primary,
          fillIcon: true,
          badgeIconSize: 12,
          label: t("activities.sessionDetails.timeline.bookmarked"),
        };
    }
  };

  const handleEntryPress = (entry: ResponseSessionTimelineEntryDto) => {
    if (
      (entry.kind === SessionTimelineEventKind.INCOMING_REQUEST ||
        entry.kind === SessionTimelineEventKind.OUTGOING_REQUEST) &&
      entry.request
    ) {
      const isIncoming =
        entry.kind === SessionTimelineEventKind.INCOMING_REQUEST;
      router.push({
        pathname: "/main/request/answer",
        params: {
          id: entry.request.id,
          isIncoming: isIncoming ? "1" : "0",
          hasLocation: entry.request.location ? "1" : "0",
        },
      });
    } else if (
      entry.kind === SessionTimelineEventKind.BOOKMARK &&
      entry.user?.id
    ) {
      router.push({
        pathname: "/main/profile/inspect-profile",
        params: { id: entry.user.id },
      });
    }
  };

  const getEntrySubtitle = (
    entry: ResponseSessionTimelineEntryDto,
  ): string | null => {
    if (entry.user) {
      return identifyUser(entry.user) || null;
    }
    if (entry.kind === SessionTimelineEventKind.START && duration) {
      return duration;
    }
    return null;
  };

  const activityCount = timeline.filter(
    (e) =>
      e.kind === SessionTimelineEventKind.INCOMING_REQUEST ||
      e.kind === SessionTimelineEventKind.OUTGOING_REQUEST ||
      e.kind === SessionTimelineEventKind.BOOKMARK,
  ).length;

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pt-3 pb-10 gap-6"
      showsVerticalScrollIndicator={false}
    >
      {/* Time Window */}
      {(startDate || endDate) && (
        <View className="gap-2.5">
          <SectionHeading
            title={t("activities.sessionDetails.scheduledWindow")}
          />
          <View className="flex-col gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted-foreground">
                {t("activities.sessionDetails.starts")}
              </Text>
              <Text className="text-sm font-semibold text-foreground">
                {startDate
                  ? format(startDate, "EEE, MMM d · HH:mm", {
                      locale: dateLocale,
                    })
                  : t("activities.sessionDetails.notSet")}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted-foreground">
                {t("activities.sessionDetails.ends")}
              </Text>
              <Text className="text-sm font-semibold text-foreground">
                {endDate
                  ? format(endDate, "EEE, MMM d · HH:mm", {
                      locale: dateLocale,
                    })
                  : t("activities.sessionDetails.notSet")}
              </Text>
            </View>

            {duration && (
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-muted-foreground">
                  {t("activities.sessionDetails.duration")}
                </Text>
                <Text className="text-sm font-semibold text-foreground">
                  {duration}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Location */}
      {hasLocationInfo && (
        <View className="gap-3">
          <SectionHeading title={t("activities.sessionDetails.location")} />
          <LocationMap
            latitude={session.latitude}
            longitude={session.longitude}
            location={displayLocation}
            title={session.title ?? undefined}
            className="rounded-xl overflow-hidden"
            style={{
              height: isLandscape ? 180 : Math.round(layout.height * 0.28),
            }}
            initialDelta={{ latitudeDelta: 0.01, longitudeDelta: 0.01 }}
            scrollEnabled={false}
            zoomEnabled={false}
            showLocationPill={true}
            showFullscreenToggle={true}
            fallbackText={
              displayLocation || t("activities.sessionDetails.location")
            }
          />
        </View>
      )}

      {/* Objectives */}
      {selectedObjectives.length > 0 && (
        <View className="gap-2.5">
          <SectionHeading
            title={t("activities.sessionDetails.objectives.title")}
          />
          <View className="flex-row flex-wrap gap-1.5">
            {selectedObjectives.map(({ id, label }) => (
              <View key={id} className="rounded-full bg-primary/75 px-3 py-1">
                <Text className="text-base text-white">{label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Vertical Session Log */}
      <View className="gap-3">
        <SectionHeading title={t("activities.sessionDetails.timeline.title")} />

        {isTimelinePending ? (
          <View className="py-8 items-center justify-center">
            <Loader size="small" />
          </View>
        ) : (
          <View>
            {timeline.map((entry, index) => {
              const visuals = getEntryVisuals(entry);
              const isLast = index === timeline.length - 1;
              const entryDate = dateUtils.toDateOrNull(entry.timestamp);
              const isInteractive =
                ((entry.kind === SessionTimelineEventKind.INCOMING_REQUEST ||
                  entry.kind === SessionTimelineEventKind.OUTGOING_REQUEST) &&
                  Boolean(entry.request)) ||
                (entry.kind === SessionTimelineEventKind.BOOKMARK &&
                  Boolean(entry.user?.id));
              const subtitle = getEntrySubtitle(entry);

              return (
                <View key={entry.id} className="flex-row">
                  {/* Rail + node */}
                  <View className="items-center w-[60px] mr-3.5">
                    {entry.user ? (
                      <TimelineUserAvatar
                        user={entry.user}
                        badgeColor={visuals.badgeColor}
                        badgeIcon={visuals.icon}
                        fillIcon={visuals.fillIcon}
                        iconSize={visuals.badgeIconSize}
                      />
                    ) : entry.kind === SessionTimelineEventKind.START ? (
                      <Image
                        source={require("~/assets/images/session-start-icon.png")}
                        contentFit="cover"
                        style={{
                          width: NODE_SIZE,
                          height: NODE_SIZE,
                          borderRadius: NODE_SIZE / 2,
                        }}
                      />
                    ) : entry.kind === SessionTimelineEventKind.END ||
                      entry.kind === SessionTimelineEventKind.SCHEDULED_END ? (
                      <Image
                        source={require("~/assets/images/session-end-icon.png")}
                        contentFit="cover"
                        style={{
                          width: NODE_SIZE,
                          height: NODE_SIZE,
                          borderRadius: NODE_SIZE / 2,
                        }}
                      />
                    ) : (
                      <View
                        className={cn(
                          "h-[60px] w-[60px] rounded-full items-center justify-center border border-border",
                          visuals.dotBg,
                        )}
                      >
                        <Icon
                          as={visuals.icon}
                          size={22}
                          className={visuals.iconClass}
                        />
                      </View>
                    )}
                    {!isLast && (
                      <View className="flex-1 w-px bg-border my-1.5 min-h-6" />
                    )}
                  </View>

                  {/* Content */}
                  <Pressable
                    disabled={!isInteractive}
                    onPress={() => handleEntryPress(entry)}
                    className={cn(
                      "flex-1 pb-6 justify-center",
                      isInteractive && "active:opacity-60",
                    )}
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1">
                        <Text
                          className="text-base font-semibold text-foreground"
                          numberOfLines={1}
                        >
                          {entry.user
                            ? identifyUser(entry.user)
                            : visuals.label}
                        </Text>
                        <View className="flex-row items-center gap-2 mt-0.5">
                          <Text
                            className="text-[13px] text-muted-foreground"
                            numberOfLines={1}
                          >
                            {entry.user ? visuals.label : subtitle}
                          </Text>
                          {entryDate && (
                            <Text className="text-xs text-muted-foreground">
                              · {format(entryDate, "HH:mm")}
                            </Text>
                          )}
                        </View>
                      </View>
                      {isInteractive && (
                        <Icon
                          as={ChevronRight}
                          size={20}
                          color={palette.foreground}
                        />
                      )}
                    </View>
                  </Pressable>
                </View>
              );
            })}

            {activityCount === 0 && (
              <Text className="text-xs text-muted-foreground italic mt-1">
                {t("activities.sessionDetails.timeline.empty")}
              </Text>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
};
