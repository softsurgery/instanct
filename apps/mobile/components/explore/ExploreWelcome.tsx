import React from "react";
import { cn, dateUtils } from "@softsurgery/lib";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ChevronRight, Power } from "lucide-react-native";
import { Icon, Separator, Text } from "@softsurgery/mobile-ui";
import { SlideToAction } from "@softsurgery/mobile-components";
import { SessionRow } from "../session/SessionRow";
import { SessionRowSkeleton } from "../session/skeletons/SessionRowSkeleton";
import {
  useMeasuredListLimit,
  useScreenOrientation,
} from "@softsurgery/mobile-hooks";
import { identifyUserAvatar, useCurrentUser } from "@softsurgery/um";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { useSessionStatistics } from "api-client/hooks/content/sessions/useSessionStatistics";
import { SessionType } from "api-client";
import { useObjectives } from "api-client/hooks";
import { useInfiniteUserSessions } from "api-client/hooks/content/sessions/useInfiniteUserSessions";

const DEFAULT_SESSION_ROW_HEIGHT = 70;
const CONTENT_TOP_PADDING = 24; // pt-6
const CONTENT_BOTTOM_PADDING = 96; // pb-24
const SECTION_GAP = 32; // gap-8
const HISTORY_HEADER_GAP = 12; // gap-3
const MAX_RECENT_SESSIONS = 10;

interface ExploreWelcomeProps {
  className?: string;
}

export const ExploreWelcome = ({ className }: ExploreWelcomeProps) => {
  const { t, i18n } = useTranslation("explore");
  const { isLandscape } = useScreenOrientation();
  const {
    limit: visibleSessionsCount,
    onContainerLayout,
    getSectionLayout,
    onItemLayout,
  } = useMeasuredListLimit({
    extraSpacing:
      CONTENT_TOP_PADDING +
      CONTENT_BOTTOM_PADDING +
      SECTION_GAP +
      HISTORY_HEADER_GAP,
    defaultItemHeight: DEFAULT_SESSION_ROW_HEIGHT,
    initialCount: 3,
    minItems: 1,
    maxItems: MAX_RECENT_SESSIONS,
  });
  const { currentUser } = useCurrentUser();
  const { objectives } = useObjectives({ locale: i18n.language });

  const objectivesById = React.useMemo(
    () => new Map(objectives.map((o) => [String(o.id), o.label])),
    [objectives],
  );

  const { sessions, isSessionsPending, refetchSessions, isRefetching } =
    useInfiniteUserSessions({
      sessionType: SessionType.MAP_SESSION,
    });

  const {
    statistics,
    isStatisticsPending,
    refetchStatistics,
    isRefetching: isStatisticsRefetching,
  } = useSessionStatistics({
    sessionType: SessionType.MAP_SESSION,
  });

  const hours = React.useMemo(
    () => dateUtils.formatHours(statistics.totalDurationMs),
    [statistics.totalDurationMs],
  );

  const recentSessions = React.useMemo(
    () => sessions.slice(0, visibleSessionsCount),
    [sessions, visibleSessionsCount],
  );

  const firstName = currentUser?.firstName?.trim();

  const avatarIds = React.useMemo(
    () => [currentUser?.pictureId],
    [currentUser?.pictureId],
  );
  const avatarFallbacks = React.useMemo(
    () => [identifyUserAvatar(currentUser)],
    [currentUser],
  );
  const { jsxArray: avatarImages } = useRNServerImages({
    ids: avatarIds,
    fallbacks: avatarFallbacks,
    className: "rounded-full border border-border",
    imageOptions: { width: 56, height: 56 },
  });

  return (
    <View className={cn("flex-1", className)} onLayout={onContainerLayout}>
      <ScrollView
        bounces={false}
        className="flex-1"
        contentContainerClassName={cn(
          "px-5 pt-6 pb-24 gap-8",
          isLandscape && "max-w-3xl self-center w-full",
        )}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || isStatisticsRefetching}
            onRefresh={() => {
              void refetchSessions();
              void refetchStatistics();
            }}
          />
        }
      >
        <View className="gap-8" onLayout={getSectionLayout("top")}>
          {/* Welcome & User Profile Picture */}
          <View className="flex-row items-center gap-4">
            <View className="h-14 w-14 overflow-hidden rounded-full">
              {avatarImages[0]}
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-2xl font-bold leading-tight">
                {firstName
                  ? t("session.welcome.greeting", { name: firstName })
                  : t("session.welcome.greetingGeneric")}
              </Text>
              <Text className="text-sm text-muted-foreground leading-5">
                {t("session.welcome.subtitle")}
              </Text>
            </View>
          </View>

          <View className={cn(isLandscape && "self-center w-full")}>
            <SlideToAction
              icon={Power}
              label={t("session.welcome.slideToStart")}
              onComplete={() => router.push("/main/explore/session-starter")}
            />
          </View>

          {/* Statistics */}
          <View className="gap-4">
            <Text className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("session.welcome.stats.title")}
            </Text>
            <View className="flex-row items-center">
              <View className="flex-1 items-center gap-1">
                <Text className="text-3xl font-bold text-foreground">
                  {isStatisticsPending ? "–" : statistics.total}
                </Text>
                <Text className="text-xs font-medium text-muted-foreground text-center">
                  {t("session.welcome.stats.sessions")}
                </Text>
              </View>

              <View className="h-10 w-px bg-border" />

              <View className="flex-1 items-center gap-1">
                <Text className="text-3xl font-bold text-foreground">
                  {isStatisticsPending ? "–" : statistics.completed}
                </Text>
                <Text className="text-xs font-medium text-muted-foreground text-center">
                  {t("session.welcome.stats.completed")}
                </Text>
              </View>

              <View className="h-10 w-px bg-border" />

              <View className="flex-1 items-center gap-1">
                <Text className="text-3xl font-bold text-foreground">
                  {isStatisticsPending ? "–" : hours}
                </Text>
                <Text className="text-xs font-medium text-muted-foreground text-center">
                  {t("session.welcome.stats.hours")}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Session History */}
        <View className="gap-3">
          <View
            className="flex-row items-center justify-between"
            onLayout={getSectionLayout("historyHeader")}
          >
            <Text className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("session.welcome.history.title")}
            </Text>
            {sessions.length > 0 && (
              <Pressable
                onPress={() => router.push("/main/sessions")}
                className="flex-row items-center gap-0.5 py-1 active:opacity-70"
              >
                <Text className="text-sm font-medium text-primary">
                  {t("session.welcome.history.viewAll")}
                </Text>
                <Icon as={ChevronRight} size={16} className="text-primary" />
              </Pressable>
            )}
          </View>

          {isSessionsPending ? (
            <SessionRowSkeleton count={Math.min(visibleSessionsCount, 5)} />
          ) : recentSessions.length === 0 ? (
            <View className="py-8 items-center gap-3">
              <Image
                source={require("~/assets/images/session-list-icon.png")}
                contentFit="cover"
                style={{ width: 64, height: 64, borderRadius: 16 }}
              />
              <Text className="text-sm text-muted-foreground text-center leading-5">
                {t("session.welcome.history.empty")}
              </Text>
            </View>
          ) : (
            <View>
              {recentSessions.map((item, index) => (
                <View
                  key={item.id.toString()}
                  onLayout={index === 0 ? onItemLayout : undefined}
                >
                  <SessionRow session={item} objectivesById={objectivesById} />
                  {index < recentSessions.length - 1 && <Separator />}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};
