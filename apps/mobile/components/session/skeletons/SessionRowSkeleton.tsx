import React from "react";
import { View } from "react-native";
import { Separator, Skeleton } from "@softsurgery/mobile-ui";
import { cn } from "@softsurgery/lib";

interface SessionRowSkeletonProps {
  count?: number;
  className?: string;
  showDividers?: boolean;
  horizontalPaddingClassName?: string;
}

export const SessionRowSkeleton = ({
  count = 6,
  className,
  showDividers = true,
  horizontalPaddingClassName,
}: SessionRowSkeletonProps) => {
  return (
    <View className={className}>
      {Array.from({ length: count }).map((_, index) => {
        const isLast = index === count - 1;
        return (
          <React.Fragment key={index}>
            <View
              className={cn(
                "py-3.5 flex-row items-center justify-between",
                horizontalPaddingClassName,
              )}
            >
              <View className="flex-row items-center gap-3 flex-1">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <View className="flex-1 gap-1.5">
                  <Skeleton className="h-4 w-28 rounded" />
                  <View className="flex-row items-center gap-2">
                    <Skeleton className="h-3 w-24 rounded" />
                    <Skeleton className="h-3 w-16 rounded" />
                  </View>
                </View>
              </View>
              <Skeleton className="h-4 w-4 rounded" />
            </View>
            {showDividers && !isLast && (
              <Separator
                className={horizontalPaddingClassName ? "mx-4" : undefined}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};
