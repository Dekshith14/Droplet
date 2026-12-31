import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules, Platform } from "react-native";
import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getGoalCheckins,
  loadEntryMeta,
  saveEntryMeta,
  toggleGoalCheckin,
  type EntryMeta,
} from "@/lib/dropletMeta";

const RQ_CACHE_KEY = "droplet-rq-cache-v1";
const OFFLINE_ENTRY_QUEUE_KEY = "droplet-offline-entry-queue-v1";

interface PersistedQueryRecord {
  queryKey: readonly unknown[];
  data: unknown;
  dataUpdatedAt: number;
}

export interface PendingOfflineEntry {
  localId: string;
  user_id: string;
  content: string;
  category: string;
  entry_date: string;
  created_at: string;
  meta?: EntryMeta;
}

const PERSIST_ROOT_KEYS = new Set([
  "entries",
  "entries-today",
  "entries-recent",
  "entries-week",
  "targets",
  "behaviours",
  "reviews",
  "recaps",
  "profile",
  "team",
  "entry",
  "streak",
]);

function shouldPersistKey(queryKey: readonly unknown[]): boolean {
  const root = queryKey[0];
  return typeof root === "string" && PERSIST_ROOT_KEYS.has(root);
}

export function isNetworkError(err: unknown): boolean {
  if (!err) return false;
  const msg = String((err as any)?.message ?? err).toLowerCase();
  const name = String((err as any)?.name ?? "").toLowerCase();
  return (
    msg.includes("network request failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("network error") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("enotfound") ||
    msg.includes("econnrefused") ||
    msg.includes("offline") ||
    name.includes("retryable")
  );
}

export async function hydrateQueryCache(qc: QueryClient): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(RQ_CACHE_KEY);
    if (!raw) return;
    const records = JSON.parse(raw) as PersistedQueryRecord[];
    if (!Array.isArray(records)) return;
    for (const rec of records) {
      if (!rec?.queryKey || rec.data === undefined) continue;
      if (qc.getQueryData(rec.queryKey) === undefined) {
        qc.setQueryData(rec.queryKey, rec.data, {
          updatedAt: rec.dataUpdatedAt || Date.now(),
        });
      }
    }
  } catch {}
}

export async function persistQuerySnapshotNow(qc: QueryClient): Promise<void> {
  try {
    const queries = qc.getQueryCache().getAll();
    const out: PersistedQueryRecord[] = [];
    for (const q of queries) {
      if (!shouldPersistKey(q.queryKey)) continue;
      if (q.state.status !== "success" || q.state.data === undefined) continue;
      out.push({
        queryKey: q.queryKey,
        data: q.state.data,
        dataUpdatedAt: q.state.dataUpdatedAt || Date.now(),
      });
    }
    await AsyncStorage.setItem(RQ_CACHE_KEY, JSON.stringify(out));
  } catch {}
}

export function attachQueryPersistence(qc: QueryClient): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const unsub = qc.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" && event.type !== "added") return;
    const q = event.query;
    if (!shouldPersistKey(q.queryKey)) return;
    if (q.state.status !== "success" || q.state.data === undefined) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      persistQuerySnapshotNow(qc);
    }, 350);
  });
  return () => {
    if (timer) clearTimeout(timer);
    unsub();
  };
}

export async function clearPersistedQueryCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([RQ_CACHE_KEY, OFFLINE_ENTRY_QUEUE_KEY]);
  } catch {}
}

export async function getPendingOfflineEntries(): Promise<PendingOfflineEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_ENTRY_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingOfflineEntry[]) : [];
  } catch {
    return [];
  }
}

export async function queueOfflineEntry(input: {
  user_id: string;
  content: string;
  category: string;
  entry_date: string;
  meta?: EntryMeta;
}): Promise<PendingOfflineEntry> {
  const localId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const item: PendingOfflineEntry = {
    localId,
    user_id: input.user_id,
    content: input.content,
    category: input.category,
    entry_date: input.entry_date,
    created_at: new Date().toISOString(),
    meta: input.meta,
  };
  const current = await getPendingOfflineEntries();
  current.push(item);
  await AsyncStorage.setItem(OFFLINE_ENTRY_QUEUE_KEY, JSON.stringify(current));
  if (input.meta) {
    await saveEntryMeta(localId, input.meta);
  }
  return item;
}

let flushInFlight: Promise<number> | null = null;

export async function flushOfflineEntries(qc: QueryClient): Promise<number> {
  if (flushInFlight) return flushInFlight;
  flushInFlight = (async () => {
    const queue = await getPendingOfflineEntries();
    if (queue.length === 0) return 0;

    const remaining: PendingOfflineEntry[] = [];
    let syncedCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const { data, error } = await supabase
          .from("entries")
          .insert({
            user_id: item.user_id,
            content: item.content,
            category: item.category as any,
            entry_date: item.entry_date,
          })
          .select("id")
          .single();

        if (error) {
          if (isNetworkError(error)) {
            remaining.push(...queue.slice(i));
            break;
          }
          // Keep item only if transient; drop invalid duplicate
          remaining.push(item);
          continue;
        }

        if (data?.id) {
          const savedMeta = item.meta ?? (await loadEntryMeta(item.localId));
          if (savedMeta && (savedMeta.summary?.length || savedMeta.impact)) {
            await saveEntryMeta(data.id, savedMeta);
          }
        }
        syncedCount++;
      } catch (e) {
        if (isNetworkError(e)) {
          remaining.push(...queue.slice(i));
          break;
        }
        remaining.push(item);
      }
    }

    await AsyncStorage.setItem(OFFLINE_ENTRY_QUEUE_KEY, JSON.stringify(remaining));

    if (syncedCount > 0) {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["entries"] }),
        qc.invalidateQueries({ queryKey: ["entries-today"] }),
        qc.invalidateQueries({ queryKey: ["entries-recent"] }),
        qc.invalidateQueries({ queryKey: ["entries-week"] }),
        qc.invalidateQueries({ queryKey: ["streak"] }),
      ]);
      await persistQuerySnapshotNow(qc);
    }

    return syncedCount;
  })();

  try {
    return await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}

export async function syncNativeDoneDatesToCheckins(): Promise<boolean> {
  if (Platform.OS !== "android" || !NativeModules.DropletReminder) return false;
  try {
    const raw: string | null = await NativeModules.DropletReminder.consumePendingDoneDates();
    if (!raw) return false;
    const items = JSON.parse(raw) as { dateISO?: string; goalId?: string }[];
    if (!Array.isArray(items) || items.length === 0) return false;

    const current = await getGoalCheckins();
    let changed = false;
    for (const item of items) {
      const dateISO = item?.dateISO;
      const goalId = item?.goalId || "__daily__";
      if (!dateISO) continue;
      const existing = current[dateISO] ?? [];
      if (!existing.includes(goalId) && !existing.includes("__daily__")) {
        await toggleGoalCheckin(dateISO, goalId);
        changed = true;
      }
    }
    return changed;
  } catch {
    return false;
  }
}
