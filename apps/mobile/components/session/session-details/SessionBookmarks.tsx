import React from "react";
import { RefreshControl, View } from "react-native";
import { LegendList } from "@legendapp/list";
import { useTranslation } from "react-i18next";
import { cn, dateUtils } from "@softsurgery/lib";
import { Loader, NotFound } from "@softsurgery/mobile-components";
import { Text } from "@softsurgery/mobile-ui";
import type { MapSessionPayload, ResponseSessionDto } from "api-client";
import { useInfiniteUserBookmarks } from "api-client/hooks/content/users/useInfinteUserBookmarks";
import { BookmarkCard } from "../../activities/BookmarkCard";
import { BookmarkSkeleton } from "../../activities/skeletons/BookmarkSkeleton";

interface SessionBookmarksProps {
  session: ResponseSessionDto<MapSessionPayload>;
  className?: string;
}

const BOOKMARK_JOIN = ["bookmark", "bookmark.industries"];

export const SessionBookmarks = ({
  session,
  className,
}: SessionBookmarksProps) => {
  const { t } = useTranslation("activities");
  const {
    bookmarks,
    isBookmarksPending,
    refetchBookmarks,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  } = useInfiniteUserBookmarks({
    join: BOOKMARK_JOIN,
  });

  const sessionBookmarks = React.useMemo(() => {
    const start = dateUtils.toDateOrNull(
      session.started ?? session.plannedStart ?? session.createdAt,
    );
    const end = dateUtils.toDateOrNull(session.ended ?? session.plannedEnd);

    if (!start) return bookmarks;

    const startMs = start.getTime();
    const endMs = end ? end.getTime() : Date.now();

    return bookmarks.filter((item) => {
      const created = dateUtils.toDateOrNull(item.createdAt);
      if (!created) return false;
      const createdMs = created.getTime();
      return createdMs >= startMs && createdMs <= endMs;
    });
  }, [
    bookmarks,
    session.started,
    session.plannedStart,
    session.createdAt,
    session.ended,
    session.plannedEnd,
  ]);

  if (isBookmarksPending) {
    return <BookmarkSkeleton count={3} />;
  }

  return (
    <View className={cn("flex-1", className)}>
      <LegendList
        style={{ flex: 1, paddingBlock: 12 }}
        data={sessionBookmarks}
        renderItem={({ item }) => (
          <BookmarkCard
            className="mx-4 mb-2"
            user={item.bookmark}
            onRemoved={() => {
              void refetchBookmarks();
            }}
          />
        )}
        recycleItems={true}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            void fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetchBookmarks();
            }}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 0,
          paddingBottom: 24,
          flexGrow: 1,
        }}
        ListEmptyComponent={() => (
          <View className="flex flex-col flex-1 justify-center items-center px-6">
            <NotFound message={t("activities.sessionDetails.bookmarks.empty")} />
          </View>
        )}
        ListFooterComponent={
          sessionBookmarks.length === 0 ? null : (
            <View className="items-center mb-8">
              {isFetchingNextPage ? (
                <Loader size="small" className="flex items-center h-fit" />
              ) : !hasNextPage ? (
                <View className="flex flex-row items-center justify-center p-4">
                  <Text variant="p" className="text-muted-foreground">
                    {t("activities.bookmarks.caughtUp")}
                  </Text>
                </View>
              ) : null}
            </View>
          )
        }
      />
    </View>
  );
};
