export async function GET(request) {
  const command = request.nextUrl.searchParams.get("command");
  if (!command || !/^\/[a-z][a-z0-9_-]*(\([a-z][a-z0-9_-]*\))?$/.test(command)) {
    return Response.json({ error: "Enter a valid command." }, { status: 400 });
  }

  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    return Response.json({ error: "The command registry is unavailable." }, { status: 503 });
  }

  try {
    const url = new URL("/rest/v1/cli_commands", SUPABASE_URL);
    url.search = new URLSearchParams({
      select: "command,published_definition",
      or: `(command.eq."${command}",published_definition->>shortcut.eq."${command}")`,
    }).toString();
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Command lookup failed");
    const rows = await response.json();
    const row = rows.find(entry => entry.command === command) ?? (rows.length === 1 ? rows[0] : null);
    if (!row) return Response.json({ error: "Unknown command." }, { status: 404 });
    return Response.json({ ...row.published_definition, command: row.command }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Couldn’t load the command. Try again." }, { status: 503 });
  }
}
