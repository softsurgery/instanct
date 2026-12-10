import { objectUtils } from "@softsurgery/lib";
import { type UploadFileInput } from "@softsurgery/storage-consumer";
import { RequestSpecializedClientSignUpDto } from "api-client";
import type { PendingSsoProfile, RequestClientSignInDto } from "@softsurgery/x-materials";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface SsoPendingDraft extends PendingSsoProfile {
  pictureId?: number;
  industries: number[];
  acceptedTerms: boolean;
}

interface AuthData {
  signInRequest: RequestClientSignInDto;
  signUpRequest: RequestSpecializedClientSignUpDto;
  utilities: {
    confirmPassword: string;
    picture?: string | UploadFileInput;
    progress: number;
    acceptedTerms: boolean;
  };
  ssoDraft: SsoPendingDraft | null;
  signUpRequestErrors: Record<string, string[]>;
  signInRequestErrors: Record<string, string[]>;
}

export interface AuthStore extends AuthData {
  set: <K extends keyof AuthData>(name: K, value: AuthData[K]) => void;
  setNested: <T>(path: string, value: T) => void;
  reset: () => void;
  resetErrors: () => void;
}

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const getStorage = () => {
  try {
    const asyncStorage = require("@react-native-async-storage/async-storage");
    return asyncStorage.default || asyncStorage;
  } catch {
    return memoryStorage;
  }
};

const initialState: AuthData = {
  signInRequest: {
    email: "",
    password: "",
  },
  signUpRequest: {
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    password: "",
    industries: [],
    pictureId: undefined,
  },
  utilities: {
    confirmPassword: "",
    picture: undefined,
    progress: 0,
    acceptedTerms: false,
  },
  ssoDraft: null,
  signInRequestErrors: {},
  signUpRequestErrors: {},
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      set: (name, value) => {
        set((state) => ({
          ...state,
          [name]: value,
        }));
      },
      setNested: (path: string, value: unknown) => {
        if (!path.includes(".")) {
          set((state) => ({
            ...state,
            [path]: value,
          }));
          return;
        }

        const [rootKey, ...restPath] = path.split(".");
        const nestedPath = restPath.join(".");

        set((state) => {
          const rootValue = state[rootKey as keyof AuthData];
          if (typeof rootValue !== "object" || rootValue === null) {
            throw new Error(`Cannot set nested path on non-object: ${rootKey}`);
          }

          const updatedRoot = objectUtils.setDeepValue(
            { ...(rootValue as object) },
            nestedPath,
            value,
          );

          return {
            ...state,
            [rootKey]: updatedRoot,
          };
        });
      },
      reset: () => {
        set((state) => ({
          ...initialState,
          ssoDraft: state.ssoDraft,
        }));
      },
      resetErrors: () => {
        set((state) => ({
          ...state,
          signUpRequestErrors: {},
          signInRequestErrors: {},
        }));
      },
    }),
    {
      name: "auth-sso-draft",
      storage: createJSONStorage(getStorage),
      partialize: (state) => ({ ssoDraft: state.ssoDraft }),
    },
  ),
);
