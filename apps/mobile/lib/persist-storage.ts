import AsyncStorage from "@react-native-async-storage/async-storage";
import { initPersistStores } from "@softsurgery/hooks/stores";
import { configureVersionPersistStore } from "@softsurgery/mobile-hooks";
import { setDeviceFingerprintStorageKey } from "@softsurgery/mobile-lib";

setDeviceFingerprintStorageKey("instanct_device_fingerprint");
configureVersionPersistStore({ storageKey: "instanct-version-policy-storage" });

void initPersistStores(AsyncStorage, { preferenceVersion: 1 });
