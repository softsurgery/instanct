import { create } from "zustand";
import {
  CreateExperienceDto,
  ResponseExperienceDto,
  UpdateExperienceDto,
} from "api-client";
import { objectUtils } from "@softsurgery/lib";

interface ExperienceStoreData {
  response?: ResponseExperienceDto;
  createDto: CreateExperienceDto;
  updateDto: UpdateExperienceDto;
  present: boolean;
  createDtoErrors: Record<string, string[]>;
  updateDtoErrors: Record<string, string[]>;
}

const initialState: ExperienceStoreData = {
  response: undefined,
  createDto: {
    title: "",
    company: "",
    startDate: undefined,
    endDate: undefined,
    description: "",
    location: "",
    locationType: undefined,
    workType: undefined,
  },
  updateDto: {
    title: "",
    company: "",
    startDate: undefined,
    endDate: undefined,
    description: "",
    location: "",
    locationType: undefined,
    workType: undefined,
  },
  present: false,
  createDtoErrors: {},
  updateDtoErrors: {},
};

export interface ExperienceStore extends ExperienceStoreData {
  set: <T>(name: keyof ExperienceStoreData, value: T) => void;
  setNested: <T>(path: string, value: T) => void;
  reset: () => void;
}

export const useExperienceStore = create<ExperienceStore>((set) => ({
  ...initialState,
  set: (name, value) => {
    set((state) => ({
      ...state,
      [name]: value,
    }));
  },
  setNested: (path, value) => {
    const [rootKey, ...restPath] = path.split(".");
    const nestedPath = restPath.join(".");
    set((state) => {
      const updatedRoot = objectUtils.setDeepValue(
        { ...(state[rootKey as keyof ExperienceStoreData] as object) },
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
    set({ ...initialState });
  },
}));
