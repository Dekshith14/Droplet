export const CATEGORIES = [
  { value: "leadership", label: "Leadership", emoji: "🧭" },
  { value: "delivery", label: "Delivery", emoji: "🚀" },
  { value: "collaboration", label: "Collaboration", emoji: "🤝" },
  { value: "learning", label: "Learning", emoji: "📚" },
  { value: "other", label: "Other", emoji: "✨" },
] as const;

export type CategoryValue = typeof CATEGORIES[number]["value"];

export function categoryLabel(v: string) {
  return CATEGORIES.find(c => c.value === v)?.label ?? v;
}
export function categoryEmoji(v: string) {
  return CATEGORIES.find(c => c.value === v)?.emoji ?? "✨";
}
