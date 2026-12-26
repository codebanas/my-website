# Changelog

All notable changes to **Codebanas** (`codebanas/my-website`) are documented in this file.
Maintained by the shared AI development team: **ChatGPT**, **Gemini**, and **Antigravity**.

## Format
Each entry records:
- **Date** (YYYY-MM-DD)
- **Responsible AI** (`ChatGPT` | `Gemini` | `Antigravity` | `User`)
- **Affected Files**
- **Commit Reference**
- **Summary**

---

## 2026-12-25 — AR robot stability and interaction fixes
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `9fe0e156e35b9e51a742567d0b0d3aa5f02f7051`
- **Summary:** Preserve the current AR robot, self-hosted 8th Wall pipeline and dark HUD. Fix four broken directional controls using shortest-path anchor rotation (the current GLB has five full-body clips and no Turn clips). Prevent early/invalid placement, show only valid projected reticles, normalize the robot independently of animation, retain its world anchor, synchronize scale/shadow and block overlapping idle animations. Add Stop/Cancel, retry, startup timeout, context-loss handling and resource cleanup. Preview `dpl_6cdrdGcLc5bb5SNzxY45YCewqYTR` READY; route HTTP 200; local mocked interaction checks using real asset clip metadata passed. Physical iOS/Android tracking, camera and lighting remain unverified; projected surface is not true desk detection. No backend, asset or billing changes.

## 2026-12-25 — Self-hosted 8th Wall Open Source 6DoF SLAM on `/ar`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/xr/*`, `rebuild/app/ar/ar-harness.js`, `CHANGELOG.md`, `TASKS.md`
- **Summary:** Extracted the official 8th Wall Open Source `xr-standalone.zip` engine (`xr.js`, `xr-slam.js`, and `resources/`) into `rebuild/public/xr/` so it is self-hosted directly on Vercel with zero API keys or fees. Wired `XR8.GlTextureRenderer`, `XR8.Threejs`, and `XR8.XrController` into `/ar` so the reticle tracks real-world desk surfaces in 6DoF and the Vayn mini bot stays anchored when moving the phone, keeping the 100% custom dark-mode CLI/HUD.

## 2026-12-25 — WebAR desk-placement test harness (`/ar`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/page.js`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Branch `feat/webar-desk-harness`
- **Summary:** Built a standalone dark-mode CLI/HUD WebAR desk-placement test harness at `/ar` (`#050505` surface, `#141414` panels, `#99EAB2` mint accents, `4px` grid). Single `Start AR` button handles iOS `DeviceMotionEvent.requestPermission()` and `getUserMedia` camera access. Renders existing repo `.glb` assets (`vayn-eight-arm.glb`, `vayn-radial.glb`, `vayn-spherical.glb`) at normalized `0.15m` desk scale with a pulsing mint placement reticle, soft contact shadow plane, tap-to-reposition, scale slider (`0.08m`–`0.30m`), load-time telemetry, and graceful fallback states for insecure origins, denied permissions, or missing assets. Verified via Vercel API that `ar.codebanas.com` is not yet attached to project `codebanas` (DNS/TLS gate pending). Physical iOS Safari and Android Chrome desk-texture testing pending.

## 2026-12-23 — Inventory spacing refinements
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/command.module.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `0be99e0f4beeb1238153b0c5de1920d2cde739ba`
- **Summary:** Reduce checkboxes to 16px and internal tick to 12px with unchanged 20px icons. Increase horizontal gaps to 12px, desktop row height to 36px, search header vertical padding to 12px, list top gap to 4px, overlay cap to 408px. Preserve 44px mobile rows, fixed toolbar, fade and existing behavior. Preview `dpl_J1vdwgif1FGz6M8qi3BZ9g377W2b` and production `dpl_V9TNHf1j79oXrqUnJnKFnqP2VR4x` READY. Live desktop measured 402px panel, 36px rows and 12px gaps; all seven checkboxes 16px, selected color #2848C4, active tick and visible avatar. Mobile not independently tested.

