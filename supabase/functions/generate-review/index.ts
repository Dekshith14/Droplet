// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const securityHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
};

const DEFAULT_BEHAVIOURS = [
  "Ownership",
  "Collaboration",
  "Communication",
  "Customer Focus",
  "Continuous Improvement",
];

const VALID_MODES = new Set([
  "analysis",
  "parse_entry",
  "daily_actions",
  "weekly_recap",
  "multi_week",
  "draft",
]);

const VALID_CATEGORIES = new Set(["leadership", "delivery", "collaboration", "learning", "other"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_REVIEWS_PER_WEEK = 25;

function sanitizeLanguage(lang: unknown): string {
  if (typeof lang !== "string") return "English";
  const cleaned = lang.replace(/[^a-zA-Z0-9\s\-()]/g, "").trim().slice(0, 32);
  return cleaned || "English";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: securityHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) return json({ error: "Unauthorized" }, 401);

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return json({ error: "AI service not configured" }, 500);
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON request body" }, 400);
    }

    const mode = typeof body.mode === "string" && VALID_MODES.has(body.mode) ? body.mode : "analysis";
    const start_date = typeof body.start_date === "string" ? body.start_date.trim() : "";
    const end_date = typeof body.end_date === "string" ? body.end_date.trim() : "";
    const categories = Array.isArray(body.categories)
      ? body.categories.filter((c: unknown) => typeof c === "string" && VALID_CATEGORIES.has(c))
      : [];
    const content = typeof body.content === "string" ? body.content.trim().slice(0, 8000) : "";
    const draft_type = typeof body.draft_type === "string" ? body.draft_type.trim().slice(0, 32) : "custom";
    const custom_prompt = typeof body.custom_prompt === "string" ? body.custom_prompt.trim().slice(0, 1000) : "";
    const output_language = sanitizeLanguage(body.output_language);

    const handle = (user.email?.split("@")[0] ?? "the user").replace(/[^\w.\- ]/g, "").slice(0, 40) || "the user";

    async function getActiveGroqModels(): Promise<string[]> {
      const defaults = [
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
        "qwen/qwen3-32b",
      ];
      try {
        const res = await fetch("https://api.groq.com/openai/v1/models", {
          headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
        });
        if (!res.ok) return defaults;
        const jsonRes = await res.json();
        const ids: string[] = (jsonRes?.data || [])
          .map((m: any) => String(m?.id || ""))
          .filter(
            (id: string) =>
              id &&
              !/whisper|embed|guard|tts|audio|vision|safeguard|prompt-guard|orpheus/i.test(id)
          );
        if (ids.length === 0) return defaults;
        const preferred = defaults.filter((d) => ids.includes(d));
        const rest = ids.filter((id) => !preferred.includes(id));
        return [...preferred, ...rest].slice(0, 6);
      } catch {
        return defaults;
      }
    }

    async function callGroq(systemPrompt: string, userPrompt: string) {
      const models = await getActiveGroqModels();

      for (const model of models) {
        const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.4,
            max_tokens: 4096,
          }),
        });

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          let raw = aiData.choices?.[0]?.message?.content || "{}";
          raw = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
          JSON.parse(raw);
          return raw;
        }

        if (aiRes.status === 429) {
          throw Object.assign(new Error("Rate limit exceeded. Please try again in a moment."), { status: 429 });
        }

        const t = await aiRes.text();
        console.error(`Groq AI error (${model}):`, aiRes.status, t.slice(0, 300));
        if (aiRes.status === 401 || aiRes.status === 403) {
          throw Object.assign(new Error("AI provider authentication failed"), { status: 502 });
        }
      }

      throw Object.assign(new Error("AI service temporarily unavailable"), { status: 502 });
    }

    // 1. Parse single entry into structured sections
    if (mode === "parse_entry") {
      if (!content) return json({ error: "Missing entry content." }, 400);
      const raw = await callGroq(
        `You are a career coach structuring a daily work win entry. Respond ONLY with valid JSON. Write in ${output_language}.`,
        `Entry:\n"""${content}"""\n\nReturn JSON:\n{\n  "summary": ["1-4 concise bullet points summarizing what was done"],\n  "impact": "1-2 sentences describing measurable or practical impact",\n  "behaviours_detected": [{ "name": "<one of ${DEFAULT_BEHAVIOURS.join(", ")}>", "confidence": 60-98 }],\n  "suggested_challenges": ["0-3 optional plausible blockers/friction points inferred from the entry"],\n  "next_steps": ["2-3 concrete follow-up actions"]\n}`
      );
      return json({ parsed: JSON.parse(raw) });
    }

    // 2. Suggest 3 daily actions based on recent entries
    if (mode === "daily_actions") {
      const { data: recent } = await supabase
        .from("entries")
        .select("entry_date, content, category")
        .eq("user_id", user.id)
        .order("entry_date", { ascending: false })
        .limit(10);
      const lines = (recent || []).map((e: any) => `[${e.entry_date}] (${e.category}) ${e.content}`).join("\n");
      const raw = await callGroq(
        `You are a practical career coach. Respond ONLY with valid JSON. Write in ${output_language}.`,
        `Recent entries:\n${lines || "(none yet)"}\n\nSuggest 3 concise, concrete actions the user could work on today.\nReturn JSON:\n{ "actions": [{ "title": "short action title", "reason": "1 sentence why based on recent entries" }] }`
      );
      return json(JSON.parse(raw));
    }

    // Range validation & weekly abuse quota for stored AI reviews/recaps/drafts
    if (!DATE_RE.test(start_date) || !DATE_RE.test(end_date) || start_date > end_date) {
      return json({ error: "Valid start_date and end_date (YYYY-MM-DD) are required." }, 400);
    }

    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - 7);
    const { count: weeklyCount } = await supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", sinceDate.toISOString());

    if ((weeklyCount ?? 0) >= MAX_REVIEWS_PER_WEEK) {
      return json({ error: "Weekly AI review limit reached. Please try again later." }, 429);
    }

    let query = supabase
      .from("entries")
      .select("id, entry_date, category, content")
      .eq("user_id", user.id)
      .gte("entry_date", start_date)
      .lte("entry_date", end_date)
      .order("entry_date", { ascending: true })
      .limit(250);
    if (categories.length > 0) query = query.in("category", categories);

    const { data: entries, error } = await query;
    if (error) {
      console.error("Entries query error:", error);
      return json({ error: "Failed to load entries" }, 500);
    }
    if (!entries || entries.length === 0) {
      return json({ error: "No entries found in the selected range." }, 400);
    }

    const entryLines = entries
      .map((e: any) => `[id:${e.id}] [${e.entry_date}] (${e.category}) ${String(e.content).slice(0, 1200)}`)
      .join("\n");

    // 3. Weekly recap or multi-week progress report
    if (mode === "weekly_recap" || mode === "multi_week") {
      const periodLabel = mode === "multi_week" ? "multi-week progress report" : "weekly recap";
      const raw = await callGroq(
        `You are a career coach writing a crisp ${periodLabel}. Respond ONLY with valid JSON. Write in ${output_language}.`,
        `Date range: ${start_date} to ${end_date}\nTotal entries: ${entries.length}\n\nENTRIES:\n${entryLines}\n\nReturn JSON:\n{\n  "narrative": "2-3 concise paragraphs summarizing accomplishments and momentum",\n  "metrics": { "wins": number, "goals_hit": number, "entries": ${entries.length}, "tasks": number },\n  "wins": ["3-6 key wins from entries"],\n  "challenges": ["0-4 blockers or challenges mentioned"],\n  "behaviour_highlights": [{ "behaviour": "<name>", "summary": "1 sentence evidence" }],\n  "focus_areas": ["2-4 focus areas for the next period"],\n  "date_range": { "start": "${start_date}", "end": "${end_date}" }\n}`
      );
      const { data: review, error: insertErr } = await supabase
        .from("reviews")
        .insert({
          user_id: user.id,
          generated_text: raw,
          date_range_start: start_date,
          date_range_end: end_date,
          categories_filter: categories,
        })
        .select()
        .single();
      if (insertErr) throw insertErr;
      return json({ review });
    }

    // 4. Drafts / Review wizard
    if (mode === "draft") {
      const typeLabels: Record<string, string> = {
        one_on_one: "1:1 with manager",
        self_assessment: "Self-assessment",
        weekly_update: "Weekly update",
        sprint_update: "Sprint update",
        custom: "Custom review draft",
      };
      const label = typeLabels[draft_type] || "Review draft";
      const extra = custom_prompt ? `\nUser questions/instructions: ${custom_prompt}\n` : "";
      const raw = await callGroq(
        `You are a career coach preparing a ${label}. Respond ONLY with valid JSON. Write in ${output_language}.`,
        `Date range: ${start_date} to ${end_date}\nTotal entries: ${entries.length}${extra}\nENTRIES:\n${entryLines}\n\nReturn JSON:\n{\n  "draft_type": "${draft_type}",\n  "title": "${label}",\n  "date_range": { "start": "${start_date}", "end": "${end_date}" },\n  "sections": [\n    { "id": "sec-1", "title": "Wins & progress", "content": "bulleted or paragraph text grounded in the entries" },\n    { "id": "sec-2", "title": "Challenges & blockers", "content": "..." },\n    { "id": "sec-3", "title": "What I need from you", "content": "..." },\n    { "id": "sec-4", "title": "Discussion points", "content": "..." }\n  ]\n}`
      );
      const { data: review, error: insertErr } = await supabase
        .from("reviews")
        .insert({
          user_id: user.id,
          generated_text: raw,
          date_range_start: start_date,
          date_range_end: end_date,
          categories_filter: categories,
        })
        .select()
        .single();
      if (insertErr) throw insertErr;
      return json({ review });
    }

    // 5. Default: Behaviours analysis
    const userPrompt = `User handle: ${handle}
Date range: ${start_date} to ${end_date}
Total entries: ${entries.length}

ENTRIES:
${entryLines}

Analyse these entries against these behaviours: ${DEFAULT_BEHAVIOURS.join(", ")}.

Respond with ONLY valid JSON matching this exact shape (no markdown, no prose outside JSON). Write in ${output_language}:
{
  "narrative": "3-4 paragraph performance narrative in third person referring to the user as '${handle}'. Highlight strengths shown in entries and growth opportunities.",
  "scores": { "Ownership": 0-5, "Collaboration": 0-5, "Communication": 0-5, "Customer Focus": 0-5, "Continuous Improvement": 0-5 },
  "evidence": [
    { "behaviour": "<one of the 5>", "examples": [ { "content": "<paraphrased entry, 1 sentence>", "entry_date": "YYYY-MM-DD", "entry_id": "<exact uuid from [id:...]>" } ] }
  ],
  "opportunities": [
    { "behaviour": "<one of the 5>", "reason": "<one sentence why this is a growth area>", "actions": ["<3 concrete actions>"] }
  ],
  "questions": [
    { "behaviour": "<one of the 5>", "items": ["<2 reflective questions to ask a colleague>"] }
  ],
  "date_range": { "start": "${start_date}", "end": "${end_date}" },
  "total_entries": ${entries.length}
}

Rules:
- Score 0 means no evidence; 5 means strong, repeated evidence.
- Only include behaviours in "evidence" that scored >= 1.
- Include behaviours scoring 0 in "opportunities" with relevant suggestions.
- Always include a "questions" entry for every behaviour.`;

    const raw = await callGroq(
      "You are a professional career coach analysing daily work logs. Always respond with valid JSON only — no markdown fences, no commentary. Be specific, evidence-driven, and constructive.",
      userPrompt
    );

    const { data: review, error: insertErr } = await supabase
      .from("reviews")
      .insert({
        user_id: user.id,
        generated_text: raw,
        date_range_start: start_date,
        date_range_end: end_date,
        categories_filter: categories,
      })
      .select()
      .single();
    if (insertErr) throw insertErr;

    return json({ review });
  } catch (e: any) {
    console.error("generate-review error:", e);
    const status = typeof e?.status === "number" ? e.status : 500;
    const msg = status === 429 || status === 502 ? e.message : "Failed to generate review";
    return json({ error: msg }, status);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...securityHeaders, "Content-Type": "application/json" },
  });
}
