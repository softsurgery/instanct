import React from "react";
import { useQuery } from "@tanstack/react-query";
import type { AppVersionPolicyDto } from "../../../types/configuration";
import { useApi } from "@softsurgery/contexts";
import { useVersionPersistStore } from "../../stores/useVersionPersistStore";
import { getAppVersionInfo } from "@softsurgery/mobile-lib";
import { isVersionOutdated } from "@softsurgery/lib";

export interface UseApplicationVersionCheckReturn {
  isChecking: boolean;
  hasConfirmedMandatoryUpdate: boolean;
  installedVersion: string;
  requiredMinVersion: string | null;
  storeUrl: string | null;
  refetchPolicy: () => Promise<void>;
}

export function useApplicationVersionCheck(): UseApplicationVersionCheckReturn {
  const api = useApi();
  const isReady = useVersionPersistStore((s) => s.isReady);
  const hasConfirmedMandatoryUpdate = useVersionPersistStore(
    (s) => s.hasConfirmedMandatoryUpdate,
  );
  const confirmedMinVersion = useVersionPersistStore(
    (s) => s.confirmedMinVersion,
  );
  const confirmedStoreUrl = useVersionPersistStore((s) => s.confirmedStoreUrl);

  const { installedVersion, platform } = React.useMemo(
    () => getAppVersionInfo(),
    [],
  );

  const hasBootstrappedColdLaunch = React.useRef(false);

  // Cold launch bootstrap: evaluate local state (promotes pending updates, recovers updated apps)
  React.useEffect(() => {
    if (isReady && !hasBootstrappedColdLaunch.current) {
      useVersionPersistStore.getState().bootstrapColdLaunch(installedVersion);
    }
  }, [isReady, installedVersion]);

  const {
    data: policy,
    dataUpdatedAt,
    isFetched,
    refetch,
  } = useQuery({
    queryKey: ["app-version-policy"],
    queryFn: async () => {
      try {
        const response = await api.appVersion.getPolicy();
        return response;
      } catch {
        // Network outage or API failure: do not invent a lockout
        return null;
      }
    },
    staleTime: 1000 * 60 * 15, // 15 minutes
    retry: 2,
    enabled: isReady,
  });

  const evaluatePolicy = React.useCallback(
    (nextPolicy: AppVersionPolicyDto | null | undefined) => {
      if (!nextPolicy) return;

      const store = useVersionPersistStore.getState();
      store.setCachedPolicy(nextPolicy);

      const platformPolicy =
        platform === "ios"
          ? nextPolicy.ios
          : platform === "android"
            ? nextPolicy.android
            : null;

      if (!platformPolicy || !platformPolicy.minVersion) {
        store.clearMandatoryUpdate();
        return;
      }

      const { minVersion, storeUrl } = platformPolicy;
      if (isVersionOutdated(installedVersion, minVersion)) {
        store.confirmMandatoryUpdate(minVersion, storeUrl);
      } else {
        store.clearMandatoryUpdate();
      }
    },
    [installedVersion, platform],
  );

  // Evaluate policy on initial fetch and whenever the query is invalidated/refetched
  React.useEffect(() => {
    if (!isReady || !isFetched) return;

    hasBootstrappedColdLaunch.current = true;
    evaluatePolicy(policy);
  }, [policy, dataUpdatedAt, isFetched, isReady, evaluatePolicy]);

  const handleManualRefetch = React.useCallback(async () => {
    const result = await refetch();
    evaluatePolicy(result.data);
  }, [refetch, evaluatePolicy]);

  const isChecking =
    !isReady || (!hasBootstrappedColdLaunch.current && !isFetched);

  return {
    isChecking,
    hasConfirmedMandatoryUpdate,
    installedVersion,
    requiredMinVersion: confirmedMinVersion,
    storeUrl: confirmedStoreUrl,
    refetchPolicy: handleManualRefetch,
  };
}
