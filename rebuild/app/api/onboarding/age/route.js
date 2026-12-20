function getBirthDateError(values) {
  if (values.some(value => typeof value !== "string" || !value)) return "ageFull";
  const [month, day, year] = values.map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (!values.every(value => /^\d+$/.test(value)) || values[2].length !== 4 || year < 1 ||
      date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return "ageValid";
  }
  const today = new Date();
  const age = today.getUTCFullYear() - year -
    Number((today.getUTCMonth() + 1) * 100 + today.getUTCDate() < month * 100 + day);
  if (age < 0) return "agePast";
  return age < 18 ? "ageMinimum" : "";
}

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
