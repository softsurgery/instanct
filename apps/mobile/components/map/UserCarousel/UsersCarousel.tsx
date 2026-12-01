import { cn } from "@softsurgery/lib";
import { NearbyUser } from "@/types";
import React from "react";
import { FlatList } from "react-native";
import { UserCarouselEntry } from "./UserCarouselEntry";

interface UsersCarouselProps {
  className?: string;
  users: NearbyUser[];
  onUserPress?: (user: any) => void;
}

export const UsersCarousel = ({
  className,
  users,
  onUserPress,
}: UsersCarouselProps) => {
  const renderItem = React.useCallback(
    ({ item, index }: { item: NearbyUser; index: number }) => (
      <UserCarouselEntry
        className={cn(
          "mx-1 my-auto",
          index === 0 && "ml-3",
          index === users.length - 1 && "mr-3",
        )}
        userId={item.userId}
        onPress={onUserPress}
      />
    ),
    [users.length, onUserPress],
  );

  const keyExtractor = React.useCallback((item: NearbyUser) => item.userId, []);

  return (
    <FlatList
      className={cn(className)}
      data={users}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      horizontal
      showsHorizontalScrollIndicator={false}
      initialNumToRender={8}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews
    />
  );
};
