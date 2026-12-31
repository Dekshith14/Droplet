import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getGoalReminders, type GoalReminderSchedule } from "./dropletMeta";

export const REMINDER_OFFSETS = [10, 5, 2, 1, 0] as const;

const LEGACY_CLEANUP_KEY = "droplet-legacy-expo-notif-cleaned-v1";
const NativeReminder = NativeModules.DropletReminder as
  | {
      syncReminders: (remindersJson: string) => Promise<boolean>;
      syncWeeklyRecap: (enabled: boolean, day: string, timeHHMM: string) => Promise<boolean>;
      sendTestNotification: (goalTitle: string) => Promise<boolean>;
      consumePendingDoneDates: () => Promise<string>;
    }
  | undefined;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function clearLegacyExpoSchedulesOnce(): Promise<void> {
  try {
    const done = await AsyncStorage.getItem(LEGACY_CLEANUP_KEY);
    if (done === "1") return;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
    await AsyncStorage.setItem(LEGACY_CLEANUP_KEY, "1");
  } catch {}
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("goal-reminders", {
      name: "Goal Reminders",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 220, 120, 220],
      lightColor: "#ea580c",
      sound: "default",
      enableVibrate: true,
      bypassDnd: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === "granted") return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === "granted";
}

function buildPersonalizedCopy(title: string, offsetMins: number): { heading: string; body: string } {
  const cleanTitle = title.trim() || "your daily goal";
  if (offsetMins === 10) {
    return {
      heading: `${cleanTitle} in 10 minutes`,
      body: `10 min heads-up: get ready to lock in on "${cleanTitle}".`,
    };
  }
  if (offsetMins === 5) {
    return {
      heading: `${cleanTitle} in 5 minutes`,
      body: `5 minutes left — wrap up and prepare for "${cleanTitle}".`,
    };
  }
  if (offsetMins === 2) {
    return {
      heading: `${cleanTitle} in 2 minutes`,
      body: `Almost time! 2 minutes until "${cleanTitle}".`,
    };
  }
  if (offsetMins === 1) {
    return {
      heading: `${cleanTitle} in 1 minute`,
      body: `1 minute to go — time to start "${cleanTitle}".`,
    };
  }
  return {
    heading: `Time for ${cleanTitle}`,
    body: `Your scheduled goal "${cleanTitle}" starts now. Stay consistent!`,
  };
}

function parseHHMM(timeHHMM: string): { hour: number; minute: number } {
  const [hStr, mStr] = timeHHMM.split(":");
  return {
    hour: Math.min(23, Math.max(0, Number(hStr) || 0)),
    minute: Math.min(59, Math.max(0, Number(mStr) || 0)),
  };
}

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 1,
  monday: 2,
  tuesday: 3,
  wednesday: 4,
  thursday: 5,
  friday: 6,
  saturday: 7,
};

export async function cancelGoalReminders(goalId: string): Promise<void> {
  if (Platform.OS === "android" && NativeReminder) {
    await clearLegacyExpoSchedulesOnce();
    const all = await getGoalReminders();
    delete all[goalId];
    await NativeReminder.syncReminders(JSON.stringify(Object.values(all)));
    return;
  }

  const prefix = `goal_${goalId}_`;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { goalId?: string } | undefined;
    if (data?.goalId === goalId || item.identifier.startsWith(prefix)) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function scheduleGoalReminders(
  reminder: GoalReminderSchedule,
  daysAhead = 14
): Promise<boolean> {
  if (Platform.OS === "android" && NativeReminder) {
    await clearLegacyExpoSchedulesOnce();
    if (reminder.enabled) {
      const granted = await ensureNotificationPermissions();
      if (!granted) return false;
    }
    const all = await getGoalReminders();
    all[reminder.goalId] = reminder;
    await NativeReminder.syncReminders(JSON.stringify(Object.values(all)));
    return true;
  }

  await cancelGoalReminders(reminder.goalId);
  if (!reminder.enabled) return true;

  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  const { hour, minute } = parseHHMM(reminder.time);
  const now = new Date();
  const minTriggerMs = Date.now() + 2000;

  for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
    for (const offset of REMINDER_OFFSETS) {
      const fireDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + dayOffset,
        hour,
        minute - offset,
        0,
        0
      );
      if (fireDate.getTime() <= minTriggerMs) continue;

      const { heading, body } = buildPersonalizedCopy(reminder.title, offset);
      await Notifications.scheduleNotificationAsync({
        identifier: `goal_${reminder.goalId}_d${dayOffset}_m${offset}`,
        content: {
          title: heading,
          body,
          sound: "default",
          data: { goalId: reminder.goalId, offset, dayOffset },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireDate,
        },
      });
    }
  }

  return true;
}

export async function scheduleWeeklyRecapReminder(
  enabled: boolean,
  day: string,
  timeHHMM: string
): Promise<void> {
  if (Platform.OS === "android" && NativeReminder) {
    await clearLegacyExpoSchedulesOnce();
    if (enabled) {
      const granted = await ensureNotificationPermissions();
      if (!granted) return;
    }
    await NativeReminder.syncWeeklyRecap(enabled, day, timeHHMM);
    return;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { weeklyRecap?: boolean } | undefined;
    if (data?.weeklyRecap || item.identifier.startsWith("weekly_recap_")) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  if (!enabled) return;

  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  const { hour, minute } = parseHHMM(timeHHMM);
  const weekday = WEEKDAY_MAP[day.toLowerCase()] ?? 6; // Friday default

  await Notifications.scheduleNotificationAsync({
    identifier: "weekly_recap_recurring",
    content: {
      title: "Time for your weekly recap",
      body: "Review your week's wins, challenges, and goal consistency in Droplet.",
      sound: "default",
      data: { weeklyRecap: true },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday,
      hour,
      minute,
    },
  });
}

export async function syncAllGoalReminders(
  reminders: Record<string, GoalReminderSchedule>
): Promise<void> {
  const list = Object.values(reminders);
  const hasEnabled = list.some((r) => r.enabled);

  if (Platform.OS === "android" && NativeReminder) {
    await clearLegacyExpoSchedulesOnce();
    if (hasEnabled) {
      const granted = await ensureNotificationPermissions();
      if (!granted) return;
    }
    await NativeReminder.syncReminders(JSON.stringify(list));
    return;
  }

  const enabledList = list.filter((r) => r.enabled);
  const enabledIds = new Set(enabledList.map((r) => r.goalId));
  const daysAhead = Math.max(5, Math.min(14, Math.floor(80 / Math.max(1, enabledList.length))));

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { goalId?: string } | undefined;
    if (data?.goalId && !enabledIds.has(data.goalId)) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  for (const reminder of enabledList) {
    await scheduleGoalReminders(reminder, daysAhead);
  }
}

export async function sendTestNotification(goalTitle = "Daily win check-in"): Promise<boolean> {
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  if (Platform.OS === "android" && NativeReminder) {
    await NativeReminder.sendTestNotification(goalTitle);
    return true;
  }

  const { heading, body } = buildPersonalizedCopy(goalTitle, 5);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: heading,
      body,
      sound: "default",
      data: { test: true },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });
  return true;
}
