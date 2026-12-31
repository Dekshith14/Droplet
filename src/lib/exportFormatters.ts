import type { DraftDoc, GoalCheckinsMap, StructuredRecap } from "./dropletMeta";

export function recapToSlack(recap: StructuredRecap, label = "Weekly Check-in"): string {
  const lines: string[] = [
    `*${label}* (${recap.date_range.start} – ${recap.date_range.end})`,
    "",
    recap.narrative,
    "",
    `*Stats:* ${recap.metrics.wins} wins · ${recap.metrics.goals_hit} goals hit · ${recap.metrics.entries} entries`,
  ];
  if (recap.wins.length > 0) {
    lines.push("", "*Wins & Progress*");
    for (const w of recap.wins) lines.push(`• ${w}`);
  }
  if (recap.challenges.length > 0) {
    lines.push("", "*Blockers & Challenges*");
    for (const c of recap.challenges) lines.push(`• ${c}`);
  }
  if (recap.focus_areas.length > 0) {
    lines.push("", "*Next Focus*");
    for (const f of recap.focus_areas) lines.push(`• ${f}`);
  }
  return lines.join("\n");
}

export function recapToEmail(
  recap: StructuredRecap,
  label = "Weekly Check-in"
): { subject: string; body: string } {
  const subject = `${label} (${recap.date_range.start} – ${recap.date_range.end})`;
  const lines: string[] = [
    `Hi,`,
    "",
    `Here is my ${label.toLowerCase()} for ${recap.date_range.start} to ${recap.date_range.end}:`,
    "",
    recap.narrative,
    "",
    `Highlights (${recap.metrics.wins} wins, ${recap.metrics.goals_hit} goals hit):`,
  ];
  for (const w of recap.wins) lines.push(`- ${w}`);
  if (recap.challenges.length > 0) {
    lines.push("", "Challenges / Support needed:");
    for (const c of recap.challenges) lines.push(`- ${c}`);
  }
  if (recap.focus_areas.length > 0) {
    lines.push("", "Focus for next period:");
    for (const f of recap.focus_areas) lines.push(`- ${f}`);
  }
  return { subject, body: lines.join("\n") };
}

export function draftToSlack(doc: DraftDoc): string {
  const lines: string[] = [
    `*${doc.title}* (${doc.date_range.start} – ${doc.date_range.end})`,
  ];
  for (const s of doc.sections) {
    const body = s.content
      .split("\n")
      .map((l) => (l.startsWith("- ") ? `• ${l.slice(2)}` : l))
      .join("\n");
    lines.push("", `*${s.title}*`, body);
  }
  return lines.join("\n");
}

export function draftToEmail(doc: DraftDoc): { subject: string; body: string } {
  const subject = `${doc.title} (${doc.date_range.start} – ${doc.date_range.end})`;
  const lines: string[] = [];
  for (const s of doc.sections) {
    lines.push(s.title.toUpperCase(), s.content, "");
  }
  return { subject, body: lines.join("\n").trim() };
}

export interface ReviewExportInput {
  periodLabel: string;
  userName: string;
  entries: { entry_date: string; category: string; content: string }[];
  goalCheckins: GoalCheckinsMap;
  frozenDates: string[];
}

