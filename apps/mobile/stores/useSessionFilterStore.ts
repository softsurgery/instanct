import { create } from "zustand";
import type { DateRange } from "@softsurgery/lib";

export interface SessionFilterValues {
  dateRange: DateRange;
}

export interface SessionFilterStore {
  dto: SessionFilterValues;
  filters: SessionFilterValues;
  setDraftDateRange: (dateRange: DateRange) => void;
  apply: () => void;
  resetDto: () => void;
  reset: () => void;
}

function createEmptyFilters(): SessionFilterValues {
  return {
    dateRange: { from: null, to: null },
  };
}

export const useSessionFilterStore = create<SessionFilterStore>((set) => ({
  dto: createEmptyFilters(),
  filters: createEmptyFilters(),
  setDraftDateRange: (dateRange) =>
    set((state) => ({
      dto: {
        ...state.dto,
        dateRange,
      },
    })),
  apply: () =>
    set((state) => {
      const { from, to } = state.dto.dateRange;
      const dateRange =
        from && to && from.getTime() > to.getTime()
          ? { from: to, to: from }
          : state.dto.dateRange;
      return {
        filters: {
          ...state.dto,
          dateRange,
        },
      };
    }),
  resetDto: () =>
    set((state) => ({
      dto: {
        ...state.filters,
        dateRange: { ...state.filters.dateRange },
      },
    })),
  reset: () =>
    set({
      dto: createEmptyFilters(),
      filters: createEmptyFilters(),
    }),
}));
