import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { GoalReminderSchedule } from "./dropletMeta";

export const REMINDER_OFFSETS = [10, 5, 2, 1, 0] as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("goal-reminders", {
      name: "Goal Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: "#ea580c",
      sound: "default",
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

function subtractMinutes(timeHHMM: string, offsetMins: number): { hour: number; minute: number } {
  const [hStr, mStr] = timeHHMM.split(":");
  const baseHour = Math.min(23, Math.max(0, Number(hStr) || 0));
  const baseMin = Math.min(59, Math.max(0, Number(mStr) || 0));
  let total = baseHour * 60 + baseMin - offsetMins;
  if (total < 0) total += 24 * 60;
  return {
    hour: Math.floor(total / 60) % 24,
    minute: total % 60,
  };
}

export async function cancelGoalReminders(goalId: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { goalId?: string } | undefined;
    if (data?.goalId === goalId) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function scheduleGoalReminders(reminder: GoalReminderSchedule): Promise<boolean> {
  await cancelGoalReminders(reminder.goalId);
  if (!reminder.enabled) return true;

  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  for (const offset of REMINDER_OFFSETS) {
    const { hour, minute } = subtractMinutes(reminder.time, offset);
    const { heading, body } = buildPersonalizedCopy(reminder.title, offset);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: heading,
        body,
        sound: "default",
        data: { goalId: reminder.goalId, offset },
        ...(Platform.OS === "android" ? { channelId: "goal-reminders" } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  }

  return true;
}

export async function syncAllGoalReminders(
  reminders: Record<string, GoalReminderSchedule>
): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { goalId?: string } | undefined;
    if (data?.goalId && !reminders[data.goalId]?.enabled) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  for (const reminder of Object.values(reminders)) {
    if (reminder.enabled) {
      await scheduleGoalReminders(reminder);
    }
  }
}

export async function sendTestNotification(goalTitle = "Practise DSA everyday"): Promise<boolean> {
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  const { heading, body } = buildPersonalizedCopy(goalTitle, 5);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: heading,
      body,
      sound: "default",
      data: { test: true },
      ...(Platform.OS === "android" ? { channelId: "goal-reminders" } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });
  return true;
}
