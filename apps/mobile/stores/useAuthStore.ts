import {
  type AuthStore,
  getTypedAuthStore,
} from "@softsurgery/auth/mobile";

export type AppAuthExtra = {
  industries: number[];
};

export type AppAuthStore = AuthStore<AppAuthExtra>;

export const useAuthStore = getTypedAuthStore<AppAuthExtra>({
  industries: [],
});
