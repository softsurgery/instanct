import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, type Query } from "@tanstack/react-query";
import { APP_CONFIG } from "@/constants/app-config";

export const shouldDehydrateQuery = (query: Query): boolean => {
  if (query.state.status !== "success") return false;
  const rootKey = query.queryKey[0];
  if (
    typeof rootKey === "string" &&
    APP_CONFIG.query.nonPersistedQueryKeys.has(rootKey)
  ) {
    return false;
  }
  return true;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: APP_CONFIG.query.staleTime,
      gcTime: APP_CONFIG.query.gcTime,
    },
  },
});

const safeAsyncStorage = {
  getItem: async (key: string) => {
    try {
      return await AsyncStorage.getItem(key);
    } catch (e) {
      console.warn("Failed to get cache, clearing it", e);
      try {
        await AsyncStorage.removeItem(key);
      } catch {}
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      // Limit to ~1.5MB to avoid Android CursorWindow crash (2MB limit)
      if (value.length > 1.5 * 1024 * 1024) {
        try {
          await AsyncStorage.removeItem(key);
        } catch {}
        return;
      }
      await AsyncStorage.setItem(key, value);
    } catch (e) {
      console.warn("Failed to set cache", e);
    }
  },
  removeItem: async (key: string) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn("Failed to remove cache", e);
    }
  },
};

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: safeAsyncStorage,
  key: "REACT_QUERY_CACHE",
  throttleTime: 1000,
});
