import { initPersistStores, noopPersistStorage } from "@softsurgery/hooks/stores";
import { configureWebDevice } from "@softsurgery/lib";

configureWebDevice({ storageKey: "instanct_web_device_id" });

void initPersistStores(
  typeof window !== "undefined" && typeof localStorage !== "undefined"
    ? localStorage
    : noopPersistStorage,
);
