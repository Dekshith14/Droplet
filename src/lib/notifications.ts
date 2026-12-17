import { getGoalReminders, type GoalReminderSchedule } from "./dropletMeta";

export const REMINDER_OFFSETS = [10, 5, 2, 1, 0] as const;

export function buildPersonalizedGoalCopy(
  title: string,
  offsetMins: number
): { heading: string; body: string } {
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

export async function requestWebNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const res = await Notification.requestPermission();
  return res === "granted";
}

export async function sendTestWebNotification(
  goalTitle = "Practise DSA everyday"
): Promise<boolean> {
  const ok = await requestWebNotificationPermission();
  if (!ok) return false;
  const { heading, body } = buildPersonalizedGoalCopy(goalTitle, 5);
  new Notification(heading, { body, icon: "/favicon.png" });
  return true;
}

function subtractMinutes(timeHHMM: string, offsetMins: number): string {
  const [hStr, mStr] = timeHHMM.split(":");
  const baseHour = Math.min(23, Math.max(0, Number(hStr) || 0));
  const baseMin = Math.min(59, Math.max(0, Number(mStr) || 0));
  let total = baseHour * 60 + baseMin - offsetMins;
  if (total < 0) total += 24 * 60;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function checkAndFireDueWebReminders(reminders?: Record<string, GoalReminderSchedule>) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const map = reminders ?? getGoalReminders();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;

  for (const r of Object.values(map)) {
    if (!r.enabled) continue;
    for (const offset of REMINDER_OFFSETS) {
      const targetHHMM = subtractMinutes(r.time, offset);
      if (targetHHMM !== currentHHMM) continue;
      const dedupeKey = `droplet-notif-${today}-${r.goalId}-${offset}`;
      if (sessionStorage.getItem(dedupeKey)) continue;
      sessionStorage.setItem(dedupeKey, "1");
      const { heading, body } = buildPersonalizedGoalCopy(r.title, offset);
      new Notification(heading, { body, icon: "/favicon.png" });
    }
  }
}
