/**
 * calculateStreak — ported unchanged from web src/utils/exportPDF.ts
 * Given an array of date strings (yyyy-MM-dd), returns the current streak length.
 */
export function calculateStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let streak = 0;
  let cursor = new Date(today);
  // Allow today to be missing — start from yesterday if today is missing
  const todayStr = today.toISOString().slice(0, 10);
  if (!set.has(todayStr)) cursor.setDate(cursor.getDate() - 1);
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