## 2026-12-23 — Inventory selection and delete controls
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `30cae37cbdf609fd64e33a9103257286e958bc76`
- **Summary:** Search icon left, reused trash right, selection mode with brand-blue native checkboxes and live count, separate tick action disabled until selection. Confirmation removes selected preview rows in page state only; cancel/close clears selection and reload restores rows. Preview `dpl_CwfuQBWMFqE9vk2DepAeCoy8ox99` and production `dpl_DwTCJNTTNSPwzfLchEXaMdppULvD` READY. Live desktop verified 0→2→1 count, exact #2848C4, enabled/disabled states, selective confirmation, cancellation, reset on reload, restored normal composer and preserved avatar. Mobile not independently tested. No backend or plan changes.

## 2026-12-23 — Keep Vayn avatar visible during Inventory disclosure
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `b907a38f5111890f0cf11674abf7700fa3f52b69`
- **Summary:** Remove Inventory from avatar visibility conditions; keep existing menu/results visibility and overlay positioning, hide only Ask Vayn input. Preview `dpl_DGQcefqch7ziBfKTrzqrEcZstMEz` and production `dpl_5EQc5f488r2XYAmXsQEwwuvF4Jg6` READY. Live desktop visually verified avatar remains in place on open and close, input restores on close. Mobile not independently tested. No backend or billing changes. Supersedes prior avatar hiding.

## 2026-12-23 — Independent Inventory disclosure
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `9f93714c53700dbb25f68bced714d520e5fdb959`
- **Summary:** Button opening only toggles local panel state, bypassing old Apps-linked command checks, notices, menu/typing resets; closure restores focus. Guarded text Intent path remains separate and background command completion preserves the overlay. No changes to design, search, result geometry or backend. Preview `dpl_4iW2ukxzt2kqHJ6TEpvFPS12aM7u` and production `dpl_GM33mcgok24v8opHrdqtyrMhepdv` READY. Live desktop opened/closed/reopened Inventory over unfinished /getstarted with no extra message, warning or form modification. Mobile and delayed cloud inference not independently tested.

## 2026-12-23 — Vayn message-anchored results
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/command.module.css`, `rebuild/app/globals.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `992fff305aa5e3dedc242fb99548abc2a76b4fbc`
- **Summary:** One-time anchor each submitted user message 24px below nav, remove automatic continuous result/next-step following, add dynamic tail space for short/pending responses that is consumed as content grows. ResizeObserver only updates spacing; disable browser scroll anchoring. Long results extend behind composer and rest 32px above it at bottom. Keep existing explicit validation and suggestion reveals. Preview `dpl_43o2p5DwhnESY77hvjbKaqAWAKws` and production `dpl_FUXZ23sZx8WLWy9LzWbpSVWFvqyH` READY. Desktop `/help` and `/plans` anchored at y=100, scroll stayed 270 as response began, manually scrolled up to 0 and remained there, bottom scroll=390 and measured gap exactly 32px. Mobile not independently tested. No plan/backend changes.

## 2026-12-23 — Compact Inventory overlay
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `1ad32b7582ec760958c9ec42868e73cecb6c02ae`
- **Summary:** Absolute overlay preserves composer footprint; 368px cap, 32px bottom fade using typebox tint, 16px search and 20px icons. Hide Vayn avatar and input while open, preserve drafts, disable hidden submit. Live desktop verified 362px overlay, matching icons/search, search clear, 128px empty art and identical results/composer geometry, scroll offset and padding. Preview and production READY. Mobile not independently tested; no backend or plan changes.

