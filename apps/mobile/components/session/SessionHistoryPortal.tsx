import React from "react";
import { View, Pressable, RefreshControl } from "react-native";
import { router } from "expo-router";
import { Settings } from "lucide-react-native";
import { LegendList } from "@legendapp/list";
import {
  StableSafeAreaView,
  ApplicationHeader,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { SessionRow } from "./SessionRow";
import {
  SessionFilterTabs,
  type SessionStatusTab,
} from "./SessionFilterTabs";
import { SessionRowSkeleton } from "./skeletons/SessionRowSkeleton";
import { dateUtils } from "@softsurgery/lib";
import { useSessionFilterStore } from "@/stores/useSessionFilterStore";
import { IconBadge, Text } from "@softsurgery/mobile-ui";
import { SessionType, type ResponseSessionDto } from "api-client";
import { SessionStatus } from "@softsurgery/x-materials";
import { useObjectives } from "api-client/hooks";
import { useInfiniteUserSessions } from "api-client/hooks/content/sessions/useInfiniteUserSessions";
import { SessionStarter } from "./SessionStarter";
import { useTranslation } from "react-i18next";
import { useLayoutConfig } from "@softsurgery/contexts";

interface SessionHistoryPortalProps {
  className?: string;
}

type SessionSectionKey = "active" | "today" | "earlier";

type SessionListItem =
  | {
      type: "header";
      key: SessionSectionKey;
      id: string;
    }
  | {
      type: "item";
      session: ResponseSessionDto;
      id: string;
    };

function buildSessionListItems(
  sessions: ResponseSessionDto[],
): SessionListItem[] {
  const todayKey = dateUtils.toDateOnly(new Date());
  const sections: Record<SessionSectionKey, ResponseSessionDto[]> = {
    active: [],
    today: [],
    earlier: [],
  };

  for (const session of sessions) {
    if (session.status === SessionStatus.ACTIVE) {
      sections.active.push(session);
      continue;
    }

    const refDate = dateUtils.toDateOrNull(
      session.plannedStart ?? session.createdAt,
    );
    if (refDate && dateUtils.toDateOnly(refDate) === todayKey) {
      sections.today.push(session);
    } else {
      sections.earlier.push(session);
    }
  }

  const items: SessionListItem[] = [];
  const order: SessionSectionKey[] = ["active", "today", "earlier"];

  for (const key of order) {
    const group = sections[key];
    if (group.length === 0) continue;

    items.push({
      type: "header",
      key,
      id: `header-${key}`,
    });

    for (const session of group) {
      items.push({
        type: "item",
        session,
        id: `item-${session.id}`,
      });
    }
  }

  return items;
}

export const SessionHistoryPortal = ({
  className,
}: SessionHistoryPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const { t } = useTranslation("common");
  const { t: tExplore, i18n } = useTranslation("explore");
  const { objectives } = useObjectives({ locale: i18n.language });
  const [statusTab, setStatusTab] = React.useState<SessionStatusTab>("all");
  const dateRange = useSessionFilterStore((s) => s.filters.dateRange);
  const hasDateFilter = Boolean(dateRange.from || dateRange.to);
  const hasActiveFilters = hasDateFilter || statusTab !== "all";
  const filterCount = hasDateFilter ? 1 : 0;

  const statuses = React.useMemo(
    () => (statusTab === "all" ? [] : [statusTab]),
    [statusTab],
  );

  const objectivesById = React.useMemo(
    () => new Map(objectives.map((o) => [String(o.id), o.label])),
    [objectives],
  );

  const {
    sessions,
    fetchNextPage,
    isSessionsPending,
    refetchSessions,
    isRefetching,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteUserSessions({
    sessionType: SessionType.MAP_SESSION,
    dateRange,
    statuses,
  });

  const listItems = React.useMemo(
    () => buildSessionListItems(sessions),
    [sessions],
  );

  const isPending = isSessionsPending || isFetchingNextPage;

  const renderItem = React.useCallback(
    ({ item }: { item: SessionListItem }) => {
      if (item.type === "header") {
        return (
          <View className="px-4 pt-3 pb-1">
            <Text className="text-base font-semibold text-foreground">
              {tExplore(`session.welcome.history.sections.${item.key}`)}
            </Text>
          </View>
        );
      }

      return (
        <SessionRow
          session={item.session}
          objectivesById={objectivesById}
          className="px-4"
        />
      );
    },
    [tExplore, objectivesById],
  );

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        titleVariant="large"
        title={t("screens.sessions")}
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      <View className="flex-1 rounded-b-xl">
        <LegendList
          style={{ flex: 1 }}
          data={listItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          recycleItems={true}
          maintainVisibleContentPosition
          onRefresh={() => {
            void refetchSessions();
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetchSessions();
              }}
            />
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={
            <View className="mt-4 flex-row items-center justify-between pr-4">
              <SessionFilterTabs value={statusTab} onChange={setStatusTab} />
              <Pressable
                onPress={() => router.push("/main/sessions/filters")}
                hitSlop={8}
                accessibilityLabel={tExplore(
                  "session.welcome.history.filter.trigger",
                )}
                className="p-2"
              >
                <IconBadge
                  as={Settings}
                  size={24}
                  className="text-foreground"
                  badgeText={filterCount > 0 ? String(filterCount) : undefined}
                />
              </Pressable>
            </View>
          }
          ListEmptyComponent={
            !isPending ? (
              hasActiveFilters ? (
                <View className="p-6 items-center">
                  <Text className="text-muted-foreground text-center">
                    {tExplore("session.welcome.history.filter.empty")}
                  </Text>
                </View>
              ) : (
                <SessionStarter className="px-4" />
              )
            ) : null
          }
          ListFooterComponent={
            <View className="items-center mb-8 px-4">
              {isPending ? (
                <SessionRowSkeleton
                  count={3}
                  showDividers={false}
                  className="w-full"
                />
              ) : hasNextPage || sessions.length === 0 ? null : (
                <View className="flex flex-row items-center justify-center gap-2 py-6">
                  <Text variant="p" className="text-muted-foreground">
                    {tExplore("session.welcome.history.allLoaded")}
                  </Text>
                </View>
              )}
            </View>
          }
        />
      </View>
    </StableSafeAreaView>
  );
};
