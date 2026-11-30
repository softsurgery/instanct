import AsyncStorage from "@react-native-async-storage/async-storage";
import { initPersistStores } from "@softsurgery/hooks/stores";

void initPersistStores(AsyncStorage, { preferenceVersion: 1 });
