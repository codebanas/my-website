# Project preferences

- **Test-first, automatic Vercel publishing (replaces local-only approval workflow; Robert approved 2026-12-27):** Make and test requested Codebanas website changes locally where feasible (Next.js at `http://localhost:3000`, AR robot at `/ar`, project path `C:\git\my-website\rebuild` / local workspace). After relevant checks pass, commit only the requested changes to GitHub, push to `main`, and verify the linked Vercel production deployment at codebanas.com without asking for per-change approval. Preserve existing designs, components and functions; keep unverified AR functionality marked as needing testing and report any outstanding visual/device checks. Pause for conflicts, failing checks, destructive or unrequested changes, paid upgrades, or explicit user instructions to keep work local. Never overwrite another agent’s work or bypass branch protection.
- Use the website's default font family for text implemented from Figma, even when the design specifies a different font, unless the user requests a font override.
- Use `#EADB99` for error, warning, and informational feedback. Reuse the `--color-feedback` token in the rebuild app. Keep activity labels such as `Typing...` in their original text color.
- Clear stale form feedback on edit. Validate edited fields on blur and show a field-specific error 8 px below its field.
- Use the compact neutral gray `HighlightChip` for inline commands and contact details and unboxed `{{ }}` text for non-command highlights. Use regular-weight, full-opacity text for highlights with no copy behavior, icons, or underlines and the shared 1.75 body line height for surrounding prose.
- For any CLI flow that must be finished before switching commands, set `requiresCompletion: true` on its command definition and wire its completion callback to mark the result finished. Submitting the active form with `/c` dismisses any pending leave dialog and runs normal validation. Reuse the shared `/y` and `/n` confirmation dialog and its scroll positioning above the command box. If a different command is submitted while confirmation is pending, keep the same dialog and briefly shake its entire wrapper, respecting reduced motion.
- On screens 640px wide or narrower, hide scrollbar indicators across all pages and scrollable components, including nested scroll areas. Keep scrolling enabled and use the existing mobile breakpoint in `rebuild/app/globals.css`.
- Use `var(--text-size-32)` for the 32px typography size on current and future screens. The shared token becomes 28px at viewport widths of 640px or less.
- For future CLI results, type out all displayed text in reading order using `useTypedLength`, including slash labels, headings, instructions, field labels and placeholders, and action labels. Reveal controls when their text is complete and respect reduced motion.
- Keep the prior highlight palette available for future requests. Informational text `#6B83E1` on `#2848C4` at 20%, confirmation text `#CAA5FB` on `#8A38F5` at 20%, unsuccessful outcome text `#F9868D` on the same color at 20%, and original mint text `#99EAB2` on the same color at 25%.
- CLI input fields should be focusable and editable as soon as their labels and placeholders finish typing. Disable them only for an explicit read-only state or while an action is submitting. Preview card fields are for test data and must never transmit or persist the values.
- Keep CLI results free of ASCII artwork.
- For every CLI workflow, recognize repeated submissions of the active command by canonical name and shortcut. Preserve the active result and show one separate typed notice beneath it, with 24px spacing. On later repeats of that active command, keep the notice mounted and briefly shake it side to side instead of appending or retyping it. Respect reduced motion.
- Add a visible success message or badge only when the user explicitly requests it for that specific location or flow.
- When a CLI form already displays validation errors, keep the messages mounted on resubmit and briefly shake the visible errors side to side in staggered order. Use `shakeValidationFeedback` and respect reduced motion. Clear a field’s error when the user edits that field.
- Place loading indicators for `/c` and similar CLI actions immediately before the instruction containing the action shortcut. Reuse `ActionSpinner` and keep command labels free of loading indicators.
- Apply validation and duplicate-command feedback at every viewport size, including mobile Chrome. Before shaking, bring the first feedback target into view if it is behind the header, the command box, or outside the visual viewport.
- Use `--color-text` (`#F5F5F5`) as the shared text color. Body text, command labels, and pricing labels use 16px regular. Headings use the shared 16px size at semibold. Command labels and `/monthly` use 60% opacity. Preserve error typography and color.

