import React from "react";
import { useFocusEffect } from "expo-router";
import { Region } from "react-native-maps";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import type { MapRendererHandle } from "./MapRenderer";

interface UseMapSnapshotOptions {
  enabled: boolean;
}

export const useMapSnapshot = ({ enabled }: UseMapSnapshotOptions) => {
  const mapRendererRef = React.useRef<MapRendererHandle>(null);
  const [shouldMountMap, setShouldMountMap] = React.useState(true);
  const [snapshotUri, setSnapshotUri] = React.useState<string | null>(null);
  const hasSnapshotRef = React.useRef(false);
  const lastRegionRef = React.useRef<Region | undefined>(undefined);
  const focusTokenRef = React.useRef(0);
  const fadeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapshotOpacity = useSharedValue(0);
  const snapshotAnimatedStyle = useAnimatedStyle(() => ({
    opacity: snapshotOpacity.value,
  }));

  const clearFadeTimer = React.useCallback(() => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const captureSnapshot = React.useCallback(async () => {
    const uri = await mapRendererRef.current?.takeSnapshot();
    if (uri) {
      hasSnapshotRef.current = true;
      setSnapshotUri(uri);
    }
    return uri ?? null;
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      ++focusTokenRef.current;
      clearFadeTimer();
      setShouldMountMap(true);

      return () => {
        const blurToken = ++focusTokenRef.current;
        clearFadeTimer();

        const unmountWithSnapshot = async () => {
          const uri = await Promise.race([
            captureSnapshot(),
            new Promise<null>((resolve) =>
              setTimeout(() => resolve(null), 250),
            ),
          ]);
          if (focusTokenRef.current !== blurToken) return;
          if (uri || hasSnapshotRef.current) {
            snapshotOpacity.value = 1;
          }
          requestAnimationFrame(() => {
            if (focusTokenRef.current !== blurToken) return;
            setShouldMountMap(false);
          });
        };

        void unmountWithSnapshot();
      };
    }, [captureSnapshot, clearFadeTimer, snapshotOpacity]),
  );

  const handleMapReady = React.useCallback(() => {
    const token = focusTokenRef.current;
    clearFadeTimer();
    fadeTimerRef.current = setTimeout(() => {
      if (focusTokenRef.current !== token) return;
      snapshotOpacity.value = withTiming(0, { duration: 250 });
    }, 150);
  }, [clearFadeTimer, snapshotOpacity]);

  const handleRegionChangeComplete = React.useCallback((region: Region) => {
    lastRegionRef.current = region;
  }, []);

  React.useEffect(() => {
    if (!enabled) {
      hasSnapshotRef.current = false;
      setSnapshotUri(null);
      snapshotOpacity.value = 0;
      lastRegionRef.current = undefined;
    }
  }, [enabled, snapshotOpacity]);

  return {
    mapRendererRef,
    shouldMountMap,
    snapshotUri,
    snapshotAnimatedStyle,
    initialRegion: lastRegionRef.current,
    handleMapReady,
    handleRegionChangeComplete,
  };
};
