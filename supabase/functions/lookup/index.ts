import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPassword(password: string, saltHex: string, expectedHex: string) {
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g)!.map((v) => parseInt(v, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, key, 256
  );
  const actual = toHex(new Uint8Array(bits));
  return actual === expectedHex;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { student_id, password } = await req.json();
    if (typeof student_id !== "string" || typeof password !== "string" ||
        !student_id.trim() || !password || student_id.length > 20 || password.length > 100) {
      return json({ error: "請輸入正確的學號與密碼。" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const { data, error } = await supabase
      .from("bebras_students")
      .select("student_name, score, national_pr, password_salt, password_hash")
      .eq("student_id", student_id.trim())
      .maybeSingle();

    if (error || !data) return json({ error: "學號或密碼錯誤。" }, 401);
    const valid = await verifyPassword(password, data.password_salt, data.password_hash);
    if (!valid) return json({ error: "學號或密碼錯誤。" }, 401);

    return json({
      name: data.student_name,
      score: data.score,
      pr: data.national_pr
    });
  } catch {
    return json({ error: "查詢服務暫時無法使用，請稍後再試。" }, 500);
  }
});
