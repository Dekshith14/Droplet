// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const securityHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
};

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB Whisper limit
const ALLOWED_MIME_PREFIXES = ["audio/", "video/mp4", "application/octet-stream"];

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
    if (!GROQ_API_KEY) return json({ error: "Transcription service not configured" }, 500);

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof Blob) || file.size === 0) {
      return json({ error: "Valid audio file is required" }, 400);
    }
    if (file.size > MAX_AUDIO_BYTES) {
      return json({ error: "Audio file exceeds 25 MB limit" }, 413);
    }
    if (
      file.type &&
      !ALLOWED_MIME_PREFIXES.some((prefix) => file.type.toLowerCase().startsWith(prefix))
    ) {
      return json({ error: "Unsupported media type" }, 415);
    }

    const groqFormData = new FormData();
    groqFormData.append("file", file, (file as File).name || "recording.m4a");
    groqFormData.append("model", "whisper-large-v3");

    const groqRes = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: groqFormData,
    });

    if (!groqRes.ok) {
      const errorText = await groqRes.text();
      console.error("Groq transcription error:", groqRes.status, errorText);
      return json({ error: "Transcription service unavailable" }, 502);
    }

    const data = await groqRes.json();
    return json({ text: String(data?.text ?? "") });
  } catch (e: any) {
    console.error("Transcribe function error:", e);
    return json({ error: "Failed to process audio" }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...securityHeaders, "Content-Type": "application/json" },
  });
}
