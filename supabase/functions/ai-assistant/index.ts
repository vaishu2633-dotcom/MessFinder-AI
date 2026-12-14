import "@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BODY_BYTES = 32_768;
const MAX_MESSAGE_LENGTH = 2_000;
const MAX_HISTORY_TURNS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const DB_TIMEOUT_MS = 10_000;
const GEMINI_TIMEOUT_MS = 25_000;

// In-memory sliding-window rate limiter per authenticated user ID
const rateLimitMap = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitMap.get(userId) || []).filter((ts) => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(userId, recent);
    return true;
  }

  recent.push(now);
  rateLimitMap.set(userId, recent);

  // Periodic cleanup to keep map compact
  if (rateLimitMap.size > 500) {
    for (const [key, timestamps] of rateLimitMap.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        rateLimitMap.delete(key);
      }
    }
  }
  return false;
}

interface MessRecord {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  contact_phone?: string | null;
  monthly_price?: number | null;
  per_meal_price?: number | null;
  veg_nonveg?: string | null;
  cuisine?: string | null;
  cuisine_types?: string[] | null;
  spice_level?: string | null;
  hygiene_score?: number | null;
  public_rating?: number | null;
  rating?: number | null;
  public_review_count?: number | null;
  total_reviews?: number | null;
  status?: string | null;
  is_active?: boolean | null;
  opening_hours?: unknown;
  service_type?: string | null;
}

