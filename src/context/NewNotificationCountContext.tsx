import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { fetchNewNotificationCount } from "@/lib/api-user";

const REFRESH_INTERVAL_MS = 60_000;

type NewNotificationCount = { newCount: number; refreshNewCount: () => void; clearNewCount: () => void };

const NewNotificationCountContext = createContext<NewNotificationCount>({ newCount: 0, refreshNewCount: () => {}, clearNewCount: () => {} });

export function NewNotificationCountProvider({ children }: { children: ReactNode }) {
  const accessToken = useAuth().accessToken!;
  const [newCount, setNewCount] = useState(0);
  const latestRefreshId = useRef(0);

  const refreshNewCount = useCallback(() => {
    const refreshId = ++latestRefreshId.current;
    fetchNewNotificationCount(accessToken)
      .then(({ new_count: latestCount }) => {
        if (refreshId === latestRefreshId.current) setNewCount(latestCount);
      })
      .catch((error: unknown) => console.warn("新着の通知の数を読み込めませんでした。", error));
  }, [accessToken]);

  const clearNewCount = useCallback(() => {
    latestRefreshId.current++;
    setNewCount(0);
  }, []);

  useEffect(() => {
    const refreshWhileShown = () => {
      if (AppState.currentState === "active") refreshNewCount();
    };
    refreshNewCount();
    const refreshTimer = setInterval(refreshWhileShown, REFRESH_INTERVAL_MS);
    const appStateSubscription = AppState.addEventListener("change", refreshWhileShown);
    return () => {
      clearInterval(refreshTimer);
      appStateSubscription.remove();
    };
  }, [refreshNewCount]);

  const contextValue = useMemo(() => ({ newCount, refreshNewCount, clearNewCount }), [newCount, refreshNewCount, clearNewCount]);
  return <NewNotificationCountContext.Provider value={contextValue}>{children}</NewNotificationCountContext.Provider>;
}

export const useNewNotificationCount = () => useContext(NewNotificationCountContext);