export function buildPerformanceReviewMarkdown(input: ReviewExportInput): string {
  const totalCheckins = Object.values(input.goalCheckins).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const byCategory: Record<string, number> = {};
  for (const e of input.entries) {
    const cat = e.category || "other";
    byCategory[cat] = (byCategory[cat] || 0) + 1;
  }

  const lines: string[] = [
    `# Performance Review Export — ${input.userName}`,
    `**Period:** ${input.periodLabel}`,
    `**Generated:** ${new Date().toISOString().slice(0, 10)}`,
    "",
    "## Summary",
    `- **Total Entries Logged:** ${input.entries.length}`,
    `- **Goal Check-ins:** ${totalCheckins}`,
    `- **Streak Grace Days Used:** ${input.frozenDates.length}`,
    "",
    "## By Category",
    ...Object.entries(byCategory).map(
      ([cat, count]) => `- **${cat.charAt(0).toUpperCase() + cat.slice(1)}:** ${count}`
    ),
    "",
    "## Chronological Wins & Entries",
  ];

  if (input.entries.length === 0) {
    lines.push("_No entries recorded in this period._");
  } else {
    for (const e of input.entries) {
      lines.push(`- **${e.entry_date}** _[${e.category}]_ — ${e.content}`);
    }
  }
  return lines.join("\n");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildPerformanceReviewHtml(input: ReviewExportInput): string {
  const totalCheckins = Object.values(input.goalCheckins).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const byCategory: Record<string, number> = {};
  for (const e of input.entries) {
    const cat = e.category || "other";
    byCategory[cat] = (byCategory[cat] || 0) + 1;
  }

  const entryCounts: Record<string, number> = {};
  for (const e of input.entries) {
    const d = (e.entry_date || "").slice(0, 10);
    if (d) entryCounts[d] = (entryCounts[d] || 0) + 1;
  }

  // Build 20-week inline SVG contribution heatmap
  const weeks = 20;
  const today = new Date();
  const dayMs = 86400000;
  const cells: string[] = [];
  const colors = ["#f5ebe0", "#fed7aa", "#fb923c", "#ea580c", "#9a3412"];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const daysAgo = (weeks - 1 - w) * 7 + (6 - d);
      const dt = new Date(today.getTime() - daysAgo * dayMs);
      const iso = dt.toISOString().slice(0, 10);
      const count = (entryCounts[iso] || 0) + (input.goalCheckins[iso]?.length || 0);
      const level = count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
      cells.push(
        `<rect x="${w * 14}" y="${d * 14}" width="11" height="11" rx="2.5" fill="${colors[level]}" />`
      );
    }
  }

  const rows = input.entries
    .map(
      (e) => `
      <tr>
        <td style="white-space:nowrap;color:#78716c;font-variant-numeric:tabular-nums;">${escapeHtml(e.entry_date)}</td>
        <td><span class="badge">${escapeHtml(e.category)}</span></td>
        <td>${escapeHtml(e.content)}</td>
      </tr>`
    )
    .join("");

  const catBadges = Object.entries(byCategory)
    .map(
      ([c, n]) =>
        `<span class="cat-pill">${escapeHtml(c)}: <strong>${n}</strong></span>`
    )
    .join(" ");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
  <title>Droplet Performance Review — ${escapeHtml(input.periodLabel)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1c1917; background: #ffffff; margin: 32px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #f3e8dc; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 24px; color: #1c1917; }
    .sub { color: #78716c; font-size: 13px; margin-top: 4px; }
    .brand { color: #ea580c; font-weight: 700; font-size: 14px; letter-spacing: 0.04em; text-transform: uppercase; }
    .stats { display: flex; gap: 16px; margin-bottom: 24px; }
    .stat { flex: 1; background: #fffdf9; border: 1px solid #f3e8dc; border-radius: 12px; padding: 14px 16px; }
    .stat-val { font-size: 22px; font-weight: 700; color: #ea580c; }
    .stat-lbl { font-size: 12px; color: #78716c; }
    .section { margin-bottom: 24px; }
    h2 { font-size: 16px; margin: 0 0 10px; border-left: 3px solid #ea580c; padding-left: 10px; }
    .cat-pill { display: inline-block; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 999px; padding: 4px 10px; font-size: 12px; margin-right: 6px; margin-bottom: 6px; text-transform: capitalize; }
    .badge { display: inline-block; background: #fff7ed; color: #ea580c; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600; text-transform: capitalize; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #f3e8dc; vertical-align: top; }
    th { font-size: 11px; text-transform: uppercase; color: #78716c; letter-spacing: 0.05em; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Droplet Performance Review</div>
      <h1>${escapeHtml(input.userName)}</h1>
      <div class="sub">${escapeHtml(input.periodLabel)} · Generated ${new Date().toISOString().slice(0, 10)}</div>
    </div>
  </div>

  <div class="stats">
    <div class="stat"><div class="stat-val">${input.entries.length}</div><div class="stat-lbl">Entries Logged</div></div>
    <div class="stat"><div class="stat-val">${totalCheckins}</div><div class="stat-lbl">Goal Check-ins</div></div>
    <div class="stat"><div class="stat-val">${input.frozenDates.length}</div><div class="stat-lbl">Grace Days Used</div></div>
  </div>

  <div class="section">
    <h2>Consistency Heatmap (Last 20 Weeks)</h2>
    <svg width="280" height="98" viewBox="0 0 280 98" xmlns="http://www.w3.org/2000/svg">${cells.join("")}</svg>
  </div>

  <div class="section">
    <h2>Category Breakdown</h2>
    <div>${catBadges || "No categories yet."}</div>
  </div>

  <div class="section">
    <h2>Recorded Wins & Entries</h2>
    <table>
      <thead><tr><th>Date</th><th>Category</th><th>Entry</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="3">No entries in this period.</td></tr>'}</tbody>
    </table>
  </div>
</body>
</html>`;
}
