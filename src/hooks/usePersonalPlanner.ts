import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  blankPersonalState,
  loadLocalPersonalState,
  pullPersonalStateFromCloud,
  pushPersonalStateToCloud,
  type PersonalPlannerState,
  type SyncStatus,
} from "@/lib/personalPlanner";

export function usePersonalPlanner() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, setState] = useState<PersonalPlannerState>(() =>
    userId ? loadLocalPersonalState(userId) : blankPersonalState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const syncTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!userId) {
      setState(blankPersonalState());
      setHydrated(true);
      setSyncStatus("idle");
      return;
    }

    const local = loadLocalPersonalState(userId);
    setState(local);
    setHydrated(true);
    setSyncStatus("syncing");

    let active = true;
    pullPersonalStateFromCloud(userId).then((res) => {
      if (!active) return;
      setState(res.state);
      setSyncStatus(res.status);
    });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    return () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    };
  }, []);

  const update = useCallback(
    (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => {
      setState((prev) => {
        const next = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        if (userId) {
          setSyncStatus("syncing");
          if (syncTimer.current) window.clearTimeout(syncTimer.current);
          syncTimer.current = window.setTimeout(() => {
            pushPersonalStateToCloud(userId, next).then(setSyncStatus);
          }, 500);
        }
        return next;
      });
    },
    [userId]
  );

  const syncNow = useCallback(async () => {
    if (!userId) return;
    setSyncStatus("syncing");
    const status = await pushPersonalStateToCloud(userId, state);
    setSyncStatus(status);
  }, [userId, state]);

  return { state, update, hydrated, syncStatus, syncNow };
}
