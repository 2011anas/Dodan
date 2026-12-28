import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const secretKeysJson = Deno.env.get("SUPABASE_SECRET_KEYS");
  let serviceKey = "";
  try {
    if (secretKeysJson) serviceKey = JSON.parse(secretKeysJson).default || "";
  } catch {
    serviceKey = "";
  }
  // Legacy fallback keeps the function compatible with projects that have not
  // finished moving from service_role to the new named secret keys.
  serviceKey ||= Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const authorization = req.headers.get("Authorization");

  if (!projectUrl || !serviceKey || !authorization) {
    return new Response(JSON.stringify({ error: "Missing server configuration or sign-in." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  const userResponse = await fetch(`${projectUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: authorization },
  });
  if (!userResponse.ok) {
    return new Response(JSON.stringify({ error: "A valid signed-in session is required." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const queueResponse = await fetch(
    `${projectUrl}/rest/v1/hazard_photo_cleanup_queue?select=id,reporter_id,photo_url&order=created_at.asc&limit=100`,
    { headers }
  );
  if (!queueResponse.ok) {
    return new Response(JSON.stringify({ error: "Could not read the photo cleanup queue." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const queue = await queueResponse.json() as Array<{ id: string; reporter_id: string; photo_url: string }>;
  let deleted = 0;
  let retained = 0;
  const projectHost = new URL(projectUrl).host;

  for (const item of queue) {
    try {
      const photo = new URL(item.photo_url);
      const prefix = "/storage/v1/object/public/hazard-photos/";
      if (photo.host !== projectHost || !photo.pathname.startsWith(prefix)) {
        retained++;
        continue;
      }

      const objectPath = decodeURIComponent(photo.pathname.slice(prefix.length));
      const parts = objectPath.split("/");
      const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
      if (
        parts.length !== 2 ||
        parts[0] !== item.reporter_id ||
        !new RegExp(`^${uuid}$`, "i").test(parts[0]) ||
        !new RegExp(`^${uuid}\\.(jpg|png|webp)$`, "i").test(parts[1])
      ) {
        retained++;
        continue;
      }

      const encodedPath = parts.map((part) => encodeURIComponent(part)).join("/");
      const removeResponse = await fetch(
        `${projectUrl}/storage/v1/object/hazard-photos/${encodedPath}`,
        { method: "DELETE", headers }
      );
      if (!removeResponse.ok && removeResponse.status !== 404) {
        retained++;
        continue;
      }

      const queueDelete = await fetch(
        `${projectUrl}/rest/v1/hazard_photo_cleanup_queue?id=eq.${encodeURIComponent(item.id)}`,
        { method: "DELETE", headers: { ...headers, Prefer: "return=minimal" } }
      );
      if (queueDelete.ok) deleted++;
      else retained++;
    } catch {
      retained++;
    }
  }

  return new Response(JSON.stringify({ processed: deleted, remaining: retained }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});