- Follow a strict 4px layout grid for all Codebanas designs: use multiples of 4px (0, 4, 8, 12, 16, 20, 24, 28, 32, etc.) for padding, margins, gaps, fixed component sizes and corner radii. Preserve intentional typography sizes, proportional artwork, 1px borders, focus indicators, optical alignment, responsive/fluid sizing and fully rounded pills; these are not layout-grid violations. Before implementing future design requests that conflict with the 4px grid, tell the user the proposed value is off-grid and suggest the nearest suitable grid value. Do not silently introduce off-grid layout values.

- Keep all icons consistent throughout the site (and matching their source components in Figma).
- Icon buttons on the page/nav background use `24px × 24px` icons inside `36px × 36px` pill wrappers and lock their hover highlight to `var(--typebox-tint)` so they update automatically with the typebox color. Controls sitting on or inside the typebox surface use a lighter hover highlight (`var(--background-interactive-hover)`) while passing contrast checks for the icon or text inside.

## Shared AI development workflow (ChatGPT, Gemini, Antigravity)

Scope: this repository (`codebanas/my-website`) is the Next.js website; keep the separate `codebanas/Codebanas-App` mobile project and its instructions separate. GitHub is the shared source of truth for this website, not any one assistant's chat history. Preserve the project preferences above and use existing tokens and components; do not import conflicting mobile design rules.

### Before starting work
- Check the current branch, latest remote commits, working tree status and any uncommitted work. Synchronize with the latest changes without discarding local work, forcing a push or resetting others' changes. If repository access or synchronization is unavailable, stop and explain the blocker rather than assuming the latest state.
- Read `AGENTS.md`, `CHANGELOG.md`, and `TASKS.md` from the current repository. Inspect the relevant implementation and recent changes before editing.
- Check ongoing tasks, open work and affected files for overlap. Record the task, responsible AI, scope and branch in `TASKS.md` when starting work; coordinate or report conflicts instead of overwriting another agent's work.
- Use a separate branch (and an isolated worktree when available) for simultaneous coding tasks. Reconcile against the latest upstream before merging; never merge another agent's work without appropriate authorization.

### While working
- Preserve approved designs, existing behavior and shared Codebanas design rules. Do not revert other agents' changes without authorization. Reuse shared components and tokens and avoid duplicate implementations or unnecessary dependencies.
- Keep changes scoped to the task. Protect secrets, credentials and personal data; never put them in repository memory files, logs or commits. Use least privilege and appropriate development/test environments for database or deployment changes.
- When encountering a conflict, unclear requirement, or risky production change, report it instead of silently overriding project state. Do not bypass safeguards.

### After completing work
- Run relevant tests and validation; review the resulting diff, including design rules, before committing. Report any verification that could not be performed.
- Update `TASKS.md` with completed, pending, ongoing or blocked status, responsible AI, and next steps. Update `CHANGELOG.md` with the date, responsible AI, affected files, summary and commit reference (a follow-up or relevant code commit reference if a changelog commit cannot reference itself).
- When the user establishes a new permanent website preference, append or carefully merge it into `AGENTS.md` without removing unrelated rules.
- Commit and push requested, tested website changes under the automatic Vercel publishing preference above; do not bypass branch protection or publish out-of-scope changes. Verify deployment when applicable and report what changed, what was tested, and unresolved issues.
- These shared files are the cross-agent project memory. Read their current versions when resuming work; private chats and uncommitted changes are not automatically synchronized. Do not claim access, synchronization, tests, or deployment success unless actually verified.

## Inventory disclosure

- Clicking the Inventory toolbar button only opens or closes its panel (including normal focus restoration); it must not run command-flow checks, append messages, change menus or interrupt in-flight Vayn results. Keep typed Inventory intents and command safeguards separate, preserve the approved overlay appearance and keep the conversation stationary.

- Opening Inventory must not hide, reset, or reposition the home-screen 3D Vayn avatar; only the Ask Vayn composer input is hidden. Normal menu/results visibility is unchanged.

- Inventory search uses the search icon on the left and the existing trash icon on the right. Trash toggles multi-select with brand-blue checkboxes and a live selected count. While Inventory is open, replace the submit arrow with the existing tick and disable it until items are selected. Confirmation is a separate local action, never a Vayn submission. Until connected inventory data is implemented, deletion affects only the current page's preview rows, reset on reload; no account/database deletion.