## 2026-12-23 — Thinner Inventory outline
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/public/cli/inventory/empty.svg`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `4afdcec3f3b5ceceecea371a5659a7d93f1a1d15`
- **Summary:** Add 4-unit black strokes with round joins to original mask paths in the 512-unit SVG viewBox: a transparent inset of 0.5 CSS px per edge at 128px. Preserve all original path geometries, transparent cutouts, shared white color and layout. Cache-bust with `?v=outline-inset-05`. Local 128px visual comparison passed; preview `dpl_PD2EPkrjj2AUYt91yJMGqCL6NyFd` and production `dpl_D8d3oxw5popdYEq1EGrjtLwTAu6M` READY. Live desktop verified 128×128px, rgb(250,250,250), new mask URL and visible thinner art. Mobile not independently tested. No backend or plan changes. Gemini and Antigravity should pull main before continuing.

## 2026-12-23 — Inventory outline production deployment
- **Responsible AI:** ChatGPT
- **Affected Files:** `TASKS.md`, `CHANGELOG.md` (deployment of previous code)
- **Commit Reference:** `97046ad619ca7c811a93aab2800ba0444b6e269e`
- **Summary:** Retried after Vercel build-rate-limit cleared; production deployment `dpl_J1WCq43Rbun2qPwfsqa3uwQFpxBt` READY, `codebanas.com` alias confirmed. Hobby plan retained; no upgrade or payment. Browser visual/mobile verification remains pending.

## 2026-12-23 — Inventory 128px monochrome outline
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `rebuild/public/cli/inventory/empty.svg`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `0f9f46ae9681821f39c46098db88ad347ae3d6c7`
- **Summary:** Preserve all 27 original path geometries; use internal luminance mask so 14 original black shapes are transparent cutouts. Render as a 128px square decorative CSS mask with background var(--color-text), no separate hardcoded visible color, cache-busted URL. Preserve spacing and search motion. Locally rendered in Inkscape at 128px and verified alpha transparency and visual outline on panel color. Merged into main. Preview and production GitHub Vercel checks failed due account build rate limit; no new deployment or live/mobile verification. No plan changes. AI team should pull main, deploy when capacity returns and verify live before reporting completion.

## 2026-12-23 — Inventory search motion
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `d9995ca0f571f122ba868c90fe30745ad1768a11`
- **Summary:** Animate the empty Vayn input row and its 28px toolbar gap to zero while Inventory searches, then restore smoothly on clearing. 240ms easing for layout and 140/180ms opacity, delay visibility until collapse finishes to remove hidden field from keyboard navigation. Do not hide or erase existing drafts. Natural Inventory result height measured independently using ResizeObserver, animate 240ms without fixed row-height assumptions; bottom-align during resizing while preserving scrolling. Respect prefers-reduced-motion. Preview and production READY. Desktop live measurement confirms intermediate transition, row/gap 28→0→28px, opacity 1→0→1, results 264→48→264px, toolbar y=826 throughout; no-results and draft preservation verified, all seven rows restored. Mobile not independently tested. No backend, model, or billing changes. Gemini and Antigravity should pull latest main and read shared files before editing; keep the corrected Inventory arrows, original empty art and no visible Delete control.

## 2026-12-23 — Inventory empty state and disclosure correction
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `rebuild/public/cli/inventory/empty.svg`, removed `rebuild/public/cli/inventory/delete-key-label.svg`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `4cc8f5769f5d4d69e5d08caf78a32769a1ca9541`
- **Summary:** Remove visible Delete control and unused asset, preserve physical Delete scoped to search. Hide only Ask Vayn placeholder when searching, restore on clear/close. Correct disclosure arrow to up when collapsed and down when expanded. Display supplied original 80px-square empty artwork centered above No matching attributes with 12px gap, 16px top/side and 24px bottom padding. Preview and production READY. Live desktop verified both rotations, absence of key, artwork rendered/loaded at 80px, placeholder opacity 0 while searching and 1 after physical Delete, and restored seven rows. Mobile not independently tested; no backend changes.

## 2026-12-23 — Inventory disclosure and Delete key
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `rebuild/public/cli/inventory/delete-key-label.svg`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `10c30aa1a6c102476c9b416cb9c897c4614f0918`
- **Summary:** Remove Inventory active/hover background and top X; preserve keyboard focus indication. Reuse row chevron rotated down when collapsed and up when expanded. Show adapted original Delete artwork only for nonempty search; 28px height, original 146:88 aspect ratio, shared neutral colors. Mouse click and physical Delete while search or key focused clear query and restore search focus, without changing ordinary Backspace or composer text. Preview and production READY. Desktop verified transparent button, rotation, key dimensions, search filtering, click and physical Delete clearing, restored rows and focus. Mobile not independently tested; no backend changes.

## 2026-12-23 — Inventory above composer controls
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `e516989572adf6ffe3eb0c8a19d519703a876315`
- **Summary:** Inventory expands above the original composer body on the same surface instead of replacing it. Preserves draft and bottom controls, adds Inventory toggle and active highlight; command submission or sign-in closes the panel. Search and detail logic remain unchanged. Preview and production READY. Live desktop confirmed identical message/Inventory/submit coordinates, draft retention, search, and toggle closure. Mobile not independently tested. No backend changes.

## 2026-12-23 — Inventory search heading
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/inventory-panel.js`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `7b6809348748249685dd5cf8169862ba8751a896`
- **Summary:** Simplified Inventory to a borderless editable Search inventory heading, using Vayn's 28px regular typography and original placeholder token, 24px vertical padding and no redundant visible labels or divider. Preserved close, search/clear, attribute list and detail behavior. Preview and production READY; desktop layout, search, clear and close verified. No backend changes; mobile not independently tested.

