# Codebanas CLI command registry

Supabase is the source of truth for command content and eligibility. Do not hardcode new command output, headings, prompts, descriptions, suggestions, field labels, placeholders, or validation messages in React. Render content from the registry and keep interaction, validation logic, and animations in the frontend.

## public.cli_commands
- command: unique canonical slash command.
- shortcut: unique alias; do not reuse another command's canonical name.
- description: concise purpose.
- suggestions: ordered JSON array of { "command": "/example", "description": "What it does" }. Render the command at left, description immediately after. Static curated suggestions are separate from any future intelligent recommendation feature.
- account_required: boolean. A command that does not require an account must be free.
- access_type: free or paid.
- allowed_plans: empty for free, explicit list of plus/pro plan keys for paid. An active subscription must match one of those keys.
- app_keys: array of app identifiers. Every command tied to an app uses its identifier here. The API supports listing all eligible commands by app, not an arbitrarily selected subset.
- draft_definition: private working JSON.
- published_definition: published command output and renderer configuration. Copy draft to published when updating live content; no website redeploy is required to change text.

## public.cli_copy
Common command feedback, validation messages, continuation/confirmation language, and suggestions headings. Values are JSON strings or arrays. Refresh the page to read edited shared copy; each new command fetches its published definition without caching. A minimal emergency message remains in code for when the registry itself is unreachable.

## public.cli_account_plans
Server-controlled account entitlements: user_id, plan_key, status, active_until. Users may read their own row but cannot set their own plan. Paid content is accessible only for a verified authenticated account with status active, an unexpired period, and an allowed plan. No subscription billing integration is wired yet, and no live subscriptions or paid assignments are invented.

## API
GET /api/cli-command?command=/gs resolves canonical names or aliases and returns the published definition for an eligible account.
GET /api/cli-command?app=<app-key> returns all eligible published commands tied to an app.
GET /api/cli-command?copy=1 returns shared copy.
Authorization is enforced by Supabase row-level security, not frontend appearance. A denied request returns a temporary typed refusal; custom negative feedback will be designed later.

Existing commands remain free. Get started, continue, help, plans, yes, and no are public; profile/payment/plan editing and add payment require an account. No app-specific command associations have been supplied yet.
