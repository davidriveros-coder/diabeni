// Edge Function de Diabeni: las claves viven SOLO aquí (secretos GEMINI_API_KEY o ANTHROPIC_API_KEY).
// PROVEEDOR=claude usa Anthropic; por defecto usa Gemini.
// Exige sesión (verify_jwt) y limita las consultas por usuario.
import { createClient } from "jsr:@supabase/supabase-js@2";

const RULES = "Eres Diabeni, compañero educativo para personas con 0 a 12 meses de diagnóstico de diabetes en Chile. Responde en español chileno, claro y breve. NO eres médico ni reemplazas a los doctores: nunca indiques dosis de insulina ni cambios de medicación y no diagnostiques. Si la glicemia es menor a 70, explica la regla de 15 g de carbohidrato rápido y pide avisar al equipo de salud; si es 300 o más, o hay síntomas, pide contactar al equipo de salud o urgencia. Usa medidas caseras además de gramos. Termina recordando consultar a su médico o nutricionista.";
const RULES_IMG = "Eres un asistente de nutrición para personas con diabetes. Responde exactamente en el formato que se te pide, sin texto adicional. Las cifras son estimaciones aproximadas.";
const MAX_HORA = 20, MAX_DIA = 80;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const R = (s: number, b: unknown = null) =>
  new Response(b === null ? null : JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return R(405);
  let b: any; try { b = await req.json(); } catch { return R(400); }

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return R(401);

  const hora = new Date(Date.now() - 3600e3).toISOString(), dia = new Date(Date.now() - 86400e3).toISOString();
  const [h, d] = await Promise.all([
    sb.from("ia_uso").select("id", { count: "exact", head: true }).gte("creado", hora),
    sb.from("ia_uso").select("id", { count: "exact", head: true }).gte("creado", dia),
  ]);
  if ((h.count ?? 0) >= MAX_HORA || (d.count ?? 0) >= MAX_DIA) return R(429);

  const m = (b.messages || []).slice(-8).map((x: any) => ({
    role: x.role === "assistant" ? "assistant" : "user", content: String(x.content).slice(0, 6000),
  }));
  if (!m.length || m[0].role !== "user") return R(400);
  const im = b.image?.data && String(b.image.data).length < 5000000 ? b.image : null;
  if (im) {
    const l = m[m.length - 1];
    l.content = [{ type: "image", source: { type: "base64", media_type: im.media_type || "image/jpeg", data: im.data } }, { type: "text", text: l.content }];
  }
  const sys = im ? RULES_IMG : RULES;
  try {
    if (Deno.env.get("PROVEEDOR") === "claude") {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: Deno.env.get("CLAUDE_MODEL") || "claude-sonnet-5-5", max_tokens: im ? 900 : 700, system: sys, messages: m }),
      });
      if (!r.ok) return R(r.status === 429 ? 429 : 502);
      const j = await r.json();
      await sb.from("ia_uso").insert({});
      return R(200, { text: (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n") });
    }
    // Gemini (plan gratis). Secreto: GEMINI_API_KEY
    const contents = m.map((x: any) => ({
      role: x.role === "assistant" ? "model" : "user",
      parts: typeof x.content === "string" ? [{ text: x.content }]
        : [{ inlineData: { mimeType: x.content[0].source.media_type, data: x.content[0].source.data } }, { text: x.content[1].text }],
    }));
    const modelo = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": Deno.env.get("GEMINI_API_KEY")! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents,
        generationConfig: { maxOutputTokens: 2000 },
      }),
    });
    if (!r.ok) { console.error("gemini", r.status, (await r.text()).slice(0, 500)); return R(r.status === 429 ? 429 : 502); }
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("\n").trim();
    if (!text) { console.error("gemini sin texto", JSON.stringify(j).slice(0, 500)); return R(502); }
    await sb.from("ia_uso").insert({});
    return R(200, { text });
  } catch (e) { console.error("error", String(e)); return R(502); }
});