## 2026-12-23 — Inventory expanded typebox
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `inventory-panel.js`, `command.module.css`, `rebuild/public/cli/inventory/*.svg`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `27ddc8fc98789b69579e89cc697677d0cff691eb`
- **Summary:** Implement Figma node 6234:3 inside the existing Vayn typebox using shared dark surface, white-opacity text, Geist, 4px layout rhythm, original 16px icons and hover/focus feedback. Opening preserves results and composer draft; closing restores the previous typebox with keyboard focus. Attribute search, drill-down, add/remove local filter values, real selection counts, and Escape/back are interactive. No inventory source is connected; no filter values persist, are transmitted or change the database. Existing workflow guards preserved. All 10 remote assets match the original downloaded Figma icons; preview and production READY (`8b77438946132f5b723b293295fc1fbecf7c1589`). Live desktop verified opening, search/clear, attribute drill-down, adding a test criterion and its count, back, hover, X/Escape closure, draft preservation and restored focus. Mobile interactions not independently tested.

## 2026-12-23 — Vayn phonetic intent recognition
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/vayn-ai/cloud-intent.mjs`, `evaluate-cloud.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `0f226424e5314b3bf7425c99a69eeb7fd72f59f1`
- **Summary:** Add conservative, unambiguous phonetic matching against an approved action vocabulary before sending cloud requests. Canonicalize unknown spellings locally; never transmit unmatched tokens. Recheck safety filters on canonical text. Added synthetic pronunciation/spelling and sensitive/out-of-scope regression fixtures; 45 phrase, 18 workflow and provider mock tests passed. No UI, credential, workflow or billing changes. Production READY (`7920778f425ad80e1f39934f78844c8cd5c6ea92`); live `Kriat n akount` opened `/getstarted` and displayed the onboarding fields. No form data submitted.

## 2026-12-23 — Gemma production inference follow-up
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/vayn-ai/gemma-server.mjs`, `evaluate-cloud.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `c9c4f92bcff8ea4cbbd69971915ff510072a2795`
- **Summary:** First production test of "Cret n acc" returned clarification. Disable extended reasoning using documented Gemma settings, allow up to 64 completion tokens, and log only fixed failure categories and HTTP status (no input, credentials or provider body). Local 45 phrase, 18 workflow and provider mock checks passed. Production deployment READY (`8a23a9ab5487f0bded4c01215991844aad681400`); live `Cret n acc` submission correctly opened `/getstarted`. No account details submitted.

## 2026-12-23 — Vayn V2 cloud-assisted intent recognition
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/vayn-ai/cloud-intent.mjs`, `gemma-server.mjs`, `evaluate-cloud.mjs`, `rebuild/app/api/vayn/intent/route.js`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `932fe3bf2f498421ecb1eddb331a430e933e17bf`
- **Summary:** Added Gemma 4 on Cloudflare Workers AI as an optional server-side fallback when V1 cannot resolve a safe, bounded Codebanas phrase. Only the existing six navigation intents are accepted; no confirmations, free-form answers, form/account data or input persistence. Explicit commands and existing completion/duplicate guards remain unchanged. Credentials are server-only; keep Workers AI free plan. Unit/mock checks and V1 regressions passed; live inference requires production verification.

## 2026-12-22 — Vayn submitted-message bubbles
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/command.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `6151057d135120b14a061cf8d66fb3fa9fa55e1e`
- **Summary:** Submitted composer text is displayed immediately before its response in the existing result stream (starting at the top), right-aligned and content-fit up to 75% of the typebox width, with automatic height and long-word wrapping. Uses the shared typebox radius and brand-color tokens (7.15:1 text contrast). No database, input logging, model or API changes. Vercel preview READY; regression suite 45/45 phrases and 18 workflow checks.

## 2026-12-22 — Vayn-only interface and Inventory
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/home-page.js`, `rebuild/app/vayn-viewer.js`, `rebuild/app/vayn-ai/*`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `f165843e7ce8b3d937abafbc1a248b13b2e99bb8` (homepage), `8b9f021e8c0b5d2419e6f79268a458c9928ce03b` (intent routing)
- **Summary:** Vayn is the only mode; removed the CLI switch and illustrative Apps screen, renamed the control Inventory and kept availability feedback until real inventory is built. Reused intro/ready/typing headings, introduced a two-second greeting, and moved directly to the results layout on submissions. Existing explicit commands, authentication, approvals and forms remain intact. 45 phrase and 18 workflow checks passed; preview build READY.