- Keep Inventory selection boxes 16px square, smaller than 20px icons; preserve 12px row/search gaps and 36px desktop/44px mobile row heights. The entire selection row remains clickable, and the 408px overlay cap preserves the fixed composer and results position.

## Vayn results scrolling

- On each composer submission, anchor the latest user message once, 24px below the navigation. Do not continuously scroll or snap while Vayn's response loads/types, including when a user manually scrolls. Let responses grow behind the fixed composer and retain the shared 32px end gap at the bottom of long results. Short responses retain only enough extra space to keep the latest message anchored. Explicit user-triggered validation/field reveal and suggestions may still bring their targets into view. Inventory overlays must not alter result positioning.

## Vayn AI scope

- Vayn is exclusively a Codebanas operating assistant, not a general-purpose chatbot. Keep V1 browser-local with no external AI API; use the registered CLI command flows and Inventory availability feedback rather than generating competing interfaces. Never log natural-language inputs or allow the classifier to invent commands, account data or consent. Ask for clarification when uncertain. Vayn is the only user-facing mode; explicit CLI commands remain supported. Preserve server-side authorization and existing confirmation and form validation. Treat curated datasets as non-sensitive; do not train on real user inputs without explicit approval and a suitable privacy process.

## Vayn V2 — optional cloud inference

- Keep V1 local as the primary resolver. Gemma 4 (`@cf/google/gemma-4-26b-a4b-it`) on Cloudflare Workers AI is the approved fallback for eligible unresolved Codebanas intent only. Treat model output as untrusted: permit only the fixed intent allowlist, never generated commands, approval, form submission, account details or arbitrary prose. Preserve the existing command guards and local fallback. Do not send conversation history, form data, account identifiers or arbitrary free-form text to the model; the shared cloud vocabulary gate is mandatory. No input or provider-response logs. Store credentials exclusively in server-only environment variables. Keep the free plan; do not upgrade or enable billable usage without the user's authorization. The model/provider should remain replaceable.

## WebAR rendering & lighting (`XR8.Threejs`)

- **Always keep `RoomEnvironment` + `PMREMGenerator` active** in `rebuild/app/ar/ar-harness.js` (`scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture`). During the 2026-12-26 mobile-realism integration, removing `RoomEnvironment` caused both the robot and a plain `MeshStandardMaterial` diagnostic sphere to render completely black with `AmbientLight = 0` on iPhone Safari (and flat dark red with `AmbientLight = 1.1`), proving that `XR8.Threejs` requires `RoomEnvironment` PMREM for 3D PBR shading.
- When pairing `RoomEnvironment` with `ar-mobile-realism.mjs`, pass `reflection: false` to `createMobileRobotLook({ scene, renderer, reflection: false })` so CG's probe doesn't overwrite `scene.environment`, while keeping its 3 soft contact blobs in real-world XR8 mode only and its light definitions (ensure `targetHemi`/`targetKey` always match initial `hemi`/`key` intensities).
- When removing legacy shadow planes, remove any early-return null checks referencing `shadowPlaneRef.current` inside `handleCanvasClick` so tap-to-place still sets `bot.visible = true`.

<!-- CG-AR-DESKTOP-PREVIEW-2026-12-27 -->
### AR presentation modes
- Large mouse/trackpad displays use a separate interactive 3D studio camera; use the former aerial zoom-out framing as the permanent 100% preview baseline (68% of the earlier 78%-height framing, about 53% of full viewport height). Do not refit for animation state; retain manual 75–120% zoom relative to the new baseline. The desktop canvas and floor fill the entire viewport; HUD visibility must never affect camera framing. Keep desktop zoom independent of the physical robot scale.
- Small/touch-first devices retain the real XR8 tracking and physical placement pipeline. Do not apply desktop framing/zoom to mobile AR. Keep the shared animation, personality, appearance, eye, and gesture controllers intact.

- Public appearance is fixed to Shaggy Fur, length/density 100%, detail/sway 50%, groom 0°, sheen 0%, motion on; use High (8 shells) for large fine-pointer desktop preview, Balanced (4 shells) for mobile/touch-first AR. Default linear gradient #A84032 → #F3A66C, angle 0°, midpoint 50%. Only gradient controls, randomize pair, swap pair, and reset gradient are exposed. Keep the general renderer/preset API for future work. Preserve PMREM/rig/clips.