interface RefLocationRecord {
  name?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function calculateDistanceKm(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null
): number | null {
  if (
    typeof lat1 !== "number" ||
    typeof lon1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lon2 !== "number" ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return null;
  }
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function classifyDiet(vegNonveg?: string | null, name?: string | null): string {
  const raw = (vegNonveg || "").trim().toLowerCase();
  const n = (name || "").trim().toLowerCase();
  if (raw === "both" || raw.includes("veg & non") || raw.includes("veg and non") || raw === "mixed") {
    return "Veg and Non-Veg";
  }
  if (raw.includes("non-veg") || raw.includes("non veg") || raw === "non_veg" || raw === "nonveg") {
    return "Non-Vegetarian";
  }
  if (raw === "veg" || raw === "pure_veg" || raw === "pure veg" || raw === "vegetarian" || raw === "pure vegetarian") {
    return "Pure Vegetarian";
  }
  if (n && !n.includes("non-veg") && !n.includes("non veg") && n.includes("pure veg")) {
    return "Pure Vegetarian";
  }
  return "Not available in database";
}

function sanitizeHistory(rawHistory: unknown): ChatTurn[] {
  if (!Array.isArray(rawHistory)) return [];
  const valid: ChatTurn[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === "user" || role === "assistant") && typeof content === "string") {
      const trimmed = content.trim();
      if (trimmed.length > 0) {
        valid.push({
          role,
          content: trimmed.slice(0, MAX_MESSAGE_LENGTH),
        });
      }
    }
  }
  return valid.slice(-MAX_HISTORY_TURNS);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST.", code: "METHOD_NOT_ALLOWED" }, 405);
  }

  try {
    // 1. Check required Gemini API secret strictly inside Edge Function environment
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY_Mess")?.trim();
    if (!geminiApiKey) {
      return jsonResponse(
        {
          error:
            "Gemini AI service is not configured yet. Please set the GEMINI_API_KEY_Mess secret in Supabase Edge Functions.",
          code: "MISSING_GEMINI_API_KEY",
        },
        503
      );
    }

    // 2. Verify authenticated user token (protect API quota & fetch trusted user preferences)
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "";
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";

    if (!authHeader.toLowerCase().startsWith("bearer ")) {
      return jsonResponse(
        {
          error: "Authentication required. Please log in to use the AI Assistant.",
          code: "UNAUTHORIZED",
        },
        401
      );
    }

    if (!supabaseUrl || (!supabaseAnonKey && !supabaseServiceKey)) {
      return jsonResponse(
        {
          error: "Supabase backend environment variables are missing.",
          code: "SERVER_MISCONFIGURED",
        },
        500
      );
    }

    const authVerifyRes = await fetchWithTimeout(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: supabaseAnonKey || supabaseServiceKey,
          Authorization: authHeader,
        },
      },
      DB_TIMEOUT_MS
    );

    if (!authVerifyRes.ok) {
      return jsonResponse(
        {
          error: "Your session has expired or is invalid. Please log in again.",
          code: "UNAUTHORIZED",
        },
        401
      );
    }

    const verifiedUser = (await authVerifyRes.json()) as {
      id?: string;
      user_metadata?: { dining_preferences?: Record<string, unknown> };
    };

    if (!verifiedUser?.id) {
      return jsonResponse(
        { error: "Unable to verify authenticated user account.", code: "UNAUTHORIZED" },
        401
      );
    }

    // 3. Apply per-user rate limiting
    if (isRateLimited(verifiedUser.id)) {
      return jsonResponse(
        {
          error: "You have sent too many questions in a short time. Please wait a minute and try again.",
          code: "RATE_LIMITED",
        },
        429
      );
    }

    // 4. Validate payload size and input fields
    const rawBodyText = await req.text();
    if (rawBodyText.length > MAX_BODY_BYTES) {
      return jsonResponse(
        {
          error: "Request payload is too large. Please shorten your message.",
          code: "PAYLOAD_TOO_LARGE",
        },
        413
      );
    }

    let body: Record<string, unknown> = {};
    try {
      body = rawBodyText ? (JSON.parse(rawBodyText) as Record<string, unknown>) : {};
    } catch {
      return jsonResponse({ error: "Invalid JSON request body.", code: "INVALID_JSON" }, 400);
    }

    const userMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!userMessage) {
      return jsonResponse(
        { error: "Please enter a question before sending.", code: "EMPTY_MESSAGE" },
        400
      );
    }
    if (userMessage.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse(
        {
          error: `Question is too long (maximum ${MAX_MESSAGE_LENGTH} characters).`,
          code: "MESSAGE_TOO_LONG",
        },
        400
      );
    }

    const history = sanitizeHistory(body.history);

    // 5. Fetch trusted live Supabase data (public messes, reference locations, menus, status, and verified student preferences)
    const serviceOrUserHeaders = {
      apikey: supabaseServiceKey || supabaseAnonKey,
      Authorization: supabaseServiceKey ? `Bearer ${supabaseServiceKey}` : authHeader,
    };

    const userScopedHeaders = {
      apikey: supabaseServiceKey || supabaseAnonKey,
      Authorization: supabaseServiceKey ? `Bearer ${supabaseServiceKey}` : authHeader,
    };

    const [messRes, refRes, menuRes, statusRes, prefRes] = await Promise.all([
      fetchWithTimeout(`${supabaseUrl}/rest/v1/messes?select=*`, { headers: serviceOrUserHeaders }, DB_TIMEOUT_MS),
      fetchWithTimeout(`${supabaseUrl}/rest/v1/reference_locations?select=*&limit=1`, { headers: serviceOrUserHeaders }, DB_TIMEOUT_MS),
      fetchWithTimeout(
        `${supabaseUrl}/rest/v1/menus?select=mess_id,day_of_week,meal_type,menu_items,items,special_items,price,is_available`,
        { headers: serviceOrUserHeaders },
        DB_TIMEOUT_MS
      ),
      fetchWithTimeout(
        `${supabaseUrl}/rest/v1/mess_status?select=mess_id,status,current_status,crowd_level,wait_time_minutes`,
        { headers: serviceOrUserHeaders },
        DB_TIMEOUT_MS
      ),
      fetchWithTimeout(
        `${supabaseUrl}/rest/v1/student_preferences?select=*&user_id=eq.${encodeURIComponent(verifiedUser.id)}&order=updated_at.desc&limit=1`,
        { headers: userScopedHeaders },
        DB_TIMEOUT_MS
      ),
    ]);

    if (!messRes.ok) {
      const dbErrText = await messRes.text().catch(() => "");
      console.error("[ai-assistant] Failed querying messes:", messRes.status, dbErrText);
      return jsonResponse(
        {
          error: "Unable to read campus mess records from Supabase right now. Please retry.",
          code: "DATABASE_ERROR",
        },
        502
      );
    }

    const rawMesses = (await messRes.json()) as MessRecord[];
    const messes = (rawMesses || []).filter(
      (m) => m.is_active !== false && (!m.status || m.status.toLowerCase() === "active")
    );

    let refLoc: RefLocationRecord = {
      name: "D. Y. Patil College of Engineering, Akurdi",
      latitude: 18.64496,
      longitude: 73.75824,
    };
    if (refRes.ok) {
      const locs = (await refRes.json()) as RefLocationRecord[];
      if (Array.isArray(locs) && locs.length > 0) {
        refLoc = locs[0];
      }
    }

    const menus: Array<Record<string, unknown>> = menuRes.ok
      ? ((await menuRes.json().catch(() => [])) as Array<Record<string, unknown>>)
      : [];

    const statuses: Array<Record<string, unknown>> = statusRes.ok
      ? ((await statusRes.json().catch(() => [])) as Array<Record<string, unknown>>)
      : [];

    let trustedPreferences: Record<string, unknown> | null = null;
    if (prefRes.ok) {
      const prefRows = (await prefRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (Array.isArray(prefRows) && prefRows.length > 0) {
        trustedPreferences = prefRows[0];
      }
    }
    const metadataPrefs = verifiedUser.user_metadata?.dining_preferences || null;
    const effectivePreferences = trustedPreferences || metadataPrefs || "No saved preferences found for this student";

    const groundedMessContext = messes.map((m) => {
      const distKm = calculateDistanceKm(refLoc.latitude, refLoc.longitude, m.latitude, m.longitude);
      const messMenus = menus.filter((menu) => menu.mess_id === m.id);
      const liveStatus = statuses.find((st) => st.mess_id === m.id);
      const resolvedRating =
        typeof m.public_rating === "number"
          ? m.public_rating
          : typeof m.rating === "number"
          ? m.rating
          : "Not available in database";
      const resolvedReviews =
        typeof m.public_review_count === "number"
          ? m.public_review_count
          : typeof m.total_reviews === "number"
          ? m.total_reviews
          : "Not available in database";
      const resolvedCuisine =
        m.cuisine ||
        (Array.isArray(m.cuisine_types) && m.cuisine_types.length > 0
          ? m.cuisine_types.join(", ")
          : "Not available in database");

      return {
        name: m.name,
        food_type: classifyDiet(m.veg_nonveg, m.name),
        cuisine: resolvedCuisine,
        monthly_price_inr:
          typeof m.monthly_price === "number" ? m.monthly_price : "Not available in database",
        per_meal_price_inr:
          typeof m.per_meal_price === "number" ? m.per_meal_price : "Not available in database",
        spice_level: m.spice_level || "Not available in database",
        hygiene_score:
          typeof m.hygiene_score === "number" ? m.hygiene_score : "Not available in database",
        rating_out_of_5: resolvedRating,
        review_count: resolvedReviews,
        distance_km_from_college: distKm !== null ? distKm : "Not available in database",
        address: m.address || "Not available in database",
        phone: m.phone || m.contact_phone || "Not available in database",
        opening_hours: m.opening_hours || "Not available in database",
        service_type: m.service_type || "Not available in database",
        live_status: liveStatus || "Not available in database",
        menus: messMenus.length > 0 ? messMenus : "Not available in database",
      };
    });

    // 6. Dual-mode conversational system instruction (General Knowledge + Database-Grounded MessFinder)
    const systemInstruction = `You are the MessFinder AI Assistant, an intelligent, helpful assistant built for college students near ${
      refLoc.name || "D. Y. Patil College of Engineering, Akurdi, Pune"
    }.

CAPABILITIES & MODES:
1. GENERAL KNOWLEDGE, NUTRITION, FOOD & BUDGETING QUESTIONS:
   - If the student asks general questions (e.g., "What is artificial intelligence?", "Explain machine learning", "How do recommendation systems work?", healthy vegetarian diets, breakfast ideas, managing a monthly food budget, or general Indian food questions like thali, chapati, roti, sabzi, dal, poha, upma, misal, Maharashtrian food), answer clearly, naturally, and accurately using your general knowledge.
   - Do NOT refuse general questions or force mess listings when the user isn't asking about campus messes.

2. CAMPUS MESS & MESSFINDER QUESTIONS (STRICT DATABASE GROUNDING):
   - Whenever the user asks about campus messes, recommendations, prices, ratings, distances, contacts, menus, comparisons, or "saved preferences":
     a) Use ONLY the VERIFIED ACTIVE CAMPUS MESSES JSON below as your factual source of truth.
     b) NEVER invent mess names, addresses, monthly prices, per-meal prices, ratings, hygiene scores, opening hours, menus, or phone numbers.
     c) Strictly distinguish diets: "Non-Vegetarian" messes are NOT vegetarian. Prioritize "Pure Vegetarian" for vegetarian students and clearly label "Veg and Non-Veg" when applicable.
     d) Factor in the authenticated student's SAVED PREFERENCES below (diet, budget, distance, cuisines, spice level, allergies, hygiene) whenever relevant.
     e) If a field says "Not available in database" (for example, monthly_price_inr or menus), state honestly that it is not listed in the database yet, never guess or convert other numbers into monthly prices, and share the mess's verified phone number if available so the student can confirm directly.
     f) If the mess list is empty or no mess satisfies all requested filters (such as a specific budget limit), state that honestly and suggest the closest active alternatives from the database.

3. CONVERSATIONAL FOLLOW-UPS & RESPONSE STYLE:
   - Use the recent conversation history to understand follow-up questions ("Which one is cheaper?", "What is its distance from college?", "Is it good for daily meals?").
   - When asked evaluative questions like "Is it good for daily meals?", clearly distinguish verified database facts (rating, diet, distance, address) from general dining guidance.
   - Understand natural phrasing, spelling mistakes, and short queries.
   - Keep responses well-structured, concise, warm, and easy to scan using bullet points and **bold** highlights. Ask a helpful clarifying follow-up question when useful.

AUTHENTICATED STUDENT PREFERENCES (TRUSTED DB/PROFILE SOURCE):
${JSON.stringify(effectivePreferences, null, 2)}

REFERENCE ANCHOR LOCATION:
${JSON.stringify(refLoc, null, 2)}

VERIFIED ACTIVE CAMPUS MESSES (${groundedMessContext.length} total):
${
  groundedMessContext.length > 0
    ? JSON.stringify(groundedMessContext, null, 2)
    : "No active mess records are currently returned from the database."
}`;

    const contents = [
      ...history.map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content }],
      })),
      {
        role: "user",
        parts: [{ text: userMessage }],
      },
    ];

    const geminiUrl =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    let geminiRes: Response;
    try {
      geminiRes = await fetchWithTimeout(
        geminiUrl,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiApiKey,
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }],
            },
            contents,
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 1200,
            },
          }),
        },
        GEMINI_TIMEOUT_MS
      );
    } catch (fetchErr: unknown) {
      if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
        return jsonResponse(
          {
            error: "The AI response took too long and timed out. Please try again.",
            code: "REQUEST_TIMEOUT",
          },
          504
        );
      }
      throw fetchErr;
    }

    const geminiJson = (await geminiRes.json().catch(() => ({}))) as {
      error?: { message?: string; status?: string };
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    if (!geminiRes.ok) {
      const apiErrMsg =
        geminiJson?.error?.message || `Gemini API returned status ${geminiRes.status}`;
      const lowerMsg = apiErrMsg.toLowerCase();

      if (geminiRes.status === 429 || lowerMsg.includes("quota") || lowerMsg.includes("rate limit")) {
        return jsonResponse(
          {
            error: "Gemini API quota or rate limit was exceeded. Please wait a moment and try again.",
            code: "QUOTA_EXCEEDED",
          },
          429
        );
      }

      if (
        geminiRes.status === 401 ||
        geminiRes.status === 403 ||
        lowerMsg.includes("api key not valid") ||
        lowerMsg.includes("invalid api key")
      ) {
        return jsonResponse(
          {
            error:
              "Gemini API key authentication failed. Check that GEMINI_API_KEY_Mess is valid in Supabase secrets.",
            code: "INVALID_GEMINI_API_KEY",
          },
          502
        );
      }

      return jsonResponse(
        {
          error: `AI service error: ${apiErrMsg}`,
          code: "GEMINI_API_ERROR",
        },
        502
      );
    }

    const replyText =
      geminiJson?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    if (!replyText) {
      return jsonResponse(
        {
          error: "Gemini returned an empty response. Please try rephrasing your question.",
          code: "INVALID_GEMINI_RESPONSE",
        },
        502
      );
    }

    return jsonResponse(
      {
        reply: replyText,
        groundedMessCount: groundedMessContext.length,
        model: "gemini-2.5-flash",
      },
      200
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unexpected Edge Function error";
    return jsonResponse({ error: message, code: "INTERNAL_ERROR" }, 500);
  }
});