## 2026-12-22 — Vayn V1 browser-local AI
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/vayn-ai/*`, `rebuild/app/home-page.js`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `36b202fb0d681a52076ae8d048b1efd7b12b0feb` (runtime integration)
- **Summary:** Trained a seven-class linear intent classifier on 830 synthetic examples, with JS inference from learned weights, scope filtering, and ambiguity safeguards. Vayn mode maps text to existing signup, profile edit, add payment, plans, help and Apps flows; explicit slash commands and active-form validation remain intact. 45 phrase checks and 13 context/command assertions passed locally, and Vercel preview build was READY. No external AI API, database migration or natural-language data collection; general-purpose Q&A and automatic learning remain out of scope.

## 2026-12-22 — Smaller browser tab favicon
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/public/favicon-dark.svg`, `rebuild/public/favicon-light.svg`, `rebuild/app/icon.svg`, `rebuild/app/theme-favicon.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** `99b7bf4f5dd6401a1ea77f948468e5e62de0f876` (final favicon code commit)
- **Summary:** Added transparent padding to the existing light, dark, and automatic favicon variants, shrinking the mark by 10% relative to its previous rendering while preserving the 32px canvas, logo geometry, and adaptive colors. Updated the theme cache key; verified asset contents on GitHub. No in-page branding changed.

## 2026-12-22 — Shared workflow completion
- **Responsible AI:** ChatGPT
- **Affected Files:** `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit References:** `1169238ce79bb9c70a9b9410a6e26db34870731f` (workflow rules), `0411c95fd265cda370136654e9b4bc1ae6f757ac` (task tracker); this entry is recorded in the subsequent changelog commit.
- **Summary:** Completed Gemini's pending shared AI team setup. Preserved all existing website preferences and added cross-agent synchronization, branching, task tracking, safety, validation and reporting requirements. Closed the pending setup and retained the separate mobile app documentation. Documentation-only changes; no website code or design modified.

## 2026-12-22
- **Responsible AI:** Gemini
- **Affected Files:** `CHANGELOG.md`, `TASKS.md`
- **Commit:** `fae0d5dc1b70b43c745a0d2dd426f7dd36ebadf5` (initial shared memory setup for `codebanas/my-website`)
- **Summary:** Established shared AI team project memory files (`CHANGELOG.md` and `TASKS.md`) in the repository root. Preserved existing `AGENTS.md` untouched (SHA `27def8d8e9478f2e61ae5371c04c04d2d2a26b57`). No website code was modified.

## Recent Website Commits (Pre-Setup Reference)
- `a0965c69ec8343e2040fce25328f525db4eff920` (2026-12-22) — Ensure standalone command errors also use 12px
- `48316b9d933a69733026238b310393c39bb7d1aa` (2026-12-22) — Set command result error text to 12px
- `589087340db286f5476827f448b30f9074c233ae` (2026-12-21) — Improve catalog readability and add expandable All apps list
- `4528fb216b72439bec9298b4a589c13532947b30` (2026-12-21) — Restore mobile pull-to-refresh for embedded browsers
- `99934f3a0d3ac7d22b3d157d0c100a114d354bf4` (2026-12-21) — Add app categories, publishers and row actions to catalog
- `7d84beda764a296be1425cbf8da4c9ac943d6315` (2026-12-21) — Move apps catalog into command results with grouped list
- `47a2fae24e44e968bc810d39a96891b6c9942e43` (2026-12-21) — Close app drawer with Apps toggle or outside click
- `815c88436da16a5ba473830e727545930aa8fecf` (2026-12-21) — Add drawer grab handle and toggle inline app search
