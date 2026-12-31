import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  blankPersonalState,
  loadLocalPersonalState,
  pullPersonalStateFromCloud,
  pushPersonalStateToCloud,
  type PersonalPlannerState,
  type SyncStatus,
} from "@/lib/personalPlanner";

// Module-level shared store so all Personal tabs stay instantly synchronized
let currentUserId: string | null = null;
let currentState: PersonalPlannerState = blankPersonalState();
let currentStatus: SyncStatus = "idle";
let currentHydrated = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((fn) => fn());
}

async function ensureLoadedForUser(userId: string | null) {
  if (userId === currentUserId && currentHydrated) return;
  currentUserId = userId;
  if (!userId) {
    currentState = blankPersonalState();
    currentStatus = "idle";
    currentHydrated = true;
    notify();
    return;
  }
  const local = await loadLocalPersonalState(userId);
  if (currentUserId !== userId) return;
  currentState = local;
  currentHydrated = true;
  currentStatus = "syncing";
  notify();

  const res = await pullPersonalStateFromCloud(userId);
  if (currentUserId !== userId) return;
  currentState = res.state;
  currentStatus = res.status;
  notify();
}

export function usePersonalPlanner() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [, forceRender] = useState(0);

  useEffect(() => {
    const listener = () => forceRender((n) => n + 1);
    listeners.add(listener);
    ensureLoadedForUser(userId);
    return () => {
      listeners.delete(listener);
    };
  }, [userId]);

  const update = useCallback(
    (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => {
      currentState = {
        ...updater(currentState),
        updatedAt: new Date().toISOString(),
      };
      currentStatus = userId ? "syncing" : "idle";
      notify();

      if (userId) {
        if (syncTimer) clearTimeout(syncTimer);
        const snapshot = currentState;
        const uid = userId;
        syncTimer = setTimeout(() => {
          pushPersonalStateToCloud(uid, snapshot).then((status) => {
            if (currentUserId === uid) {
              currentStatus = status;
              notify();
            }
          });
        }, 500);
      }
    },
    [userId]
  );

  const syncNow = useCallback(async () => {
    if (!userId) return;
    currentStatus = "syncing";
    notify();
    const status = await pushPersonalStateToCloud(userId, currentState);
    if (currentUserId === userId) {
      currentStatus = status;
      notify();
    }
  }, [userId]);

  return {
    state: currentState,
    update,
    hydrated: currentHydrated,
    syncStatus: currentStatus,
    syncNow,
  };
}
