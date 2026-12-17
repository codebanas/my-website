export async function GET() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    return Response.json({ error: "Code count unavailable." }, { status: 503 });
  }
  try {
    const url = new URL("/rest/v1/collection_code_count", SUPABASE_URL);
    url.search = new URLSearchParams({ id: "eq.1", select: "available_count" }).toString();
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Count request failed");
    const rows = await response.json();
    const count = Number(rows?.[0]?.available_count);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid count");
    return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Code count unavailable." }, { status: 503 });
  }
}
