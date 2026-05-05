import { createContext, useContext, ReactNode } from "react";
import { trpc } from "@/lib/trpc";

interface QuarterContextValue {
  activeQuarter: string;
  isLoading: boolean;
}

const QuarterContext = createContext<QuarterContextValue>({
  activeQuarter: "Q2 2026",
  isLoading: false,
});

export function QuarterProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = trpc.settings.getActiveQuarter.useQuery(undefined, {
    staleTime: 30_000,
  });

  return (
    <QuarterContext.Provider
      value={{
        activeQuarter: data?.quarter ?? "Q2 2026",
        isLoading,
      }}
    >
      {children}
    </QuarterContext.Provider>
  );
}

export function useActiveQuarter() {
  return useContext(QuarterContext);
}
