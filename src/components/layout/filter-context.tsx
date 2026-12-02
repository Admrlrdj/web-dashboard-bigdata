"use client";

import * as React from "react";
import {
  ALL_SUBREDDITS,
  YEAR_MAX_BOUND,
  YEAR_MIN_BOUND,
} from "@/lib/format";
import type { SubredditKey } from "@/lib/types";

interface GlobalFilterContextValue {
  subreddits: SubredditKey[];
  yearMin: number;
  yearMax: number;
  isDefault: boolean;
  explorerQuery: string;
  commandOpen: boolean;
  presentationMode: boolean;
  qaOpen: boolean;
  toggleSubreddit: (sub: SubredditKey) => void;
  setSubreddits: (subs: SubredditKey[]) => void;
  setYearRange: (min: number, max: number) => void;
  setExplorerQuery: (q: string) => void;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setPresentationMode: React.Dispatch<React.SetStateAction<boolean>>;
  setQaOpen: React.Dispatch<React.SetStateAction<boolean>>;
  resetFilters: () => void;
}

const GlobalFilterContext =
  React.createContext<GlobalFilterContextValue | null>(null);

export function GlobalFilterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [subreddits, setSubredditsState] =
    React.useState<SubredditKey[]>(ALL_SUBREDDITS);
  const [yearMin, setYearMin] = React.useState<number>(YEAR_MIN_BOUND);
  const [yearMax, setYearMax] = React.useState<number>(YEAR_MAX_BOUND);
  const [explorerQuery, setExplorerQuery] = React.useState<string>("");
  const [commandOpen, setCommandOpen] = React.useState<boolean>(false);
  const [presentationMode, setPresentationMode] = React.useState<boolean>(false);
  const [qaOpen, setQaOpen] = React.useState<boolean>(false);

  const toggleSubreddit = React.useCallback((sub: SubredditKey) => {
    setSubredditsState((prev) => {
      if (prev.includes(sub)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== sub);
      }
      return ALL_SUBREDDITS.filter((item) => item === sub || prev.includes(item));
    });
  }, []);

  const setSubreddits = React.useCallback((subs: SubredditKey[]) => {
    if (subs.length === 0) return;
    setSubredditsState(ALL_SUBREDDITS.filter((item) => subs.includes(item)));
  }, []);

  const setYearRange = React.useCallback((min: number, max: number) => {
    const safeMin = Math.max(YEAR_MIN_BOUND, Math.min(min, YEAR_MAX_BOUND));
    const safeMax = Math.max(YEAR_MIN_BOUND, Math.min(max, YEAR_MAX_BOUND));
    if (safeMin <= safeMax) {
      setYearMin(safeMin);
      setYearMax(safeMax);
    } else {
      setYearMin(safeMax);
      setYearMax(safeMin);
    }
  }, []);

  const resetFilters = React.useCallback(() => {
    setSubredditsState(ALL_SUBREDDITS);
    setYearMin(YEAR_MIN_BOUND);
    setYearMax(YEAR_MAX_BOUND);
  }, []);

  const isDefault =
    subreddits.length === ALL_SUBREDDITS.length &&
    yearMin === YEAR_MIN_BOUND &&
    yearMax === YEAR_MAX_BOUND;

  const value = React.useMemo(
    () => ({
      subreddits,
      yearMin,
      yearMax,
      isDefault,
      explorerQuery,
      commandOpen,
      presentationMode,
      qaOpen,
      toggleSubreddit,
      setSubreddits,
      setYearRange,
      setExplorerQuery,
      setCommandOpen,
      setPresentationMode,
      setQaOpen,
      resetFilters,
    }),
    [
      subreddits,
      yearMin,
      yearMax,
      isDefault,
      explorerQuery,
      commandOpen,
      presentationMode,
      qaOpen,
      toggleSubreddit,
      setSubreddits,
      setYearRange,
      resetFilters,
    ]
  );

  return (
    <GlobalFilterContext.Provider value={value}>
      {children}
    </GlobalFilterContext.Provider>
  );
}

export function useGlobalFilters() {
  const ctx = React.useContext(GlobalFilterContext);
  if (!ctx) {
    throw new Error("useGlobalFilters must be used inside GlobalFilterProvider");
  }
  return ctx;
}
