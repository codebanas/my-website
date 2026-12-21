import { getBirthDateError } from "../../../birth-date-validation";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const error = getBirthDateError([body?.month, body?.day, body?.year]);

  if (error) {
    try {
      const url = new URL("/rest/v1/cli_copy", process.env.SUPABASE_URL);
      url.search = new URLSearchParams({ select: "value", key: "eq." + error }).toString();
      const lookup = await fetch(url, {
        headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY },
        cache: "no-store", signal: AbortSignal.timeout(5000),
      });
      if (!lookup.ok) throw new Error("Copy unavailable");
      const rows = await lookup.json();
      if (typeof rows[0]?.value !== "string") throw new Error("Copy unavailable");
      return Response.json({ error: rows[0].value }, { status: 422 });
    } catch {
      return Response.json({ error: "Age check unavailable. Try again." }, { status: 503 });
    }
  }
  return Response.json({ eligible: true });
}