- Desktop drag orbits the camera, not the robot anchor: horizontal 360° level yaw; vertical drag inverted: downward drag raises elevation from the original 5.57° position to a 70° cap (enough for the existing overhead Fall_Back reaction), and upward drag returns to the original level. Preserve camera-directed personality turns and recovery, consume drag-ending clicks, retain ordinary limb taps, zoom, HUD and mobile XR8 gestures. Reset restores front/original elevation.

- Match the desktop AR studio floor and backdrop to the inherited main-site `--dark` token (currently #000000). Use an unlit, non-tone-mapped visible floor so lighting cannot make it gray; preserve the RoomEnvironment reflection probe and robot illumination.

- Desktop overhead-triggered falls automatically recover after the fall clip completes and one second in the lying pose, regardless of azimuth/elevation. No repeat fall until camera elevation from the anchor drops below 45°. Preserve manual tap knockdown recovery and original mobile camera-return recovery.

- Desktop AR cursor: use the existing clickable posed-mesh hit test for a hand pointer on Vayn, grab on the surrounding canvas, and grabbing during camera drag. Refresh while the model moves, and leave touch/HUD controls unchanged.

- Desktop studio on the dark background allocates no contact shadow meshes; real-world XR8 retains all three contact shadows and both modes retain PBR lighting. Desktop mouse limb clicks begin immediately, double clicks resolve after a 220ms combo gap, and triple clicks trigger as soon as the third click lands. A later flip replaces the provisional limb reaction. Keep the original 320ms mobile tap timing and suppress only the click generated by a desktop drag, not a subsequent genuine press.

- After 15 seconds of inactivity, Vayn randomly chooses a one-hand wave, two-hand wave, left arm tap reaction, right arm tap reaction, left foot tap reaction, right foot tap reaction, or sit. Reuse the existing additive limb-poke layer, and never choose head/body taps, falls, solo yoga, looking around or turning as random idle actions. Wait 5 seconds after the full routine completes before choosing another; avoid immediate repeats. Idle sitting always includes standing back up first. User interactions and camera motion restart the 15-second timer; preserve existing requested gestures, walking, falls and recovery. Fan the seated upper arms outward around the model's vertical axis so the hands spread behind him without lowering them. Apply to desktop and real-world AR.

- Desktop preview keyboard: Space uses the existing Jump_360 animation; C toggles sit/stand; holding Ctrl for 250ms falls and stays down until release, then recovers. WASD is game-style walking only, with W/A/S/D mapped to original back/left/front/right. A tap starts a directional step (including a natural pivot if needed); holding keeps walking, changing direction steers the same gait, and releasing settles the feet. The latest held direction wins; no separate tap-to-turn or three-step cap. Keep walking within the studio movement boundary and retain the chosen heading until camera drag resumes automatic camera-directed turns. Ignore editable/focused button controls and modifier shortcuts; clear holds on blur/reset. Preserve mobile pinch movement. Desktop mouse head-only tracking is limited to 20° while front-facing, normally standing, outside the entire posed avatar, off HUD and not pressing/dragging, performing, poking or in the randomized idle cycle; mobile camera tracking is unchanged.

- Desktop mouse wheel: scroll up takes one forward advancing step, scroll down one backward advancing step, then close the stance with the other foot. Only accept when front-facing to the camera, normally standing and not performing, poking, walking, in idle routines, pressing/dragging, or using manual head controls. Ignore wheel during a step, do not queue scrolls, and respect browser modifier/pinch gestures. Return head to neutral on scroll, suppress pointer head tracking through the step and until the next genuine mouse move.
- All current and future Vayn animation/locomotion states must use the common outgoing-pose transition layer (180ms smoothstep position/quaternion/morph blend from the previous displayed pose; root rebased on turn commits). Avoid hard mixer switches, T-poses, sudden head snaps, doubled turn yaw or abrupt procedural gait boundaries. Keep input responsive and keep the existing foot-planting, recovery, idle timing and XR8 behavior. Test continuity at any added animation/state boundaries on the actual rig, plus visual acceptance on desktop/physical mobile when possible.
