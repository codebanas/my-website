const urlBase = () => process.env.SUPABASE_URL;
const publicKey = () => process.env.SUPABASE_PUBLISHABLE_KEY;
const noStore = { "Cache-Control": "no-store" };
const response = (value, status = 200) => Response.json(value, { status, headers: noStore });

async function loadCliCopy() {
  const url = new URL("/rest/v1/cli_copy", urlBase());
  url.searchParams.set("select", "key,value");
  const result = await fetch(url, { headers: { apikey: publicKey() }, cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!result.ok) throw new Error("CLI copy unavailable");
  return Object.fromEntries((await result.json()).map(({ key, value }) => [key, value]));
}

function restHeaders(request) {
  const token = request.headers.get("authorization");
  return { apikey: publicKey(), ...(token && { Authorization: token }) };
}

function serialize(row) {
  return { ...row.published_definition, command: row.command, shortcut: row.shortcut, description: row.description,
    suggestions: row.suggestions, accountRequired: row.account_required, accessType: row.access_type,
    allowedPlans: row.allowed_plans, appKeys: row.app_keys };
}

export async function GET(request) {
  let copy;
  try {
    copy = await loadCliCopy();
    if (request.nextUrl.searchParams.get("copy") === "1") return response(copy);
    const command = request.nextUrl.searchParams.get("command");
    const app = request.nextUrl.searchParams.get("app");
    if ((!command && !app) || (command && !/^\/[a-z][a-z0-9_-]*(\([a-z][a-z0-9_-]*\))?$/.test(command)) ||
        (app && !/^[a-z][a-z0-9_-]*$/.test(app))) return response({ error: copy.invalidCommand }, 400);

    const url = new URL("/rest/v1/cli_commands", urlBase());
    url.searchParams.set("select", "command,shortcut,description,suggestions,account_required,access_type,allowed_plans,app_keys,published_definition");
    if (command) url.searchParams.set("or", `(command.eq."${command}",shortcut.eq."${command}")`);
    if (app) url.searchParams.set("app_keys", `cs.{${app}}`);
    const lookup = await fetch(url, { headers: restHeaders(request), cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (lookup.status === 401 || lookup.status === 403) return response({ error: copy.signInRequired, code: "ACCESS_DENIED" }, 403);
    if (!lookup.ok) throw new Error("Command lookup failed");
    const rows = await lookup.json();
    if (!command) return response({ commands: rows.map(serialize) });
    const row = rows.find(entry => entry.command === command) ?? (rows.length === 1 ? rows[0] : null);
    if (!row) return response({ error: copy.accessDenied, code: "COMMAND_UNAVAILABLE" }, 403);
    return response(serialize(row));
  } catch {
    return response({ error: copy?.loadFailed ?? "Command registry unavailable. Try again." }, 503);
  }
}
