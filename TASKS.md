# Tasks

Shared task tracker for **Codebanas** (`codebanas/my-website`), maintained by **ChatGPT**, **Gemini**, and **Antigravity**.

## Workflow Rules
- As of 2026-12-27, Robert requests automatic Vercel production publishing after relevant checks pass for requested website changes. This supersedes any earlier per-release approval notes below.
- Check this file before starting any task to avoid duplicate or conflicting work.
- Use separate branches when working simultaneously.
- Update task status and responsible AI when starting, pausing, or completing work.

---

## Ongoing Work

- [x] ChatGPT on `main` (2027-01-02) — Split interactive Banas profiles from scene personalization, keep scene labels visible and restore the preview checkout style per code. Visual and touch checks pending.

- [x] ChatGPT on `main` (2027-01-02) — Fix signed-in scene turns with baked quarter steps and directional idle. AG handoff: test scenes 19–22 on /A7K9M2 in both directions and rapidly reverse while stepping. Device verification pending.

- [x] Antigravity on `main` (2027-01-02) — Add `TURN FRONT` and `TURN BACK` to `/[code]` scene list (24 total) without modifying `ar-personality-controller.mjs` or public `/` / `/ar`.

- [x] Antigravity on `main` (2027-01-02) — Fix duplicate `<canvas>` touch props overwriting `sceneMode` swipe handlers and move debounced touch swipe listeners onto `window` for mobile `/[code]`.

- [x] Antigravity on `main` (2027-01-02) — Ensure Banas (`.arCanvas`) renders in front of all writing (including `.studioLegalLayer`) on `/[code]` (`sceneMode`).

- [x] Antigravity on `main` (2027-01-02) — Show device-specific scene switching instructions in the top notice on `/[code]` (`sceneMode`).

- [x] Antigravity on `main` (2027-01-02) — Add `ArrowLeft`/`ArrowRight` and debounced mouse wheel animation switching on `/[code]` (`sceneMode`). Color-wheel pill function next.

- [x] Antigravity on `main` (2027-01-02) — Implement `sceneMode` on `/[code]` (`BRING YOUR PERSONALITIES INTO SCENES.`, `/ <NAME> (n/22)`, Banas standing still with no idle/interactive functions, touch swipe left/right through all 22 animations, color-wheel pill kept visible). Larger-screen swipe controls & color-wheel function next.

- [x] Antigravity on `main` (2027-01-02) — Add `/[code]` signed-in studio route (6-char uppercase alphanumeric, placeholder `A7K9M2`) rendering `ArHarness` and route valid `/checkout` submit to `/A7K9M2`. Real per-user code generation & auth/Stripe wiring next.

- [x] Antigravity on `main` (2027-01-02) — Restored original navbar `BrandMark` logo (`/nav/logo-4950-100.svg?v=2`) and removed `logo-4974-73.svg`; favicon left unchanged.

- [x] Antigravity on `main` (2027-01-02) — Add required `Date of birth` (`MM / DD / YYYY`) field with `18+` validation to all `/checkout` plan forms (`FREE`, `PLUS`, `PRO`).

- [x] Antigravity on `main` (2027-01-02) — Match `/checkout` `MOST POPULAR` pill dimensions (`20px` height, `0 8px` padding, `10px` font) to `/pricing`.

- [x] Antigravity on `main` (2027-01-02) — Remove yellow `--brand-pro` tint and border from the `/checkout` `PRO` plan card so it matches the neutral styling of the other plan cards.

- [x] Antigravity on `main` (2027-01-02) — Append `Must be 18+.` to the end of the home/AR studio terms notice.

- [x] Antigravity on `main` (2027-01-02) — Return checkout `X` button to `/` and restore the saved style and open Appearance editor when checkout was opened from the home `GET BANAS` button.

- [x] Antigravity on `main` (2027-01-02) — Route home/AR studio `GET BANAS` button to `/checkout?plan=<tier>` based on `skinPlanTier(style.gradientStyle)` so the chosen style's plan is selected and ticked.

- [x] Antigravity on `main` (2027-01-02) — Restrict `/checkout` Country dropdown to `United States` only.

- [x] Antigravity on `main` (2027-01-02) — Add centered `12px` dim `/no purchase` (`FREE`) and `/billed monthly` (`PLUS`/`PRO`) sublabels under prices in `/checkout` plan cards.

- [~] Antigravity on `main` (2027-01-02) — Pin `/checkout` `.page` shell with `position: fixed; inset: 0` and `touch-action: none` on `.topBar` so the `X` button stays stationary when scrolling in Safari. Pending physical Safari verification.

- [x] Antigravity on `main` (2027-01-02) — Move `/checkout` content into a clipped `.scrollArea` (`100dvh; overflow: hidden` shell + non-scrolling `.topBar` + `.topFade`). Needed `position: fixed; inset: 0` on `.page` so Safari doesn't scroll the outer document and move `.topBar`/`X`.

- [x] Antigravity on `main` (2027-01-02) — Replace `/checkout` `::before`/`::after` top mask with real fixed `.topMask` (`120px` solid overscroll bleed, no `transform: translateZ(0)`) and `.topFade` DOM elements for Safari. Superseded by clipped scroll container above.

- [x] Antigravity on `main` (2027-01-02) — Split `/checkout` top mask into solid `background-color` `.page::before` (anchored at `top: 0` + upward `box-shadow` + `translateZ(0)`) and fading `.page::after` for iOS Safari scroll bleed. Superseded by real DOM elements above.

- [x] ChatGPT on `main` (2027-01-02) — Keep checkout top controls fully opaque through Safari scroll. Safe-area geometry checked, iPhone verification pending.

- [x] Antigravity on `main` (2027-01-02) — Move mobile `Change Plan` underlined link beside `Checkout` on the right (`<= 960px`).

- [x] Antigravity on `main` (2027-01-02) — Make Banas 3D Studio (`/ar`) the root page (`/`, `www.codebanas.com`) while keeping `/ar` and `home-page.js` intact. Build check next.

- [x] Antigravity on `main` (2027-01-02) — Show selected plan's feature bullets with Figma ticks directly below the `/checkout` `FREE | PLUS | PRO` selector row.

- [x] Antigravity on `main` (2027-01-02) — Switch dark-mode `/checkout` `FREE` CTA button to `--neutral-white` with `--neutral-black` text.

- [x] Antigravity on `main` (2027-01-02) — Match `/checkout` CTA button color to selected plan (`FREE` dark, `PLUS` `--brand-blue`, `PRO` `--brand-pro`).

- [x] Antigravity on `main` (2027-01-02) — Fix Safari top fade bleed on `/pricing` and `/checkout` (`inset: -48px 0 auto`, solid top band, `z-index: 9`).

- [x] Antigravity on `main` (2027-01-02) — Hide `Change Plan` boxes on mobile (`<= 960px`) and add underlined `Change Plan` link at top-left across from the X.

- [x] Antigravity on `main` (2027-01-02) — Slightly deepen light-mode `/checkout` input fill shade (`9%` black / `12%` hover over `--neutral-white`).

- [x] Antigravity on `main` (2027-01-02) — Make `/checkout` input fields borderless shaded surfaces by default (borders only on focus or error) in both light and dark modes.

- [x] Antigravity on `main` (2027-01-02) — Remove `ALMOST` / `THERE` animation from `/checkout`.

- [x] Antigravity on `main` (2027-01-02) — Center `$0` / `$12` / `$25` horizontally and vertically inside `/checkout` `Change Plan` cards.

- [x] Antigravity on `main` (2027-01-02) — Remove `/month` and enlarge `$0` / `$12` / `$25` (`clamp(40px, 3.6vw, 52px)`) inside `/checkout` `Change Plan` cards.

- [x] Antigravity on `main` (2027-01-02) — Remove subtitle lines inside the 3 `/checkout` `Change Plan` cards.

- [x] Antigravity on `main` (2027-01-02) — Restore `24px` `.planCol` gap on `/checkout` so plan labels/cards align with `Full name` / `John Doe → Email` and `ALMOST` / `THERE` sits `24px` directly below the boxes.

- [x] Antigravity on `main` (2027-01-02) — Add looping `ALMOST` ↔ `THERE` hero scramble animation aligned left at the bottom of `/checkout`'s left column; move tax/upgrade note directly below button (left desktop / center mobile). Build passed (13/13); visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Fill unselected `/checkout` plan select circles with `var(--theme-background)`.

- [x] Antigravity on `main` (2027-01-02) — Brighten default unselected `/checkout` `PRO` card border (`60%` dark / `64%` light `--brand-pro`).

- [x] Antigravity on `main` (2027-01-02) — Add subtle `--brand-pro` shade to `/checkout` `PRO` selector box in both light and dark modes.

- [x] Antigravity on `main` (2027-01-02) — Add `24×24px` select circle with white Figma tick (`4954-19`) on blue fill in top-right of `/checkout` plan cards.

- [x] Antigravity on `main` (2027-01-02) — Arrange `/checkout` `Change Plan` selector as a 3-column top row (`FREE | PLUS | PRO`, `144px` tall) with labels above each card and no 3D icons inside.

- [x] Antigravity on `main` (2027-01-02) — Match `/checkout` left `Change Plan` distribution pixel-for-pixel to the right input groups (`52px` heading gap, `144px` cards, `48px` gap).

- [x] Antigravity on `main` (2027-01-02) — Top-align `/checkout` layout (`justify-content: flex-start`, `align-items: start`) and make all 3 `Change Plan` cards equal height (`repeat(3, 172px)`).

- [x] Antigravity on `main` (2027-01-02) — Align `/checkout` `Change Plan` cards to exact form group heights (`172px / 172px / 144px`, `20px` gap) and lock both headings on the same line.

- [x] Antigravity on `main` (2027-01-02) — Replace `/checkout` left column with `Change Plan` stack (`FREE`, `PLUS`, `PRO` full-width cards, keeping `CheckoutDancer` files nearby), remove pill beside `Checkout`, and center the tax/upgrade note at the bottom of the page. Build passed (13/13); visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Expand `/checkout` dancer headroom (`inset: -120px 0 -32px 0`, `fitHeight = size.y * 1.48`) to prevent top fur clipping.

- [x] Antigravity on `main` (2027-01-02) — Split `/checkout` stack into 4 equal-gap rows (`HURRAY / YOU'RE / ALMOST / THERE`, `16px` gap) and fix Banas headroom + foot placement below the typography.

- [x] Antigravity on `main` (2027-01-02) — Center `/checkout` two-column layout along the viewport's middle horizontal axis (`justify-content: center`, `align-items: center`).

- [x] Antigravity on `main` (2027-01-02) — Keep full hero font size (`clamp(48px, 6vw, 112px)`) on `/checkout` stack and wrap `ALMOST THERE` instead of shrinking.

- [x] Antigravity on `main` (2027-01-02) — Equal-width `/checkout` columns (`repeat(2, minmax(0, 1fr))`, `96px` gap), aligned flush to left/right edges, with `ALMOST THERE` fitted inside its column.

- [x] Antigravity on `main` (2027-01-02) — Update `/checkout` 3-row hero stack text to `HURRAY / YOU'RE / ALMOST THERE`.

- [x] Antigravity on `main` (2027-01-02) — Add bottom fur/step padding (`footPad = size.y * 0.08`, `bottom: -32px`) so `/checkout` Banas feet never clip during dances.

- [x] Antigravity on `main` (2027-01-02) — Anchor `/checkout` Banas feet exactly `16px` below the 3rd `CHECKOUT` baseline (`camera.y = halfWorldH`, `bottom: -16px`).

- [x] Antigravity on `main` (2027-01-02) — Increase `/checkout` two-column gap from `32px` to `96px`.

- [x] Antigravity on `main` (2027-01-02) — Left-align hugging 3-row `CHECKOUT` + Banas column (`auto minmax(0, 1fr)`, `32px` gap) with Banas anchored just beneath the 3rd `CHECKOUT` baseline; right checkout form fills remaining width.

- [x] Antigravity on `main` (2027-01-02) — Show `/checkout` dancing Banas column only on screens that fit the full `1280px` hero wrapper (`>= 1344px`); skip 3D load and show centered form only on narrower screens.

- [x] Antigravity on `main` (2027-01-02) — Attach `DRACOLoader` to `/checkout` Banas dancer so `/cli/ar-robot.glb` loads and dances. Visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Show exactly 4 `CHECKOUT` rows in `/checkout` left column and fit dancing Banas strictly within the hero typography bounds.

- [x] Antigravity on `main` (2027-01-02) — Update `/checkout` to `1280px` two-column layout (`32px` gap) with repeated `CHECKOUT` hero stack and dancing 3D Banas (selected studio style, random dance from all 12 options, no controls/speaker/music) on the left. Build passed (13/13); visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Give light-mode `/checkout` inputs the same subtle fill shade as dark mode (`var(--surface-popup-control)`).

- [x] Antigravity on `main` (2027-01-02) — Update Free `/checkout` note below button to `Upgrade anytime to unlock more ways to personalize Banas.`.

- [x] Antigravity on `main` (2027-01-02) — Make `Full name` required on `/checkout`, wire `Try Banas for free` to `/checkout?plan=free` without card fields, and set Free submit button to `Start with Banas Free`. Build passed; visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Add fixed top gradient fade behind the top arrow/X on both `/pricing` and `/checkout` using `var(--theme-background)` (light & dark modes).

- [x] Antigravity on `main` (2027-01-02) — Remove preview disclaimer line below `/checkout` submit button (keeping tax/total details).

- [x] Antigravity on `main` (2027-01-02) — Replace `/checkout` top-left back arrow with top-right Figma X icon (`/nav/close-4954-22.svg?v=2`, node `4954-22`).

- [x] Antigravity on `main` (2027-01-02) — Remove `Banas` prefix from `/checkout` plan pills (`PLUS · $12 / MO`, `PRO · $25 / MO`).

- [x] Antigravity on `main` (2027-01-02) — Adjust `/checkout` Crown icon rotation to `-18deg` so it sits straight.

- [x] Antigravity on `main` (2027-01-02) — Keep `/checkout` plan pill hues on hover (shade shift only, both themes) and rotate Plus icon `-20deg` so it's an upright `+` on top of ChatGPT's `473f376`.

- [x] ChatGPT on `main` (2027-01-02) — Keep expiration and CVC side by side on small screens. Country and ZIP still stack.

- [x] ChatGPT on `main` (2027-01-02) — Limit checkout logo matching to 640px and below. Restore four logos above 640px. Both themes tested.

- [x] Antigravity on `main` (2027-01-02) — Update `/checkout` heading to `var(--text-size-32)` matching `Pricing Plans` style; add theme-aware grey (Free), blue (Plus), and amber (Pro) pills with straightened Plus/Crown 3D icons (`8px` gap) on top of ChatGPT's `3d2b71c`. Build passed; visual check pending.

- [x] ChatGPT on `main` (2027-01-02) — Show one matching checkout logo inline. Chromium checks passed in both modes, including narrow overflow.

- [x] ChatGPT on `main` (2027-01-02) — Checkout plan switch, one-use contact draft and responsive card logos. Local Chromium passed 16 transitions in both themes. Physical devices untested.

- [x] Antigravity on `main` (2027-01-02) — Promote Pro yellow `#f6ab55` to `--brand-pro` in `globals.css` and derive light-mode `--color-feedback-ink` from it (`58%` `--brand-pro` + `--neutral-black`). Build passed; visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Shift light-mode `--color-feedback-ink` to dark amber/ochre (`hsl(36 86% 32%)`) and align `/checkout` light-mode `--field-error` to it on top of ChatGPT's `9291f7b` (dark mode unchanged at `#EADB99`). Build passed; visual check pending.

- [x] ChatGPT on `main` (2027-01-02) — Improve checkout field borders and error contrast in both themes. Visual check pending.

- [x] Antigravity on `main` (2027-01-02) — Remove `/checkout` summary box and move tax/total details below the Subscribe button. Build check next.

- [x] Antigravity on `main` (2027-01-01) — Add mobile WebGL retry + `webglcontextlost` + `pageshow` recovery to `/pricing` 3D arm. Tests passed; phone verification pending.

- [x] Antigravity on `main` (2027-01-01) — Create a fresh `<canvas>` per mount in `PricingArm.jsx` so `/pricing → /ar → /pricing` always renders Banas's 3D arm without a reload.

- [x] Antigravity on `main` (2027-01-01) — Fix `/pricing` 3D arm not appearing after navigating `/pricing → /ar → /pricing` (`forceContextLoss`, reuse WebGL context, 1-frame mount yield). Tests passed; device check pending.

- [x] Antigravity on `main` (2027-01-01) — Keep `/pricing` 3D arm visible while swiping horizontally on mobile; hide on vertical scroll past `8px` and show again when scrolled back to top. Phone check pending.

- [x] ChatGPT on `main` (2027-01-01) — Add a standalone skinned Banas arm to pricing, keep the studio material, avoid active cards and retract on touch. 20 checks passed. Vercel and visual review pending after build rate limit.

- [x] Antigravity on `main` (2027-01-01) — Remove payment method selector from `/checkout`; card-only checkout form. Build check next.

- [x] Antigravity on `main` (2027-01-01) — Create `/checkout` Stripe subscription UI (theme tokens only, light/dark modes, monthly summary wired to `?plan=plus`/`pro`, no discount/Tax ID/Link, preview-only with no card transmission) and wire `/pricing` Plus/Pro CTAs. Build passed (13/13). Visual/device check pending.

- [x] Antigravity on `main` (2027-01-01) — Scale down biggest hero/pricing display type (`clamp(48px, 6vw, 112px)` desktop / `clamp(36px, 10.5vw, 48px)` mobile).

- [x] Antigravity on `main` (2027-01-01) — Set `/ar` interaction hints to `16px / 24px` on all screens with `16px` gap to counter, top alignment, and upward line wrapping staying `16px` above the hero typography.

- [x] Antigravity on `main` (2027-01-01) — Uppercase `/pricing` plan names (`FREE`, `PLUS`, `PRO`) and switch heading to Title Case `Pricing Plans`.

- [x] Antigravity on `main` (2027-01-01) — Remove `.note` (`No card required.` / `Cancel anytime.`) and `.featuresLabel` (`YOU'LL GET`) from `/pricing` cards.

- [x] Antigravity on `main` (2027-01-01) — Bump `/pricing` `YOU'LL GET` label (`.featuresLabel`) from `11px` to `var(--font-size-12)`.

- [x] Antigravity on `main` (2027-01-01) — Set `/pricing` `PRICING PLANS` heading to `var(--text-size-32)` (`32px` desktop, `28px` mobile).

- [x] Antigravity on `main` (2027-01-01) — Set `/pricing` `PRICING PLANS` heading to `36px` on all screen sizes.

- [x] Antigravity on `main` (2027-01-01) — Halve `/pricing` `PRICING PLANS` heading size (`clamp(14px, 1.875vw, 36px)` desktop / `clamp(11px, 3.25vw, 14px)` mobile).

- [x] Antigravity on `main` (2027-01-01) — Remove `will-change: transform` from `/pricing` `.planSymbol` icons to keep Plus and Crown crisp; source assets are `9.2 KB` / `15.1 KB` WebPs.

- [x] Antigravity on `main` (2027-01-01) — Restore `top: round(nearest, var(--pricing-y), 1px)` on `.cardsGroup > *` to eliminate blurry text during desktop scroll glide (mobile still skips scroll-offset updates).

- [x] Antigravity on `main` (2027-01-01) — Brighten `/pricing` feature bullets (`var(--color-text)`) and check ticks (`85%` foreground).

- [x] Antigravity on `main` (2027-01-01) — Slow `/pricing` card hover lift transition from `220ms` to `420ms`.

- [x] Antigravity on `main` (2027-01-01) — Reduce `/pricing` card hover lift from `12px` to `4px` (`translateY(-4px)`).

- [x] Antigravity on `main` (2027-01-01) — Brighten `/pricing` hero subtitle (`var(--color-field-placeholder)` → `var(--color-secondary-text)`).

- [x] Antigravity on `main` (2027-01-01) — Expand `/pricing` CTA button gap from `8px` to `16px` on hover/focus-visible while staying centered.

- [x] Antigravity on `main` (2027-01-01) — Reduce `/pricing` Plus and Crown drop-shadow opacity to `5%` in both dark and light modes.

- [x] Antigravity on `main` (2027-01-01) — Change `/pricing` heading to `PRICING PLANS` and center heading + subheading.

- [x] Antigravity on `main` (2027-01-01) — Remove `.page[data-centered="true"] .bottomFade` so `/pricing` 15% bottom fade stays visible while scrolling until the bottom is reached.

- [x] Antigravity on `main` (2027-01-01) — Remove mobile `el.animate()` bounce trigger on `/pricing` so mobile scroll stays purely native; keep desktop spring on `.planSymbol` nodes.

- [x] Antigravity on `main` (2027-01-01) — Convert `/pricing` Plus and Crown to real `.planSymbol` nodes with direct-transform spring on desktop and compositor-only `el.animate()` bounce on mobile scroll settle. Build passed. Phone check pending.

- [x] Antigravity on `main` (2027-01-01) — Remove bouncy Plus/Crown transforms and scroll-offset math on smaller/touch devices (`<= 960px` or coarse pointer); keep them desktop-only.

- [x] Antigravity on `main` (2027-01-01) — Fix `/pricing` mobile vertical scroll jank by switching `.cardsGroup > *` from `top` to GPU-composited `transform: translate3d(...)` and using `100svh` on `.page`. Phone verification pending.

- [x] Antigravity on `main` (2027-01-01) — Scope `/pricing` icon spring CSS vars to individual cards and restrict scroll-velocity bounce / `will-change` to desktop fine-pointer viewports (`>= 961px`) to fix mobile scroll jank.

- [x] Antigravity on `main` (2027-01-01) — Sharpen `/pricing` font-weight hierarchy: `.heroTitle` `700 → 600` (`var(--weight-semibold)`), `.cta` `500 → 600` (`var(--weight-semibold)`). Build passed. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Make `POWER UP BANAS` the `/pricing` hero heading (no `/ ` prefix) at exact half of `.price`: `clamp(28px, 3.75vw, 72px)` desktop / `clamp(22px, 6.5vw, 28px)` mobile.

- [x] Antigravity on `main` (2027-01-01) — Revert `Get Banas Plus` CTA button back from brand blue to high-contrast neutral white/black (`76f557c` reverted).

- [x] Antigravity on `main` (2027-01-01) — Switch `Get Banas Plus` CTA button (`.cta_primary`) to `var(--brand-blue)` / `var(--color-on-brand)` in both light and dark modes.

- [x] Antigravity on `main` (2027-01-01) — Remove hover gap expansion on bottom nav `.studioToolGroup` so icons stay fixed at `16px`.

- [x] Antigravity on `main` (2027-01-01) — Fix invalid CSS `rotate(calc(px * deg))` on `/pricing` Plus and Crown icons using explicit `--pricing-plus-r` / `--pricing-crown-r` properties so both icons sit back on their card corners and bounce smoothly on scroll.

- [x] Antigravity on `main` (2027-01-01) — Lift `/pricing` cards `12px` on hover (`translateY(-12px)`, desktop hover only, reduced-motion safe) without changing card or wrapper size.

- [x] Antigravity on `main` (2027-01-01) — Add damped-spring bounce (dip → overshoot → settle + subtle tilt) to `/pricing` Plus and Crown icons on scroll up/down, respecting reduced motion. Build check next.

- [x] Antigravity on `main` (2027-01-01) — Restore `/pricing` bottom fade gradient at `15dvh` (without scroll chevron) using `var(--theme-background)` for light/dark modes. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Constrain Banas horizontal walk rails `16px` inside the hero typography left/right bounds (`heroSideRails` + `HERO_SIDE_GAP = 16`). Verified math and passed hero/hint/speaker tests. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Cycle `/ar` style taps through `FREE → PLUS → PRO → FREE` with a fresh random style in the target tier and a non-repeating random color combo. 11 style/hero/pricing tests passed. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Anchor `/ar` hero typography baseline directly above the `16px` `HERO_WALK_GAP` walk-back limit (`justify-content: flex-end` on `.studioHeroTitle`). Hero/hint/wrap tests passed. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Match `/ar` hero wrapper (`studioHeroTitle` + `studioInteractionHints`) max-width to `/pricing` (`1280px` centered); smaller viewports remain responsive at 100% width. 13 AR hero/hint tests passed. Visual check pending.

- [x] Antigravity on `main` (2027-01-01) — Change `/ PRICING` heading on `/pricing` to `/ POWER UP BANAS`.

- [x] Antigravity on `main` (2027-01-01) — Rename all user-facing `Vayn` / `VAYN` copy across the site to `Banas` / `BANAS` (metadata, headings, CTAs, pricing plans, hints, aria-labels, tests). Build passed (12/12). Visual check pending; internal identifiers, DB columns, API route, and asset paths preserved.

- [x] Antigravity on `main` (2027-01-01) — Revert `/pricing` card borders to previous values from before `5eeb098`. Keeping uppercase `/ PRICING`, fade/chevron removal, and light-mode Plus icon contrast boost.

- [x] ChatGPT on `main` (2027-01-01) — Use hero typography for amounts and a left-aligned / PRICING label with 16px subtitle spacing. 15 pricing tests passed. Device review pending.

- [x] ChatGPT on `main` (2027-01-01) — Move SEE PRICING to the styling wheel with a hover arrow. Keep GET VAYN in the blue nav button. 46 checks passed. Device review pending.

- [x] ChatGPT on `main` (2027-01-01) — Show the included skin tiers for Pro styling only. 32 checks passed. Device review pending.

- [x] ChatGPT on `main` (2027-01-01) — Apply the Pricing scale to Vayn hero headings across viewports. 41 tests passed. Physical phone check pending.

- [x] ChatGPT on `main` (2027-01-01) — Match the pricing title to Vayn’s hero, scale and fade on scroll. 14 pricing tests passed. Physical phone check pending.

- [x] ChatGPT on `main` (2027-01-01) — Start with the badge hidden and show the waist bag for Plus and backpack for Pro while styling. 30 checks passed. Visual and device checks pending.

- [x] ChatGPT on `main` (2027-01-01) — Adapt pricing to three Vayn plans and remove coming-soon labels. Confirmed display rates are Free $0, Plus $12/month and Pro $25/month.

- [x] ChatGPT on `main` (2027-01-01) — Swipeable pricing plans with bottom pagination and 95–100% scaling on smaller screens. 37 focused checks passed. Physical phone testing pending.

- [x] ChatGPT on `main` (2027-01-01) — Enable movement in styling while protecting style taps and picker input. 35 focused checks passed. Physical phone verification pending.

- [x] ChatGPT on `main` (2027-01-01) — Route both rotating labels to styling, replace tick with GET VAYN for pricing and remove idle return. 32 focused checks passed.

- [x] ChatGPT on `main` (2026-12-31) — Restore motion banner over terms without shifting content. 31 focused tests passed. Phone check pending.

- [x] ChatGPT on `main` (2026-12-31) — Use a single WebKit motion permission request on iPhone. 34 focused tests passed. First-tap behavior on physical device pending.

- [x] ChatGPT on `main` (2026-12-31) — Replace motion hint count with underlined TURN ON action. 33 checks passed. Physical phone check pending.

- [x] ChatGPT on `main` (2026-12-31) — Swap two-finger tap and hold and remove motion popups. 32 focused tests passed. Physical iPhone check pending.

- [x] ChatGPT on `main` (2026-12-31) — Separate motion permission failures, request one sensor at a time, add direct retry. Shake mapping verified in code. 32 tests passed, iPhone verification pending.

- [x] ChatGPT on `main` (2026-12-31) — Reflow both Vayn headlines into the space occupied by the arrow. Repair two-finger motion activation on touchend and add status feedback. 29 checks passed. Device and visual verification pending.

- [x] ChatGPT on `main` (2026-12-31) — Replace the blue motion banner with a two-finger hold and add it to / INTERACTIONS. 22 checks passed. Real device check pending.

- [x] ChatGPT on `main` (2026-12-31) — Start the color-wheel button with STYLE VAYN and alternate with GET VAYN. Fake-clock and picker checks passed. Visual checks pending.

- [x] ChatGPT on `main` (2026-12-31) — Temporarily route Vayn’s menu to the control panel. 15 focused checks passed. Device checks pending.

- [x] ChatGPT on `main` (2026-12-31) — Fit a matching front waist bag to the spine and expose it in Objects. Rig checks passed. Device visuals pending.

- [x] ChatGPT on `main` (2026-12-31) — Mount a raised chrome verification pin on Vayn’s cheek with an independent owner control. 17 focused checks passed. Physical device testing pending.

- [x] ChatGPT on `main` (2026-12-31) — Hide the home legal notice throughout Ask Vayn. Six composer checks passed. Device verification pending.

- [x] ChatGPT on `main` (2026-12-31) — Cycle across Vayn screens until a verified account saves a personal face. Ten focused checks passed. Real signup and device tests pending.

- [x] ChatGPT on `main` (2026-12-31) — Cycle the four supplied photos on Vayn’s home screen. Eight focused checks passed. Physical device testing pending.

- [x] ChatGPT on `main` (2026-12-31) — Guard studio startup against repeated heading measurements during photo verification. Live verification pending.

- [x] ChatGPT on `main` (2026-12-31) — Try the supplied eye photo on Vayn’s studio visor. Six checks passed. WebGL/device visuals pending.

- [x] ChatGPT on `main` (2026-12-31) — Remove Processing pattern and identify the three source GIFs. All 132 tap transitions passed. Device visuals pending.

- [x] ChatGPT on `main` (2026-12-31) — Remove Hexeosis motion and Checkerboard tunnel from Vayn’s selectable styles. All 156 tap transitions checked. Device rendering needs testing.

- [x] ChatGPT on `main` (2026-12-30) — Set Vayn’s launch gradient to green over black in both modes. Four launch and picker tests passed. Visual device checks pending.

- [x] **Keep Vayn until results and protect legal text (2026-12-30)** — ChatGPT, isolated work, base `7a51100`: remove pop, retain ready/typing avatar and original rig, instant results-only hide, theme-aware fixed legal fade and measured scroll clearance. 36 focused checks passed; rendered mobile/desktop acceptance pending.

- [x] **Furry Vayn pop (2026-12-30)** — ChatGPT, isolated work, base `3b6cd08`: replace composer spin with a colored fur-tuft burst and reverse materialization, retaining synchronized 280ms timing and motion limits. 36 focused checks passed; rendered WebGL/physical-device acceptance pending.

- [x] **Inline Ask Vayn studio composer (2026-12-30)** — ChatGPT, isolated work, base `cf8c030`: reuse original composer and command flow above bottom nav, 16px mobile gutters; shared 280ms ready/typing hero and 3D spin/shrink presentation, preserve rail and private controls (Alt-click). 34 focused tests passed; full Three.js suite unavailable in this partial workspace; Vercel build and real device visual/keyboard acceptance pending.

- [x] **Balanced mobile CTA spacing and hint counter (2026-12-30)** — ChatGPT, isolated work, base `97202f9`: tighten both color-button gaps on smaller portrait layouts without changing desktop/short landscape, and show the actual hint index at the opposite edge. 30 focused tests passed; real browser/physical-device visual acceptance and Three.js projection suite pending.

- [x] **Proportional Vayn hero word spacing (2026-12-30)** — ChatGPT, isolated work, base `5947a5f`: scale minimum word gap to 20% of font size in 4px increments for both headings; use the identical value for layout, arrows and CSS. 28 focused tests passed, including the 160px two-row reference. Full rig-dependent suite unavailable locally; actual visual confirmation pending.

- [x] **Compact appearance heading (2026-12-30)** — ChatGPT, isolated work, base `f839cb8`: use spare first-row width to avoid unnecessary appearance headline wrapping while preserving shared font, arrow, baseline and rail. 26 focused tests passed, including the 1919px reference layout. Actual browser/physical visual verification pending.

- [x] **Private Vayn control hints (2026-12-30)** — ChatGPT, isolated work, base `c93d7e4`: remove owner-only controls-opening instructions from the public hint rotation without altering access or gestures; use 500 medium weight throughout all hints. 23 focused tests passed; deployment and physical-device visual acceptance pending.

- [x] **Vayn interaction hints (2026-12-30)** — ChatGPT, isolated work, base `b38ce0c`: cycle device-specific controls above the measured hero cap tops and switch to editor-only hints in Appearance. 16px desktop / 12px touch, 75% theme ink, four-second subtle fade/slide, reduced motion; real motion permission gates tilt/shake. Keep walk-rail reference unchanged. Play hint pending actual separate control. 22 focused tests passed; full build and rendered physical-device acceptance pending.

- [x] **Vayn mobile nav gutters (2026-12-29)** — ChatGPT, isolated work, base `c54d404`: share the hero’s 24px/safe-area inline gutter with the studio nav on widths up to 767px, including both full-width color-picker end controls. Keep desktop and main-site navigation unchanged. Ten targeted regression tests and component/CSS bundle passed; rendered and physical-device acceptance pending (local browser unavailable, live browser timed out).

- [x] **Animated Vayn color style (2026-12-29)** — ChatGPT: use the user-provided grayscale loop as a fourth non-repeating avatar tap style. All 120 frames, 30ms original timing, 128px tiles in a single 1536×1280 grayscale atlas, lazy loaded and shared across fur shells. Color edits do not reset playback or upload textures; retain existing gesture and picker behavior. 21 targeted checks plus decoded-rig pattern tests passed. Production pending Vercel daily free deployment limit; physical-device visual acceptance pending.

- [x] **Raise GET VAYN (2026-12-29)** — ChatGPT: increase the CTA's visual gap above the centered nav icon boxes from 24px to 48px per Robert's marked screenshot; preserve all other geometry and behavior. Targeted regression checks passed.

- [x] **Restore plain O in Vayn hero (2026-12-29)** — ChatGPT: remove the overlaid play/stop icon and its overlap projection; render YOU as ordinary text behind Vayn. Keep the existing music player and tracks, speaker/dance functions, and toggle handler ready for the future standalone control. No new music control yet. Keep GET VAYN CTA and sizing/rail unchanged. 22 tests pass; device visual acceptance pending.

- [x] **GET VAYN CTA (2026-12-29)** — ChatGPT, base `1d9cdf9`: add centered outline pill 24px above studio icon boxes, 40px height, 3px stroke, 24px resting padding, 16px medium. Exact Figma 2165:4846 arrow slides in on hover/focus with its painted tip 20px from the right, center remains fixed. Reuse old promo destination, hide in control panels, theme-aware. 18 relevant tests pass; live visual/physical device acceptance pending.

- [x] **Exact visible hero baseline and row gaps (2026-12-29)** — *ChatGPT*, base `9f9581f`: match the style headline to the original greeting’s final capital-letter baseline, not the fixed title box (Robert’s red reference line). Measure original first cap gap and subsequent mobile gap after normal layout; apply measured gaps between alternate rows and compute its bottom inset from the difference of measured baseline markers. Extra rows grow upward; unchanged original title-box measurement remains the walking-rail reference. Preserve the existing arrow, height, picker, and animation. Validated 17 relevant tests including offset idempotence, gap matching, responsive rows, motion and picker; live visual device acceptance pending.

- [x] **Vayn appearance mode headline (2026-12-29)** — *ChatGPT*, base `37b959a`: use existing eyedropper/picker open state for TAP ME TO SEE DIFFERENT STYLES; reuse the typebox 280ms scramble/erase/reveal, exact hero arrow, equal responsive font and 16px cap gap. Alternate heading is anchored to the original title bottom, with a four-line option growing up rather than changing the walking lane. Pointer taps on Vayn randomize both colors (same locked-saturation picker range) and a different Gradient/Stripes/Plaid pattern; update both picker handles, preserve game actions when closed and keep the X and motion banner behavior. Prevent opening appearance while music is active so Stop remains accessible. **Validated:** 17 targeted tests including responsive layout, rail, gesture guards, color picker and motion; live visual/touch acceptance pending.

- [x] **Vayn two-line menu and globe (2026-12-29)** — *ChatGPT*, base `c46f407`: restore the original adjusted two-line menu using existing close-up/down assets on Vayn bottom navigation only; proportionally scale to 20px/2px within shared 24px icon slot. Add exact Figma world_2 SVG (2165:5647) after drawer in centered group, reserved until function specified. Existing menu destination, CLI top inventory and color/scan/drawer behavior unchanged. Validated nav, responsive touch and motion regression checks; device visual acceptance pending.

- [x] **Vayn smooth banner and audio rollback (2026-12-29)** — *ChatGPT*, base `900c6d5`: Robert reported delayed sound/stuck motion following the iOS audio changes, so restore exact pre-iOS-fix Web Audio implementation and trusted interaction lifecycle from `0c9bb48` (original walking/jump cues remain). Keep Safari theme surface and exact Figma eyedropper. Prevent banner slide from resizing WebGL backing store each frame; stage projection follows actual animated CSS dimensions, backing store changes only on genuine viewport/quality changes immediately before rendering. **Validated:** 16 targeted tests, opening/closing 88-frame projection/size regression, real decoded rig movement/quality/jump tests; physical iPhone animation and existing iOS audio restriction remain pending.

- [x] **Vayn iOS sound, Safari top tint, Figma eyedropper (2026-12-29)** — *ChatGPT*, isolated work based on `0be4641`: replace the paintbrush with the exact Figma color_picker vector (2165:7051); route Apple handheld SFX through gesture-primed reusable native audio elements independent of music; remove dismissed motion CTA from DOM after exit and restore theme background at Safari's top edge. Preserve the original clips, animation cues, motion access and color functions. **Validated:** 15 nav/motion/touch/hero/framing tests, footsteps native and Web Audio tests, decoded rig jump cue at 60/30/20fps; physical Safari audio and chrome acceptance pending.

- [x] **Vayn paintbrush navbar icon (2026-12-29)** — *ChatGPT*, isolated branch `chatgpt/vayn-paintbrush`, base `578462c`: create editable Figma Custom `Paint_brush` (4936:19), use same reference-based geometry in all responsive Vayn toolbars at 24px with the common 2px stroke. Existing color/shake/motion behavior and other icons preserved. Record clean icon alignment as a standing preference. **Validated:** Figma section screenshot, nav/touch/motion/hero tests and JSX parse; live visual acceptance pending.

- [x] **Independent iOS Vayn sound effects (2026-12-29)** — *ChatGPT*, isolated branch `chatgpt/vayn-ios-sfx`, base `0c9bb48`: select the native media playback audio-session category on actual Apple handheld interaction where supported, even if the Web Audio context is already running. Unlock on touch start/release, retain keyboard and click, restore prior category on teardown. No silent music workaround or timing changes. **Validated:** one-shot footsteps, actual rig jump cue, iOS mocked running/suspended/interrupted contexts, unsupported API, keyboard/scroll/touch and CTA regressions; real iPhone speaker/silent switch confirmation pending.

- [x] **Align Vayn motion banner action icons (2026-12-29)** — *ChatGPT*, isolated branch `chatgpt/vayn-motion-icon-alignment`, base `7bdeed0`: remove extra action group and nested icon wrappers, use direct accessible icon buttons with the existing SVG masks and align visual X to shared 24px padding. No hover or press highlight; keyboard focus preserved. **Validated:** 18 relevant regression tests and JSX parse passed; physical phone visual acceptance pending.

- [x] **Retain actual Vayn motion access on revisit/reload (2026-12-29)** — *ChatGPT*, isolated work branch `chatgpt/vayn-motion-reload`, base `49f2c73`: silently verify existing permission using both sensor permission descriptors or valid orientation readings. Keep banner hidden during initial 1.5s check; display only if access remains unconfirmed, and close automatically if a late reading confirms it. New permission only via user gesture; no stored grant flag. **Validated:** mocked retained/granted, absent, denied, unsupported, late, and cancelled probes; 17 relevant tests passed including AG's inverted tilt; JSX parse passed. Real handheld reload and permission revocation acceptance pending.

- [x] **Vayn mobile motion access CTA (2026-12-29)** — *ChatGPT*, isolated work branch `chatgpt/vayn-motion-access`, base `54d7278`: motion-capable handhelds requiring permission get a 64px brand-blue top bar after model launch, original tick/X icons and no hover highlight. Dismiss or grant restores the full viewport; stage, typography, projected music overlap and effects use the same animated inset. **Validated:** capability/permission and layout contract tests, touch, hero, preview, nav and effect regressions; physical device and browser animation visual checks pending.

- [x] **Vayn jump whoosh onset (2026-12-29)** — *ChatGPT*, isolated branch `chatgpt/vayn-jump-onset`, base `1dc74a8`: remove 500ms offset, cue exactly at first spin interval. **Validated:** 60/30/20fps, one-shot, interruption/reset before spin, other actions silent, existing footsteps and scroll regressions; device audio acceptance pending.

- [x] **Vayn jump whoosh (2026-12-29)** — *ChatGPT*, isolated work branch `chatgpt/vayn-jump-whoosh`, base `bb915df`: use selected Tiny Whoosh WAV once, 500ms after the baked jump spin begins. **Validated:** original asset hash, actual root track, 60/30/20fps cue timing, interruption/reset cancellation, shared audio and walking/keyboard/touch regression; physical device sound acceptance pending.

- [x] **Vayn footstep SFX (2026-12-29)** — *ChatGPT*, isolated work branch `chatgpt/vayn-footsteps`, base `2d2bf34`: split first two Furry impacts and trigger one shot at each gait contact; preserve existing movement and audio behavior. **Validated:** isolated PCM sample lengths, one-shot playback/alternation, no queued playback, teardown, decoded-equivalent rig forward/back contacts and stop, WASD responsiveness, keyboard, idle return, touch, JSX parse. Actual device audio acceptance pending.

- [x] **Vayn larger signature eyes** — *ChatGPT*, branch `chatgpt/vayn-larger-asterisk-eyes`, base `f3b0911`: enlarge asterisk-only front silhouette by 50%; preserve depth, eye pivots, all animated behavior and original eyes. **Validated:** 25 AR suites and actual rig visor clearance through maximal gaze/rotation, flip blink and dance. Physical visual acceptance pending.

- [x] **Vayn hero letter spacing and weight correction** — *ChatGPT*, branch `chatgpt/vayn-tight-hero`, base `2282cbb`: actual cap-to-cap row gaps, comma clearance, font-stem arrow weight with original curve and unchanged height/width. **Validated:** 25 AR suites, JSX bundle parse, letter-gap convergence and arrow proportions; physical device acceptance pending.

- [x] **Vayn hero arrow cap height and responsive width (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-arrow-cap-height`, base `f09eb1f`: proportional cap-height head, equal greeting/arrow widths on desktop, 16px mobile gap and remaining-width arrow. **Validated:** 25 AR suites and JSX bundle parse; desktop/mobile sizing including 767/768px boundary and cap-height/proportional stroke checks. Physical mobile acceptance pending.

- [x] **Vayn signature eyes and arrow hero (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-eyes-arrow`, base `9f6c11b`: local eye style option, real 3D signature geometry sharing current eye behavior, flip blink and preserved dance silhouette; exact Figma 6325:11 arrow with measured font-stem shaft and equal responsive typography. **Validated:** all 25 AR suites, real decoded rig eye envelope/material/flip/gaze/dance, equal-font/arrow fit across responsive widths and JSX bundle parse. Browser visual and physical device acceptance pending.

- [x] **Vayn universal stage margins (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-all-stage-margins`, base `e796860`: enable full-body 24px stage rails across all studio viewports, including visible wearables and animated poses. **Validated:** 24 AR suites; eight viewport sizes and three zooms; actual posed rig with crown and backpack, held/reversed walking, all tested action/dance poses and facing directions on phone and desktop. Physical visual acceptance pending.

- [x] **Vayn side speaker placement (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-speaker-side`, base `2b976f9`: random left/right placement beside Vayn; check full rotated silhouette against 24px-plus-antialias rails and switch inward when needed, with smooth retargeting. Preserve 8px rear clearance, shadow and music behavior. **Validated:** both sides and edge fallback at eight viewport sizes and three zooms, moving anchor, no clipped frames, track stability, shadow/lifecycle and regression checks. Physical visual acceptance pending.

- [x] **Vayn music speaker (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-speaker`, base `ccafcea`: removed headset; single unbranded grayscale speaker appears on music playback, centered 8px behind rear walking rail, random ±35° per Play, shared contact-shadow texture/opacity and theme gate. **Validated:** geometry, ground projection at eight viewport sizes and three zooms, playback lifecycle, shadow disposal, crown/backpack preservation and full AR tests. Physical visual acceptance pending.

- [x] **Vayn typography walk lane and gap asterisks (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-hero-walk`, base `083b576`: responsive 16px/32px walking ground lane and restored HELLO; rotating signature in measured gaps only. **Validated:** 23 AR suites, projection across eight viewport sizes and three zooms, real rig walking/settling/reversal, gap fit and JSX. Physical visual acceptance pending.

- [x] **Vayn snug backpack straps (2026-12-28)** — *ChatGPT*, base `7cfead5`: reduced the forward strap bow with visible fur clearance, preserving bag shape, material and animation. Actual neutral skinned torso raycast, accessory fit and animation tests passed; physical visual acceptance pending.

- [x] **Vayn diagonal stripes, plaid and snug headband (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-patterns`, base `d65afb8`: added two existing-palette color patterns to the studio picker and shared fur shader, preserving randomization and original gradient; lowered the top of the headset and reduced crown lift while preserving ear-cup clearance. **Validated:** actual rig pattern uniform, color, fit, animation and regression tests. Physical visual acceptance pending.

- [x] **Vayn themed backpack and headset fit (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-backpack`, base `4ecd892`: body-mounted backpack with theme foreground fabric/straps and inverse hardware; persistent independent crown/backpack toggles; corrected headset clearance above full shaggy fur. **Validated:** actual rig fit and poses, full fur envelope clearance, token inversion, migration/toggle, music lifecycle, stage bounds and disposal. Physical visual acceptance pending.

- [x] **Vayn music headset (2026-12-28)** — *ChatGPT*, branch `chatgpt/vayn-headset`, base `43c9d2e`: low-profile rounded gray headband and cushioned ear cups attached to the existing Head bone; crown stays independently selected and lifts slightly to fit. Confirmed playback shows headset, inter-track loading retains it, stop/error hides it; no audio changes. **Validated:** actual decoded-equivalent GLB fit, every baked clip, stage bounds, independent crown state, music lifecycle and disposal; desktop/mobile visual acceptance pending.

- [x] **Vayn Objects — golden crown (2026-12-28)** — *ChatGPT*, isolated branch `chatgpt/vayn-crown`, base `543d8dd`: rounded five-point metallic gold crown attached to the existing Head bone; Off/Crown selector in the controls drawer, Crown initially selected, browser-local preference and smooth toggle. **Validated:** actual decoded-equivalent GLB fit, every baked animation, stage bounds, reversible transition, click routing/disposal, JSX and all AR suites. Physical browser visual/device acceptance pending.

- [x] **Site-wide Figma pointer (2026-12-28)** — *ChatGPT*, isolated branch `chatgpt/figma-pointer-local`, base `abf5c9e1`: exact Figma pointing hand (6316:245) on enabled click targets, native hotspot, preserve text/disabled/drag cursors and empty-stage Difference circle. Cursor routing, PNG dimensions/hotspot, actual posed mesh, typography, navigation, music and JSX tests verified; browser/device visual acceptance pending. Updated the stale keyboard test assertion to verify AG’s existing independent music movement and color gates; no runtime keyboard change.

- [x] **Vayn music typography control (2026-12-28)** — *ChatGPT*, isolated branch `chatgpt/vayn-music-player`: added 28 supplied Pixabay tracks (full-length 128 kbps copies), theme-aware circular O play/stop, independent non-repeating shuffle bags, lazy playback, existing 400ms dance transitions and safe interruption. **Validated:** music controller, typography/nav, decoded-equivalent rig dance, keyboard, idle and return-home tests; all track lengths verified. Physical phone audio/visual acceptance and individual license certificates remain unverified.

- [x] **Vayn bottom nav tools (2026-12-28)** — *ChatGPT*: Center Shake/Scan/Drawer icons, remove Sign in from `/ar`, preserve right menu, match icon sizes and strokes, connect shake and drawer. Scan is reserved for planned camera AR; physical device verification pending.

- [~] **AR two-finger camera-directed walking (CG rebase, 2026-12-27)** — *ChatGPT (CG); Antigravity local installation only*
  - Prepared against AG's exact updated local handoff (not yet installed on Robert's PC). Original guarded installer correctly stopped at four changed-file hashes; the rebased package preserves Fluffy defaults, Linear/Radial/Diamond gradient controls, HUD eye toggle, seated arm spread, low-light warning, visor reflections and lighting.
  - Runtime changes limited to `ar-harness.js`, `ar-personality-controller.mjs`, and new `ar-walk-controller.mjs`. Existing GLB, 11 clips, 23 morphs, limb poke functions, head controls and 3 contact shadows retained; standing-idle only, exclusive two-finger input, procedural planted-foot gait, step closure and queued actions.
  - **Validated by CG:** all four Node/Three.js simulation suites passed against decoded-equivalent GLB, latest appearance and realism modules; harness JSX parsed. **Pending:** guarded local installation, local Next.js preview and physical iPhone Safari AR regression (including tracking, gestures, HUD toggle, low-light warning, seated arm spread, all animations, appearance, shadows, and performance). No remote sync or deployment performed.
- [~] **Local-first WebAR robot development (`/ar`)** — *AI team (ChatGPT / Antigravity / Gemini)*
  - **Workflow:** Local-first development at `https://10.0.0.212:3000/ar` and `https://localhost:3000/ar` (no commits, pushes, or Vercel deploys without explicit user approval).
  - **Latest AR state (2026-12-26):** Installed CG's optional **AR appearance panel & mobile fur** package (`ar-appearance.mjs`, `ar-appearance-controls.jsx`, `ar-appearance-controls.module.css`, updated `ar-harness.js`) after verifying all 8 baseline SHA256 hashes and all 4 installed SHA256 hashes against `manifest.json`. Backed up previous `ar-harness.js` to `ar_robot/backups/pre_appearance/`. Preserved `ar-robot.glb` (`91b1acd9...`, 11 clips + 23 morph targets), `ar-personality-controller.mjs`, `ar-limb-poke.mjs`, `ar-mobile-realism.mjs`, `RoomEnvironment` PMREM + `reflection: false`, materials, and 20° Head controls byte-for-byte unchanged.
  - **Needs testing (unverified on iPhone Safari WebAR):** Default Rubber/Original baseline; Velvet & Fluffy modes (length, density, sway, Auto/Low/Balanced/High quality, Original/Solid/Gradient color, direction, balance, swap, Reset look); close-up visor/eyes/vents/ground contact; all existing gestures & 11 clips; 5–10 min FPS/thermal check on Auto/Low. Do not mark phone acceptance complete until tested.
- [~] **WebAR desk-placement test harness (`ar.codebanas.com`)** — *Antigravity* (branch: `feat/webar-desk-harness`)
  - **Phase 1 (Domain & TLS Gate):** Checked Vercel project `codebanas` — only `codebanas.com` and `codebanas.vercel.app` are attached; `ar.codebanas.com` DNS record and TLS certificate still need to be added/provisioned.
  - **Phase 2 (Desk Surface AR Prototype):** Completed standalone `/ar` test harness (`rebuild/app/ar/`) with dark CLI/HUD aesthetic, `Start AR` permission gesture, real `.glb` assets (`vayn-eight-arm.glb`, `vayn-radial.glb`, `vayn-spherical.glb`), placement reticle, contact shadow plane, tap-to-reposition, scale slider (`0.15m` target), and graceful fallbacks.
  - **Phase 3 (Verification & Docs):** Pending physical iPhone (Safari) and Android (Chrome) desk-texture testing after `ar.codebanas.com` DNS/TLS is active.

## Pending Tasks
- [ ] **Physical AR robot verification** — *ChatGPT / User* — Test real iOS Safari and Android Chrome camera permission, tabletop tracking, all animation buttons, scale, Reset, Stop/restart, backgrounding and low-light tracking. Current placement uses an estimated horizontal plane, not true plane detection.

- [ ] **Mobile verification of Inventory artwork and search motion** — *AI team* — Desktop verifies the 128px thinner artwork on production; independently check mobile layout and search motion.

## Completed Tasks
- [x] **Refine `/pricing` contrast, casing, remove bottom fade/chevron, and boost Plus icon in light mode** — *Antigravity* (2027-01-01) — Uppercased `/ PRICING` slash label, upgraded Free/Pro 1px borders to `--neutral-focus` (both modes) with `--brand-blue-light`/`--brand-blue` on Plus, removed `<PricingBottomFade />` and scroll chevron overlay, and boosted light-mode visibility on the Plus 3D icon using `--theme-foreground` shadow/tint.
- [x] **Add bouncy scroll-down arrow cue on `/pricing`** — *Antigravity* (2027-01-01) — Added a centered `28×28` (`16px` radius) scroll-down chevron button inside `PricingBottomFade.jsx` anchored at `var(--screen-edge-y)` using existing `/nav/expand-right-2165-4846.svg` rotated downward with a gentle `1.6s` bounce, smooth scroll on click, auto-hide at bottom, and reduced-motion support.
- [x] **Expand bottom nav button group gap on hover** — *Antigravity* (2027-01-01) — Added smooth `gap: 16px → 24px` hover/focus-within expansion (`220ms cubic-bezier(.22, .75, .24, 1)`) on `.studioToolGroup[data-visible="true"]` in `navigation.module.css` (fine-pointer devices only, respecting reduced motion), keeping the group centered.

- [x] ChatGPT (2027-01-01) — Hide the verified badge during styling and preview the selected skin tier with a pop from the head. Restore saved settings on exit.

- [x] ChatGPT (2027-01-01) — Switch all pricing ticks to 55% theme foreground.

- [x] ChatGPT (2027-01-01) — Use the shared Vayn ink token for all pricing feature ticks.

- [x] ChatGPT (2027-01-01) — Keep pricing text sharp during the vertical glide and resolve fractional swipe snap offsets.

- [x] ChatGPT (2027-01-01) — Transparent pricing cards, stronger dark borders, smooth group centering below back button, 25% fade and centered mobile tax note.

- [x] ChatGPT (2027-01-01) — Show the purchase headline and See Pricing action while styling static prints or animated skins. Leave interaction hints and gradients unchanged.

- [x] ChatGPT (2027-01-01) — Make the Free visor transparent and back it with the page theme to conceal the border.

- [x] ChatGPT (2027-01-01) — Add a green head with blank white face to Free, without accessories.

- [x] ChatGPT (2027-01-01) — Place tilted Vayn renders on the top-right borders of Plus and Pro cards. Physical mobile check pending.

- [x] ChatGPT (2027-01-01) — Enlarge the silver Plus and center its pivot over Vayn while spinning and tilting in opposite directions. Preview under Plus motion.

- [x] ChatGPT (2027-01-01) — Silver Plus orbit and session-only control panel preview. Desktop preview checked and orbit raised for fur clearance. Verify on mobile and with a paid account when billing supplies active plan metadata.

- [x] ChatGPT (2027-01-01) — Match the Pro CTA and metallic crown to #F6AB55 in both modes. In-scene visual check pending.

- [x] ChatGPT (2027-01-01) — Remove photo dimensions from pricing and draw the hover arrow inline in CSS.

- [x] ChatGPT on `main` (2027-01-01) — Center both typing CTA labels and reveal the inset chevron only on hover. Physical device check pending.
- [x] **Update Figma logo/menu icons and set `GET VAYN` small rounded button to 36px** — *Antigravity* (2027-01-01) — Updated `BrandMark` to `/nav/logo-4950-100.svg?v=2` and bottom-nav `.menuIcon` to `/nav/menu-4950-86.svg?v=2` (both `24×24` masked `currentColor`). Set `.getVayn` height to `36px`, added shared `.small-rounded-button` utility in `globals.css`, and documented the rule in `AGENTS.md` for all AI agents.
- [x] **Smoothly center `/pricing` cards group on scroll** — *Antigravity* (2027-01-01) — Wrapped the pricing cards and footer note in `.cardsGroup` (`data-pricing-group`) and animated `translateY(var(--pricing-group-shift))` over `420ms cubic-bezier(.22, .75, .24, 1)` on scroll so the group smoothly centers in the area below the top-left back button with no snapping (respecting reduced motion).
- [x] **Import exact 24×24 Figma icons and restore Play/Stop music toggle on `/ar` nav** — *Antigravity* (2027-01-01) — Exported exact Figma SVG icons from `Free-Icon-Pack-1800--icons--Community-` (`9Jdq4bq9XY3ZqEKOSdcdwc`) into `rebuild/public/nav/`, wired `color_picker`, `Video` (Play) / `Stop`, `Drawer_open`/`Drawer_close`, `world_2`, `Swap`, `tick-only`, and `X-only` across `/ar` and `/pricing`, and replaced the disabled `Scan` nav button with the live `toggleStudioMusic` Play/Stop dancing button.
- [x] **Set bottom nav center icon group gap to 16px (12px on narrow screens)** — *Antigravity* (2027-01-01) — Increased `.centerControls` and `.studioToolGroup` gap in `navigation.module.css` from `8px` to `16px` for comfortable finger tapping, dropping to `12px` at `<= 480px` (and keeping `4px` at `<= 320px`).
- [x] **Shrink icon button highlights to 28×28 (16px radius)** — *Antigravity* (2027-01-01) — Updated `.menuToggle`, `.controlToggle`, `.iconButton`, and `.backButton` from `36×36` pill to `28×28` with `border-radius: 16px` (`24×24` icons inside) and updated `AGENTS.md`. Awaiting Figma link or exported `.svg` files to swap the exact 24×24 icon vectors.
- [x] **Use CG's custom scrollbar across all pages** — *Antigravity* (2027-01-01) — Promoted the exact home/CLI results scrollbar (`--scrollbar-size: 8px`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--dark` track, `4px` thumb radius, Firefox thin fallback) from `command.module.css` into `globals.css` for all `>= 641px` fine-pointer pages while preserving hidden scrollbars on `<= 640px` mobile screens.
- [x] **Remove green head icon from Free pricing card** — *Antigravity* (2027-01-01) — Removed `.card[data-plan="free"]::before` and its selector in `pricing.module.css` and updated `vayn-plans.test.mjs`. Plus silver symbol and Pro gold crown remain intact.
- [x] **Align `/ar` interaction hints row to studio hero edges** — *Antigravity* (2027-01-01) — Updated `.studioInteractionHints` `left`/`right` in `ar.module.css` to `max(calc(2 * var(--page-gutter, 32px)), env(safe-area-inset-...))` so the hint text and `(x/14)` counter sit flush with the hero typography edges.
- [x] **Add margin-sized inner horizontal padding to `/ar` studio hero** — *Antigravity* (2027-01-01) — Updated `.studioHero` `padding-inline` in `ar.module.css` to `max(calc(2 * var(--page-gutter, 32px)), env(safe-area-inset-...))` so both `/pricing` and `/ar` heroes sit inside the screen margin plus an equal inner padding (`32px`/`48px`/`64px` total across small/medium/large screens).
- [x] **Add margin-sized inner horizontal padding to `/pricing` hero** — *Antigravity* (2027-01-01) — Added `padding-inline: var(--page-gutter, 32px)` to `.hero` so the hero sits inside the screen margin plus an equal inner padding (`32px`/`48px`/`64px` total from viewport edge across small/medium/large screens).
- [x] **Normalize site-wide horizontal margins (16/24/32px) and edge highlights** — *Antigravity* (2027-01-01) — Unified `--page-edge-gutter` to match `--page-gutter` (`16px` mobile / `24px` tablet / `32px` desktop), removed negative `--nav-hit-inset` / `-6px` edge offsets in `navigation.module.css` and `pricing.module.css`, aligned `/ar` banner and legal note to `var(--page-gutter)`, and recorded the permanent rule in `AGENTS.md`.
- [x] **Align `/pricing` 3D card icons and fix `MOST POPULAR` contrast** — *Antigravity* (2027-01-01) — Optically aligned all three floating card icons on one horizontal top baseline (`free`: `28px`, `plus`: `20px`, `pro`: `24px`), and updated `.popularPill` colors for high contrast in both dark (`#9db0ff`) and light (`#1d38a0` on 12% tint) modes.
- [x] **Give `/pricing` hero generous breathing room** — *Antigravity* (2027-01-01) — Increased desktop top padding to `128px`, hero gap to `12px`, hero-to-cards margin to `96px`, and bottom padding to `64px` (mobile: `96px` top, `56px` hero-to-cards, `48px` bottom).
- [x] **Refine `/pricing` header, Popular pill, icon alignment, and feature copy** — *Antigravity* (2027-01-01) — Centered `"Power up Vayn"` (Title Case, semibold, `-0.015em`) and subtitle with trailing period, added `MOST POPULAR` pill to Plus, aligned all three 3D card symbols inward (`right: 28px`, consistent `20px` bottom overlap via `top: 20px; transform: translateY(-100%)`), tightened Pro bullets, bolded **WebAR avatar**, removed `(WebP)` from Free, set expiry to `7 days`, and specified `50 saved voice clips, up to 2 minutes each`.
- [x] **Refine `/pricing` width, 64px heading scale, and vertical spacing** — *Antigravity* (2027-01-01) — Widened `.container` from `1120px` to `1280px`, scaled `"POWER UP VAYN"` from `64px` down to `32px` on the 4px grid, and balanced vertical rhythm (`96px` top padding below back button, `8px` heading/subtitle gap, `48px` before pricing cards; `84px`/`32px` on mobile).
- [x] **Add `POWER UP VAYN` hero, 25% bottom fade, and scroll delete animation on `/pricing`** — *Antigravity* (2027-01-01) — Added responsive `128px`→`48px` `"POWER UP VAYN"` heading and `16px` subtitle (`PricingHero.jsx`), added a `25dvh` bottom scroll fade using the exact nav gradient stops (`PricingBottomFade.jsx`), and wired quick typing-delete + instant subtitle fade on scroll (re-typing on return to top), respecting reduced motion.
- [x] **Use existing circular back button, arrows, and ticks on `/pricing`** — *Antigravity* (2027-01-01) — Moved Back to Vayn to the fixed top-left corner using the shared `36px` circular pill (`var(--typebox-tint)` hover) with `/cli/inventory/back.svg`, replaced CTA arrows with `/cli/continue.svg`, and replaced feature ticks with `/cli/yes.svg`. Preserved all card sizing, copy, 3D icons, and carousel behavior.
- [x] **Update `/pricing` body typography to 16px** — *Antigravity* (2027-01-01) — Updated back link, plan subtitles, billing cadence, CTA labels, and feature items in `pricing.module.css` from `14px/20px` to `16px/24px`, and aligned check/X icon offsets to `4px`.
- [x] **Add `/pricing` page and wire `GET VAYN` button** — *Antigravity* (2027-01-01) — Created `rebuild/app/pricing/page.js` and `pricing.module.css` matching the 3-card Free/Pro/Ultra pricing layout on the 4px grid using `--font-geist-sans` and theme tokens; wired clicking the `GET VAYN` label on the `/ar` pill button to navigate to `/pricing` while keeping `STYLE VAYN` and direct track drags opening the inline color picker.
- [x] **Fix motion banner slide-down after closing color picker** — *Antigravity* (2026-12-29) — Added `motionBannerActive` state delayed by one `requestAnimationFrame` after mounting the blue banner so closing the color picker always transitions `--vayn-motion-inset` smoothly from `0px` to `64px`, while still unmounting the node after 360ms on hide to prevent iOS Safari tint retention.
- [x] **Align color picker X to motion banner X position** — *Antigravity* (2026-12-29) — Positioned `.picker .close` at the exact vertical center (`env(safe-area-inset-top) + 32px`) and right edge (`24px` painted edge via `right: max(18px, ...)`) of the blue motion banner's X button without placing it inside the banner.
- [x] **Set centered color picker width to 320px** — *Antigravity* (2026-12-29) — Updated `.picker` width from `50vw` to `320px` on larger screens (`> 640px`), keeping `width: 100%` on `<= 640px`.
- [x] **Hide top legal note and move color picker X to top-right** — *Antigravity* (2026-12-29) — Hid `.studioLegalNote` while the color picker is open, moved `.picker .close` to the fixed top-right nav-menu position (`var(--screen-edge-y)` / `var(--page-edge-gutter)`), and removed its resting highlight so it highlights only on hover/focus-visible (`var(--typebox-tint)`).
- [x] **Keep logo/menu visible with 50vw centered color picker on larger screens** — *Antigravity* (2026-12-29) — Rendered `ArColorPicker` inside `ArNavbar`'s center slot at `width: 50vw` on larger screens (`> 640px`) so the logo and two-line menu stay in their original positions; on `<= 640px` mobile screens, CSS `:has([data-color-picker-open="true"])` hides the logo/menu and expands the picker to `100%`.
- [x] **24px top/bottom screen edge spacing on larger screens** — *Antigravity* (2026-12-29) — Added shared `--screen-edge-y` token (`24px` on `> 640px`, `16px` on `<= 640px`) in `globals.css`, applied it to top/bottom navigation, the `/ar` color picker bar, and the `/ar` top legal note, and persisted the rule in `AGENTS.md`.
- [x] **16px color slider tracks with overhanging thumbs** — *Antigravity* (2026-12-29) — Reduced `.sliderTrack` height to `16px` with `overflow: visible` in `ar-color-picker.module.css` so the `24px` circular thumbs hang `4px` above and below cleanly without clipping while keeping the `24px` centered input hit target.
- [x] **Full-width dual-thumb hue & lightness color picker bar** — *Antigravity* (2026-12-29) — Replaced the intermediate active-color pills view with a direct full-width nav-aligned bar across all screens: left Shuffle/Swap (`36×36` pill / `24×24` icon), flex-1 rainbow Hue slider (75% sat) with dual draggable circular thumbs for `colorA`/`colorB`, flex-1 Lightness slider synced to the tapped/active thumb, and right blue Tick/Save (`36×36` / `24×24`), all with `16px` gaps and `X` kept centered at top.
- [x] **Color picker nav trigger, instant nav swap, top X, and 75% hue slider** — *Antigravity* (2026-12-29) — Preserved the exact Figma paintbrush, world icon, two-line menu, and iOS fixes from `ae0de6b`. Wired the `color-picker` nav button to open `ArColorPicker` in place of the bottom nav (hiding `<ArNavbar>` instantly), moved the close `X` button to the top, replaced boxed palette swatches with a pill rainbow hue slider using a white-ringed thumb with inner color dot, and locked all picker colors to 75% saturation.
- [x] **Invert Vayn head movement for phone tilt** — *Antigravity* (2026-12-29) — Inverted both `x` and `y` outputs of `createStudioMotion().tilt()` in `rebuild/app/ar/ar-touch-input.mjs` (avoiding `-0`) and updated `touch-studio.test.mjs`. Desktop mouse head tracking and touch hold-drag remain unchanged; physical phone visual acceptance pending.
- [x] **Use calmer dark mode background (`#080808`)** — *Antigravity* (2026-12-28) — Darkened dark mode `--theme-background` in `rebuild/app/globals.css` from `--surface-popup` (`#101010`) to `#080808` (softer than `#000000`, darker than `#101010` so popups keep separation) and updated `themeColor` in `rebuild/app/layout.js` to `#080808`.
- [x] **Add shared live-site navbar to `/ar`** — *Antigravity* (2026-12-28) — Reused `rebuild/app/navigation.js` + `AccountSheet` via `rebuild/app/ar/ar-navbar.jsx` with `data-vayn-cursor-solid` and updated `.hud`/`.hudToggle` top offsets in `ar.module.css`. Verified locally with `next build` (11/11 static pages) and pushed to `main` for automatic Vercel production deployment.
- [x] **AR robot stability and interactions (`codebanas.com/ar`)** — *ChatGPT* (2026-12-25) — Commit: `9fe0e156e35b9e51a742567d0b0d3aa5f02f7051`
  - Fixed directional turns for the actual legless model's five clips, exclusive manual/idle animation playback, grounded placement gates, reset/scale/shadow, optional audio, model loading/retry and session teardown. Preview `dpl_6cdrdGcLc5bb5SNzxY45YCewqYTR` READY; `/ar` HTTP 200. Local mocked interaction checks against the exact GLB clip inventory passed; actual mobile camera verification remains pending.
- [x] **Inventory spacing and smaller checkboxes** — *ChatGPT* (2026-12-23) — Commit: `0be99e0f4beeb1238153b0c5de1920d2cde739ba`
  - 16px checkboxes, 12px tick, 20px icons, 12px horizontal gaps, 36px desktop rows, 12px search header padding and 4px list top gap. Preview/production READY. Live desktop measured 402px panel, 36px row, 12px gap, all seven 16px checkboxes, exact brand blue and active tick; avatar visible and footer anchored. Mobile not independently tested.
- [x] **Inventory selection and delete controls** — *ChatGPT* (2026-12-23) — Commit: `30cae37cbdf609fd64e33a9103257286e958bc76`
  - Left search icon, original trash icon on right, 20px checkboxes filled with exact brand blue, live selected count, existing tick in circular CTA disabled until selection. Desktop live verified 0→2→1, rgb(40,72,196), enabled/disabled tick, confirm removes only selected local row, cancel preserves rows, closing restores arrow, reload restores all seven rows, avatar remains visible. Preview and production READY; mobile not independently tested. No database changes.
- [x] **Keep Vayn 3D visible when Inventory opens** — *ChatGPT* (2026-12-23) — Commit: `b907a38f5111890f0cf11674abf7700fa3f52b69`
  - Removed legacy Inventory condition from avatar visibility and kept dock state consistent. Preview and production READY. Live desktop visually verified avatar stays in the same position when opening and closing Inventory; Ask Vayn input hides and restores. Supersedes the avatar-hiding behavior in Compact Inventory overlay. Mobile not independently tested.
- [x] **Independent Inventory disclosure** — *ChatGPT* (2026-12-23) — Commit: `9f93714c53700dbb25f68bced714d520e5fdb959`
  - Toolbar opens directly with local disclosure state; closes with focus restoration. Removed button-level unfinished-command/loading/confirmation checks and warning append. Text intents retain safeguards; asynchronous submitted commands preserve a subsequently opened overlay. Preview/production READY. Live desktop verified Inventory opened over unfinished /getstarted, closed/reopened, same form and one user message, no warning, no data submitted. Mobile and specifically delayed cloud inference not independently tested.
- [x] **Vayn message-anchored results** — *ChatGPT* (2026-12-23) — Commit: `992fff305aa5e3dedc242fb99548abc2a76b4fbc`
  - New message anchored once 24px below navigation; temporary tail reservation consumed by typing; observer never scrolls, removed automatic next-step heading scroll, preserved validation/suggestion actions. Existing 32px final rest gap. Live desktop `/help` and `/plans` anchored at y=100, second message scroll=270 stayed while response rendered, manual scroll back to 0 retained, bottom scroll=390 with exact 32px gap. Preview/production READY. Mobile and physical keyboard interactions not independently tested.
- [x] **Compact Inventory overlay** — *ChatGPT* (2026-12-23) — Commit: `1ad32b7582ec760958c9ec42868e73cecb6c02ae`
  - Absolute overlay, 368px cap, 32px bottom gradient from transparent to typebox tint, 16px search and 20px icons; hide avatar and composer input, preserve drafts and suppress hidden submit. Preview/production READY. Live desktop verified 362px panel, seven rows, search/clear, empty artwork, and identical result/composer geometry, scroll offsets and padding before/after opening. Mobile not independently tested.
- [x] **Thin Inventory outline** — *ChatGPT* (2026-12-23) — Commit: `4afdcec3f3b5ceceecea371a5659a7d93f1a1d15`
  - Inset each edge of the original white linework by 0.5 CSS px at 128px via transparent black strokes inside the original SVG luminance mask. All 27 path geometries and shared white token preserved; updated asset cache version. Local 128px comparison, preview and production READY; verified live desktop no-results artwork at 128×128px, rgb(250,250,250) and new mask URL. Mobile not independently tested. No billing or backend changes.
- [x] **Deploy pending Inventory artwork after build limit cleared** — *ChatGPT* (2026-12-23) — Deployed `97046ad619ca7c811a93aab2800ba0444b6e269e` to production on Hobby; Vercel READY and `codebanas.com` alias confirmed. Browser visual verification remains pending.
- [x] **Inventory 128px monochrome outline (code)** — *ChatGPT* (2026-12-23) — Commit: `0f9f46ae9681821f39c46098db88ad347ae3d6c7`
  - 128px square; unchanged 27 original paths, dark fills become transparent via SVG luminance mask, rendered with CSS mask and shared --color-text. Locally rasterized SVG at 128px and verified outline/transparent interior. Merged into main. Vercel preview and production blocked by build rate limit; live/mobile verification pending. No paid plan changes.
- [x] **Inventory search motion** — *ChatGPT* (2026-12-23) — Commit: `d9995ca0f571f122ba868c90fe30745ad1768a11`
  - Empty Ask Vayn row and 28px gap collapse/fade during search and restore smoothly on clear; existing drafts remain visible. Natural result height measured with ResizeObserver and animated over 240ms; toolbar remains fixed. Reduced-motion support. Preview and production READY. Live desktop measured intermediate frame and 28→0→28px row/gap, fade 1→0→1, results 264→48→264px and unchanged toolbar Y=826; checked draft retained, empty art message and all seven rows restored. Mobile not independently tested. No backend changes.
- [x] **Inventory search empty state and chevron correction** — *ChatGPT* (2026-12-23) — Commit: `4cc8f5769f5d4d69e5d08caf78a32769a1ca9541`
  - Removed Delete key and asset without replacement, retained physical Delete search clear. Hide Ask Vayn placeholder during nonempty Inventory search, restore on clearing. Chevron points up collapsed/down expanded. Centered original 80px empty SVG and message using 12px gap and 4px grid padding. Preview and production READY; live desktop verified rotation, no key, exact artwork load and size, hidden/restored placeholder, clear and rows. Mobile not independently tested.
- [x] **Inventory chevron and Delete key** — *ChatGPT* (2026-12-23) — Commit: `10c30aa1a6c102476c9b416cb9c897c4614f0918`
  - Removed active/hover highlight and top X; reused row arrow as down/up disclosure. Added supplied Delete artwork adapted to shared colors and 28px proportional keycap. Preview and production READY; live desktop verified transparent button, up/down rotation, search filtering, keyboard Delete and click clearing, restored rows and focus, and 28px key height. Mobile not independently tested. No backend changes.
- [x] **Inventory above composer controls** — *ChatGPT* (2026-12-23) — Commit: `e516989572adf6ffe3eb0c8a19d519703a876315`
  - Expanded Inventory above the intact composer, including the message field and bottom controls. Preview and production READY. Desktop verified identical message/Inventory/submit coordinates before and after opening/closing, preserved draft, search, and toggle. Short-viewport CSS implemented; mobile not independently tested.
- [x] **Inventory search heading** — *ChatGPT* (2026-12-23) — Commit: `7b6809348748249685dd5cf8169862ba8751a896`
  - Removed boxed search, visible Filters and User attributes labels, divider and idle search icon. Editable 28px Search inventory placeholder, shared placeholder color, 24px vertical padding. Preview and production READY; desktop verified open, search, clear, layout and close. No backend changes or mobile interaction testing.
- [x] **Inventory expanded typebox** — *ChatGPT* (2026-12-23) — Commit: `8b77438946132f5b723b293295fc1fbecf7c1589`
  - Preview and production READY. Live desktop verified open, original icons, row hover, search/clear, attribute details, add value and count, back, X and Escape closure, draft preservation and restored focus. Local filter state resets on closure; no inventory data source connected. Responsive CSS implemented; mobile interactions not independently tested.
- [x] **Vayn phonetic intent recognition** — *ChatGPT* (2026-12-23) — Commit: `7920778f425ad80e1f39934f78844c8cd5c6ea92`
  - Production READY; live `Kriat n akount` opened `/getstarted` and displayed the first/last name fields. No form submitted. Canonical phonetic normalization and privacy regression checks passed. Existing workflow, UI, and free plan preserved.
- [x] **Vayn V2 production inference verification** — *ChatGPT* (2026-12-23) — Commit: `8a23a9ab5487f0bded4c01215991844aad681400`
  - Production deployment READY. Live submission of `Cret n acc` opened `/getstarted` after disabling extended reasoning. Local V1 cannot resolve this phrase, so the live result verifies the Gemma fallback. No account data submitted. 45 phrase, 18 workflow and provider mock checks passed. Free plan retained.
- [x] **Vayn V2 — Gemma 4 cloud-assisted intent recognition** — *ChatGPT* (2026-12-23) — Commit: `932fe3bf2f498421ecb1eddb331a430e933e17bf`
  - Local V1 first; constrained unresolved phrases can call Workers AI through a server-only endpoint. Strict label allowlist, limited vocabulary, no conversation/form data, no logs, bounded request body and timeout, per-instance burst limit, fail-closed clarification. Existing authorization/confirmation and UI remain intact. Local 45 phrase, 18 workflow and cloud mock tests passed. Production credentials configured; preview inference and live provider test require deployment. No paid plan.
- [x] **Vayn submitted-message bubble** — *ChatGPT* (2026-12-22) — Commit: `6151057d135120b14a061cf8d66fb3fa9fa55e1e`
  - Composer submissions render immediately at the top of the results sequence, right aligned, with content-fit width up to 75% of the typebox, auto-height multiline wrapping, shared 20px radius and 12px padding. Brand blue #2848C4 and white #FAFAFA have 7.15:1 contrast. Messages remain in browser state only. Preview build READY; 45 phrase and 18 workflow checks pass.
- [x] **Vayn-only interface and Inventory label** — *ChatGPT* (2026-12-22) — Commit: `f165843e7ce8b3d937abafbc1a248b13b2e99bb8`
  - Removed the mode switch and concept-app catalog, moved the account/Inventory controls to the left, introduced the two-second greeting and legacy heading states, and made submissions switch immediately to results. Inventory is a placeholder availability notice, not a mock catalog. 45 phrase and 18 workflow checks passed; Vercel preview READY.
- [x] **Vayn V1 — local intent classifier** — *ChatGPT* — Commit: `36b202fb0d681a52076ae8d048b1efd7b12b0feb`
  - Trained an original linear model on 830 synthetic examples; 45 phrase regression tests and 13 workflow checks passed. Preview build READY. Vayn mode resolves five CLI command categories and Apps, defers uncertain requests, and preserves explicit commands, access checks, confirmation and form validation. No external AI API or new data storage. Browser end-to-end verification remains to be checked independently.
- [x] **Reduce browser tab favicon logo size** — *ChatGPT* (2026-12-22) — Commit: `99b7bf4f5dd6401a1ea77f948468e5e62de0f876`
  - Reduced the logo's canvas coverage from about 89% to 80% in all three favicon SVGs, keeping paths and colors unchanged. Versioned both theme URLs to refresh browser caches. Verified exact remote asset contents; production deployment verification follows.
- [x] **Merge shared AI team workflow rules into `AGENTS.md`** — *ChatGPT* (2026-12-22) — Commit: `1169238ce79bb9c70a9b9410a6e26db34870731f`
  - Preserved all existing website rules verbatim and appended cross-agent synchronization, task coordination, branching, verification, security, and reporting instructions. No website code or design was changed.
- [x] **Retain mobile app shared-memory files** — *User / ChatGPT* (2026-12-22)
  - Leave `codebanas/Codebanas-App` documentation intact for future mobile development; do not mix its rules with this website.
- [x] **Initialize shared project memory (`CHANGELOG.md` and `TASKS.md`) on `codebanas/my-website`** — *Gemini* (2026-12-22)
  - Created `CHANGELOG.md` and `TASKS.md` in the repository root without modifying website code or overwriting `AGENTS.md`.

## Known Issues & Notes
- Gemini initially could not read the full `AGENTS.md`. ChatGPT subsequently retrieved it and completed the workflow merge without removing existing preferences.
- All three agents must read the latest shared files to stay synchronized; private chat sessions and uncommitted work are not automatically shared.


## CG-AR-FUR-PRESETS-2026-12-27 — Nine AR robot surfaces (local)
- **Owner:** ChatGPT (CG); AG is the local installer only.
- **Scope:** Six new mobile-oriented surfaces (Micro Suede, Teddy Plush, Curly Sherpa, Shaggy Fur, Fleece, Brushed Mohair), legacy Rubber/Velvet/Fluffy retained. Existing Fluffy defaults unchanged. Per-style length/density settings, texture detail, groom direction for long fur, sheen and motion strength; original color/gradient options retained.
- **Validation:** Five Node/Three.js simulation suites passed using decoded-equivalent current GLB, including walking, existing clips, limb poke, all new presets and shader uniforms. Actual inserted GLSL snippets compiled and rendered in the offline OpenGL ES 3 studio test. Full browser PBR and iPhone AR acceptance are pending.
- **Next:** Test on localhost/iPhone; select Shaggy Fur and Auto quality, cycle styles/gradients/animations, inspect visor/vents/shadows, switch quality and assess performance. No commit/push/deploy until Robert approves.

<!-- CG-AR-DESKTOP-PREVIEW-2026-12-27 -->
### Desktop AR preview sizing
- [x] Implement independent large-screen studio preview and responsive camera fit.
- [x] Check camera projection, desktop layout math, zoom and hit ray.
- [ ] On localhost: verify 1920×936 approximately 520px standing character height, controls accessible, every animation and fur preset, limb clicks, desktop reset and resize.
- [ ] On iPhone: verify XR8 permission, tap placement, physical sizing, shadows, and pinch-walk remain unchanged.
- [x] User explicitly approved publishing this desktop update (2026-12-27). Future changes still require approval.
- [x] Prior desktop preview production deployment confirmed READY; desktop/iPhone visual regression still pending. AG: pull latest main before further work; do not re-install the ZIP over this committed change.

<!-- CG-AR-FULLVIEW-GRADIENT-2026-12-27 -->
### Full viewport and gradient-only appearance
- [x] Full-screen desktop frustum, centered model, floor covers all four corners; HUD no longer controls framing.
- [x] Fixed shaggy defaults, device-specific shell budgets, gradient-only UI and random/swap/reset actions.
- [x] Projection tests at 7 viewport sizes, 250 randomized gradients, JSX syntax, real decoded GLB 4/8 shells and 23 morphs passed.
- [ ] Verify live desktop: full gray floor without black edge, hide/show HUD without camera shifts, all animations and limb hit tests.
- [ ] Verify iPhone: real tracking, physical scale, Balanced fur performance, gradient edits and pinch walk.
- User approved publishing this change. AG: pull latest main before further work; do not reapply previous installers.

<!-- CG-AR-FIXED-CAMERA-2026-12-27 -->
### Fixed desktop camera framing
- [x] Set old aerial target (68% of former size) as new default 100% preview. Remove all animation-driven zoom interpolation.
- [x] Projection/corner coverage tests at seven screen sizes and manual zoom limits passed. Sampled actual decoded Jump_360, Front_Flip and Back_Flip mesh vertices at 30 Hz; all within the default frame including conservative fur allowance. JSX syntax passed.
- [ ] Verify live desktop flips/jumps, no automatic zoom movement, and manual slider/reset. Manual enlargement may crop aerial poses; reset to 100% for full clearance. iPhone AR unchanged and still needs device verification.
- User approved this update. AG: pull latest main before further work; do not reapply old installers.

### Desktop drag camera orbit (CG, 2026-12-27)
- [x] Local isolated change against main 9b461938ae24617b9e1eb71178c33c9739ab7624; desktop camera/gesture and regression tests only.
- [x] Existing viewport/zoom and new orbit/floor/ray checks passed. Decoded-equivalent robot with exact upstream personality controller falls at the upper stop, recovers at the original front view, and turns when the camera circles it.
- [ ] Browser drag/click/HUD interaction and physical iPhone XR8 regression need testing. User approved pushing this update (2026-12-27); Vercel production READY with codebanas.com alias. AG: pull latest main before further work; do not reapply old installers.

### Inverted vertical orbit and shared dark environment (CG, 2026-12-27)
- [x] Isolated local update based on e390c4dc7863aa1a60cc9d0e2be5ac1d47f39f56; desktop only.
- [x] Existing framing, inverted direction, token lookup, unlit floor and preserved lighting references, decoded model fall/recovery/turn tests passed.
- [ ] Actual browser visual/drag acceptance needs testing (local Chromium executable unavailable). Pure black floor makes black contact shadows visually blend in. Mobile unchanged. User approved pushing to Vercel (2026-12-27); production READY with codebanas.com alias. AG: pull latest main before further changes.

### Desktop overhead fall recovery (CG, 2026-12-27)
- [x] Isolated against b3ff6682b3946e64dd77fd197108cd0f51da4bcb; controller, desktop option and regression only.
- [x] Decoded robot regression: automatic get-up while overhead or after orbiting sideways, repeat prevention, rearm on lowering, manual recovery, and unchanged physical AR camera-return recovery. Camera projection/token tests and JSX syntax passed.
- [ ] Real browser acceptance pending; Robert authorized automatic Vercel publication for tested requested website changes. Vercel production READY with codebanas.com alias.

### Desktop Vayn hover cursor (CG, 2026-12-27)
- [x] Isolated against 6fddf59ccb26157b74a2b7a87fa9d604ff85b679; desktop cursor and shared click hit testing only.
- [x] Cursor state, canvas offset and bounds, visibility, moved mesh, decoded GLB front/side/back/falling hit tests, existing orbit/framing/recovery tests and JSX parse passed.
- [ ] Actual live browser mouse interactions and mobile regression need testing; production READY with codebanas.com alias.

### Studio shadows and responsive desktop clicks (CG, 2026-12-27)
- [x] Isolated against 5e4ac6b7f3501a82253e783e0f36e6b09275cb6c; studio contact shadows and desktop mouse reaction timing.
- [x] Fake-timer tests verify immediate desktop limbs/triple, 220ms double, preserved mobile 320ms; decoded robot verified provisional limb reaction safely replaced by either flip. Shadow allocation/disposal, unchanged lights, cursor/orbit/recovery and JSX checks passed.
- [ ] Actual browser and mobile device verification pending; production READY with codebanas.com alias.

### Vayn random idle personality (CG, 2026-12-27)
- [x] Isolated against f42a8bd7b1fd1a3d21dac8445c17113187feb76b; new original rig animation clips and shared idle scheduling, wider seated support.
- [x] Decoded robot tests: all seven choices start after 15 seconds, 5-second pause after each whole routine, sit/stand completion, user/camera activity reset, wave/yoga hand positioning and wider seated hand separation with unchanged height. Existing desktop regressions passed.
- [ ] Actual rendered desktop/mobile visual acceptance pending; production READY with codebanas.com alias.

### Desktop Vayn keyboard and pointer head controls (CG, 2026-12-27)
- [x] Implemented against 88eea30fa336df00e59fde76f048e17c5e0960d1 in isolated workspace; desktop keyboard, fixed-direction three-step locomotion, pointer-only head tracking; preserve XR8 and idle behavior.
- [x] Decoded robot tests: taps rotate without translation; holds turn before walking, three footfalls with planted third step, all four directions, no repeat; sit/stand, jump, held fall/release recovery, front-only head, keyboard input guards. Existing desktop and idle tests and JSX syntax pass.
- [ ] Actual rendered browser input/visual and physical device tests pending; production READY with codebanas.com alias.

### Desktop scroll steps, game-style WASD and shared seamless pose transitions (CG, 2026-12-27)
- [x] Isolated against 7208f6ae16653a69962ce068ffcad6cdf1595d90; desktop wheel input, continuous WASD gait replacing tap-turn/three-step behavior, shared rig transitions, no asset changes.
- [x] Decoded rig: scroll direction, timing/guards, head neutral and resume, busy/side/back rejection, exact step/closing gait; last visible bone world pose equals transition first frame for scroll/sit/stand/jump/interrupted fall and both 90° turn commits. Updated keyboard tests verify tap-to-walk, directional steering, continuous hold, release/settle and existing other keys; cursor, framing, orbit, fall, click and seven idle tests pass. JSX syntax passed.
- [ ] Actual rendered desktop/mobile transition quality and device input acceptance pending; production READY with codebanas.com alias.

### Vayn idle limb reactions (CG, 2026-12-27)
- [x] Isolated against d2d8ffe752b208b57b1227bf19adf616112b9b19; random idle selection only, use existing arm/foot tap layer and leave head/fall, manual controls and timing unchanged.
- [x] Decoded rig tests confirm seven choices, exact manual tap limb pose parity, no idle turn/fall, 15s/5s timing, no consecutive repeats, auto stand, manual interruption and existing desktop regressions.
- [ ] Live rendered visual/device acceptance pending; production READY.

### Vayn smooth idle return to launch (CG, 2026-12-27)
- [x] Isolated against 452978a2821d75851a0bc1e9916cff695c692c3b; return to placed starting stance with planted gait before random idles, no teleport.
- [x] Rig test: four directions return to exact original position and facing (largest anchor step under 5mm/frame at 60Hz), starts only after 15s, manual seated stand and nonzero real-world placement, user movement interruption, existing idle and desktop regressions pass.
- [ ] Live desktop and physical mobile visual acceptance pending; production READY with codebanas.com alias.

### Fixed desktop camera, focus and Difference cursor (CG, 2026-12-27)
- [x] Isolated against 6c9048bd2d11fa958f0192ab433ef5620304bf47; latest upstream CSS fetched and verified, keyboard focus and cursor, fixed desktop camera only.
- [x] Tests: focused button accepts WASD, native Space still works on explicitly focused buttons, panel edit guard, canvas focus restoration, no runtime orbit, fixed camera across frame/zoom, 8/16px cursor styles and exact posed silhouette; all decoded-rig and idle return regressions passed. JSX parse passed.
- [ ] Actual live browser CSS compositing, pointer feel and focus acceptance pending; production READY with codebanas.com alias.

### Responsive WASD and direct desktop launch (CG, 2026-12-27)
- [x] Remove 180ms keyboard gait lead; blend into keyboard walking over 75ms, allow reduced forward stride while pivoting, shorten keyboard-only footfalls/settle. Keep other transitions and mobile timing. Suppress idle countdown while a key remains held at the boundary.
- [x] Auto-launch large fine-pointer viewport without camera permission; no start-card flash; preserve mobile Start AR and desktop retry on failure.
- [x] Decoded rig: first detectable movement 17–50ms vs 200–217ms; directional steps, planted gait, settle, idle return, scroll, action transitions. JSX and auto-launch guard checks.
- [ ] Actual rendered desktop start, motion feel and physical mobile acceptance pending; production READY.

### Adaptive desktop rendering for lower-end computers (CG, 2026-12-27)
- [x] Desktop adaptive 3/4/6/8-shell rendering and internal resolution budget, starting conservatively; never remove fur or skip action updates. Low-memory/few-core devices start at economy with no MSAA. Hysteresis, background-tab guard, unchanged CSS framing/hit testing and mobile rendering.
- [x] Simulated frame-time transitions and decoded real rig checks: all budget levels, gradient retention, shared skeleton/morphs, walk/jump/sit/fall/recovery with economy fur, unchanged mobile 4 shells; previous regressions and JSX parse.
- [ ] Actual lower-end browser FPS and appearance acceptance pending; production READY.

### Native white desktop cursor, no stage outline, sensitive scrolling (CG, 2026-12-27)
- [x] Replace DOM-following Difference/blue cursor with centered native white 8–16px images and 160ms stepped size animation. Exact posed hover stays in render loop; click remains exact. Remove focus outline only on canvas, keep keyboard focus.
- [x] Lower wheel threshold from 24 to 4 normalized pixels; remove wheel-only gait lead, use .33s advancing/.28s settling and .10s entry blend; accept scroll in quiet gaps between idle actions but not active routines. Preserve front-only/other-action guards and no buffered motion.
- [x] Decoded rig tests for cursor/scroll, quicker first movement and settle, seamless transition, WASD, idle/fall/mobile and render-tier regressions; JSX passed.
- [ ] Actual browser cursor animation and outline visual acceptance and lower-end FPS pending; production READY with codebanas.com alias.


## Antigravity (AG) — final CG handoff, 2026-12-27

Robert requested this handoff. Latest deployed application baseline is **e31f3a095b04d51ea14d6219130cf5ab356fdbbb**, production Vercel deployment **dpl_3e5faqEBAvY4fcobcRVxmBy1wYPb**, https://codebanas.com/ar, verified READY. The documentation-only handoff commit follows it. Before working, fetch origin/main, inspect git status and reconcile any local AG changes; do not reset or overwrite uncommitted work. Do not reapply obsolete local patches or zip installers. Read AGENTS.md for the current rules.

### Final accepted implementation requirements
- Desktop opens directly without a camera permission prompt or start card; fixed camera with no drag/orbit; shared dark site token; no desktop contact shadows. Mobile/touch-first AR retains camera permission, physical tracking, placement, lighting, shadows and pinch walking.
- Native centered white cursor: 8×8 outside Vayn, 16×16 on exact posed clickable meshes, stepped 160ms growth/shrink; no blue, Difference blend, DOM-following cursor or canvas focus outline. Preserve keyboard focus and native HUD controls.
- Game-style continuous WASD; no standalone turn action, immediate gait entry, turn while advancing, smooth planted feet and release settle. W back, A left, S front, D right. Space jumps, C toggles sit/stand, hold Ctrl 250ms falls and release recovers. 75ms entry blend only for WASD; default 180ms shared pose transition otherwise except wheel entry 100ms.
- Wheel up forward/down backward with 4px normalized threshold (was 24), one advancing step plus closing footfall, immediate start, .33s/.28s gait. Only while normally standing/front-facing with no active action; no queued wheel motion. Neutral head on scroll, resume pointer tracking only on a genuine mouse movement. Head-only pointer tracking when permitted, front-facing, outside the body.
- Idle begins after 15s of inactivity; 5s between completed routines; random one/two-hand wave, arm/foot reactions, sitting then standing. No head fall, yoga, looking around or turning as idle. Smoothly walk back to launch position and original heading before random idle; hold inputs prevent idle even at movement boundary.
- Desktop adaptive render tiers with 3/4/6/8 visible fur shells, pixel budget and frame-time hysteresis. Preserve shaggy fur, color/gradient settings, full rig, animation and action logic. Weak hardware starts at 3 shells with no MSAA; other desktop starts 4, and upgrades/downgrades automatically. Mobile remains 4 shells. Do not sacrifice actions or disable fur.
- Preserve RoomEnvironment/PMREM, original GLB, skeleton/morphs, current appearance gradient controls and XR8 physical AR pipeline.

### Latest commits
- `61f8c81f97d43a60c58c685d394857ae4fad157e`: focus and fixed camera (old Difference cursor superseded).
- `7ec2471d8778ba910e5f0026b99195b7cd72401f`: responsive WASD and direct desktop launch.
- `617aff74727d26925a11a5d5f5cdb1bb795c9f50`: adaptive desktop fur and render resolution.
- `e31f3a095b04d51ea14d6219130cf5ab356fdbbb`: final native white cursor, no outline, sensitive wheel.

### Verification and next steps
All 11 automated AR test suites (decoded actual robot rig) and JSX parse passed. Vercel production READY. Actual browser cursor appearance, white border removal, wheel feel, low-end GPU FPS/visual fur quality, and physical mobile AR still require device acceptance; do not claim device measurements. Test these before proposing further changes. Robert expects test-first, scoped commits and automatic push to Vercel after changes pass; preserve the live version if tests fail.

### Vayn Figma color picker (CG, 2026-12-27)
- [x] Desktop Appearance entry opens centered 48px-bottom Figma component; 11 matching swatches, 20px exact Figma icons, active-color pills, HSL lightness slider, live preview, commit/cancel, swap, existing tokens. Retain mobile panel and gradient renderer.
- [x] Pure color math, asset/dimension, draft/commit, token and regression tests; JSX syntax.
- [ ] Actual visual and interactive browser acceptance pending; production deploy authorized.

### Shared system appearance (2026-12-27)
- [x] Main site, account popup, navigation, inventory/composer, native controls, Vayn studio, picker and AR neutral elements use system-driven shared tokens; light borders and reduced studio illumination.
- [x] Automated theme listener/material/light/shadow test, all 13 AR regression suites and JSX syntax.
- [ ] Device visual acceptance on light/dark desktop, phone and real-world XR8; verify actual browser appearance changes without reload.

### Neutral picker and seated keyboard controls (2026-12-27)
- [x] Black/white endpoint ramps have opposite high-contrast thumbs; chromatic range remains centered. Light studio soft contact shadows follow the rig; dark releases shadow resources.
- [x] C sits only, never restarts seated poses. Space stands only when seated/sitting; fresh Space after standing jumps. Automated decoded-rig and theme regression tests.
- [ ] Visual acceptance on the live site.

### Vayn dances (2026-12-27)
- [x] Add Groove, Disco, Robot Pop, Shuffle and Bounce beside the existing dance; shared HUD and smooth loop/stop/switch/keyboard interruption.
- [x] Test generated tracks, matching loop endpoints, distinct poses, stationary placement and decoded-rig action continuity.
- [ ] Visual acceptance of the actual dances on desktop/mobile.
- [x] Fix neutral slider state across live theme changes: semantic neutral draft, opposite thumb and endpoint, live preview, committed colors unchanged until Save.

### Dance selection refinement (2026-12-27)
- [x] Keep Original, Shuffle, Bounce; remove Groove, Disco, Robot Pop; add five original footwork choices. Random 35° side per dance start, smooth entry and return, stationary placement.
- [x] Actual decoded rig tests for both side choices, loop seams, transitions, distinct moves, ground contact and keyboard action takeover.
- [ ] Visual approval on the live device.

### Shared neutral slider (2026-12-27)
- [x] Figma 6296:148 full-range white/black slider replaces separate neutral ramps. Track reverses with appearance; exact selected shade remains unchanged and native range thumb mirrors correctly.
- [x] Test all 251 neutral shades in both directions, Difference compositing implementation, existing chromatic range and draft/commit behavior.
- [ ] Browser/device visual review of actual rendered blend.

### Dance polish and new routines (2026-12-27)
- [x] ChatGPT — main (scoped changes from 8cf8a8a): stabilize existing dance leg tracks with forward knee poles and neutral-relative aiming; retain approved routines and add Booty Shake, Head Bounce, Shoulder Roll, Hip Sway, Arm Pump and Body Roll. Decoded-rig tests for frame-to-frame leg motion, contact, hands reaching knees, loops, angle and action interruptions passed.
- [x] Neutral slider uses resolved physical endpoints, clear borders and Difference only on black/white/gray; chromatic thumb solid black with white ring. All 251 shades round-trip.
- [ ] Actual visual review of dance motions and light-mode picker on desktop/mobile.

### Distinct footwork and Booty Shake clearance (2026-12-27)
- [x] ChatGPT — main (base a9c5404): remove Kick Step and Diagonal Step as requested; lateral lead/follow Side Step, contrasting low Heel Tap, faster Body Roll (3.6s vs 5.2s). Booty Shake elbows outward and mitts forward of the thighs, actual skinned vertex envelope clearance checked; exact knee contact not forced.
- [x] Decoded-rig tests for 12 selections, removed names, foot contact, leg angular continuity, distinct lateral root travel, limb clearance and transitions.
- [ ] Visual review with visible fur and both randomly selected dance directions on Robert’s device.

### Continuous dance loops (2026-12-27)
- [x] ChatGPT — main (base 395bedc): remove per-cycle generated fade-to-rest; maintain full-strength choreography over every repeat, using existing shared transition only when starting/stopping/switching. Keep original dance and all 12 selections.
- [x] Decoded-rig test verifies matched poses, ongoing movement at the seam, no fallback to neutral pose, leg/floor/arm clearance and transitions; old fade implementation fails the new seam regression.
- [ ] Visual playback review on the live device.

### Fixed neutral slider across appearance modes (2026-12-27)
- [x] ChatGPT — main (base 001f055): only neutral palette swatch follows theme foreground; neutral range always white-left/black-right with unchanged thumb, shade and physical outline. Keep Difference thumb, colored ramps and existing Save flow.
- [x] Test 251 grayscale round trips with identical mapping/track in both modes; system theme and JSX/CSS parsing passed.
- [ ] Actual browser visual review.

### Neutral swatch troubleshooting (2026-12-27)
- [x] ChatGPT — main (base fae158c): per Robert's request, use the dark-mode white palette swatch in both modes; disconnect picker color selection from system appearance, retain the fixed grayscale slider and Difference thumb.
- [ ] Light-mode visual confirmation by Robert.

### Responsive Vayn studio on every device (2026-12-27)
- [x] ChatGPT — main (base 3c03f41): same camera-free studio, fur, live theme, portrait/landscape fit and shared input/animation paths on phone, tablet and desktop. Preserve dormant XR8 camera placement for a future opt-in feature.
- [x] Touch walk/step/jump/sit/hold-fall, body taps, background head tracking; wrap/scroll all settings and resize the existing color picker without changing color mapping.
- [x] Automated input equivalence, framing, existing rig regression and source checks.
- [ ] Actual phone/tablet touch and visual review on Robert’s devices, including both appearances.

### Gesture-first Vayn mobile studio (2026-12-27)
- [x] ChatGPT — main (base 9732c9b): remove on-stage movement buttons; tap, swipe/hold walking, swipe body jump/sit, hold/release fall, hold-drag head, pinch wheel-equivalent steps, two-finger tap settings.
- [x] Relative tilt and deliberate shake using browser motion sensors, optional permission only in settings when required. No camera; preserve original rig, appearance, desktop keyboard, and dormant XR8 branch.
- [x] Automated gesture classification, double-contact arbitration, cancellation, motion debounce and full regression suite.
- [ ] Actual Android/iOS multitouch, motion permission and visual acceptance.

### Compact studio character-only 24px side clearance (2026-12-27)
- [x] ChatGPT — main (base 6a6d443): constrain outward walking and all final rendered poses including skin/morph/limb and fur extent, without body/canvas padding or cropping. Preserve inward walking, idle home, dance anchor lock and desktop behavior.
- [x] Decoded-rig tests: both held walk directions settle/reverse at rails, all actions/dances at four facings and boundary positions; compact portrait/landscape zoom fit and actual vertex containment.
- [ ] Physical-device visual and performance acceptance.

### Seated studio head tracking (2026-12-27)
- [x] ChatGPT — main (base 3669355): enable the same front-facing head-only aim while settled in a manual seated pose on all screen sizes. Existing mouse, hold-drag and tilt input paths are retained.
- [x] Actual rig regression: seated horizontal/vertical gaze, smooth neutral return, unchanged torso/anchor, side-facing and manual head restrictions; existing keyboard action and idle tests.
- [ ] Physical-device visual review.

### Compact picker selection outline (2026-12-27)
- [x] ChatGPT — main (base ae306a2): move selected and keyboard focus outlines to square swatch visuals, remove duplicate neutral inset border, retain 36px mobile hit height and existing palette/neutral slider.
- [x] CSS parsing and color picker regression checks.
- [ ] Physical iPhone visual review; local Chromium binary unavailable for rendered browser check.

### Keyboard aliases and dedicated settings idle delay (2026-12-27)
- [x] ChatGPT — main (base b3bdaea): arrow/WASD aliases preserve held gait and mixed release; Page Up/Down uses existing wheel-step callback and busy/front gating.
- [x] Dedicated appearance and future settings share a two-second opening timer, preserve five-second repeat and 15-second normal delay, smoothly stop dance and complete finite recovery; settings editing doesn't restart idle. General action HUD unaffected.
- [x] Actual rig and input regression tests.
- [ ] Physical-device acceptance.

### Full-height studio hero typography (2026-12-27)
- [x] ChatGPT — main (base 9ac5442): three centered uppercase lines behind Vayn, 16px line gap, shared theme and responsive screen gutters; preserve model, controls, lights and shadows.
- [x] Hero regression, CSS/JSX parse and all 18 AR/system-appearance test files passed.
- [ ] Rendered desktop/mobile visual acceptance.

### Edge-aligned studio hero (2026-12-27)
- [x] ChatGPT — main (base 6e3f4d2): justify each line word-by-word using independent 24px viewport insets, retain previous hero top, end the typography block 24px above the projected launch-shadow upper bound; preserve theme and the model's interaction area.
- [x] CSS/JSX parsing and responsive hero geometry tests; all 18 AR/system-appearance regression test files passed.
- [ ] Physical-device visual acceptance, including optical glyph/shadow spacing.

### Oversized center hero word (2026-12-27)
- [x] ChatGPT — main (base 2eef368): keep the six edge words in the same three rows; let I’M span the center column and align to the bottom, sizing to available width/height with a 16px gap on both sides. Preserve 24px independent viewport insets, theme, shadow clearance and all Vayn actions.
- [x] CSS/JSX parsing and all 18 AR/system-appearance regression test files passed.
- [ ] Physical-device visual acceptance, especially cap alignment and center size.

### Two-line studio hero (2026-12-27)
- [x] ChatGPT — main (base 4fa9ee4): remove oversized I’M concept; left-only HELLO, I’M above a full-width VAYN NICE TO MEET YOU line. Fit the bottom line from its actual font metrics and prioritize that width, with at least 16px vertical clearance, existing 24px viewport insets, top/shadow alignment and theme. Preserve all character behavior.
- [x] CSS/JSX parsing and all 18 AR/system-appearance regression test files passed.
- [ ] Physical-device visual acceptance.

### Vayn signature and adaptive hero rows (2026-12-27)
- [x] ChatGPT — main (base 8dcf5c5): use the exact Figma signature asterisk (node 6302:202), replacing only the O in HELLO; align I'M to the top right, keep top on one row, split bottom into VAYN NICE / TO MEET YOU at 767px and below. Preserve theme, 24px independent gutters, 16px minimum row gap, shadow reference and character controls.
- [x] Verified local 64×64 SVG, responsive geometry, CSS/JSX parsing and all 18 AR/system-appearance regression test files.
- [ ] Physical-device visual acceptance.
- [x] Follow-up: live browser did not draw the mask despite verified production SVG; use the same file as a regular cap-height image with theme-specific black/white filter.

### Shift and device-shake gradient generation (2026-12-27)
- [x] ChatGPT — main (base f50ee16): generate a new pair of colors using the existing randomized-gradient generator on either Shift key or deliberate mobile shake, update the saved picker state, preserve the fur quality, and smoothly blend only the shared fur/body color uniforms over 360ms. Ignore repeats and duplicate held Shift keys; protect settings and keyboard shortcuts.
- [x] Remove phone-motion dance triggers (including dormant camera branch) while preserving manual dance choices, motion permission and tilt/head controls. Spotify playback remains future work.
- [x] Gradient blending, keyboard and shake routing tests and all 18 AR/system-appearance regression test files passed.
- [ ] Physical mobile shake and motion permission acceptance.

### Difference-blended studio cursor (2026-12-27)
- [x] ChatGPT — main (base 5dc4153): use Difference over open studio only; solid cursor over Vayn, settings, CTA and future typebox. Smooth 12/24/16px sizes, raw pointer position, preserve hit tests and touch.
- [x] Cursor routing, direct position updates, hit tests on the actual posed mesh, CSS/JSX parsing and all 18 AR/system appearance regression tests passed.
- [ ] Browser/device visual acceptance.

### Responsive hero hierarchy (2026-12-28)
- [x] ChatGPT — main (base 1c9e018): keep HELL*, I'M at least 25% larger than the lower text, minimum 16px row gaps, existing responsive rows and typography bounds.
- [x] More than 1,400 responsive layout combinations, CSS parsing and all 18 AR/system-appearance regression test files passed.
- [ ] Physical device visual acceptance.

### Navigation cursor Difference (2026-12-28)
- [x] ChatGPT — main (rebased on 4d3c99f): apply Difference to all clickable shared navbar controls in the Vayn studio, retain 16px cursor and solid non-navbar settings/CTA.
- [x] Cursor mode/interactive-target regression, actual rig hits, CSS parse and all 18 AR/system-appearance test files passed.
- [ ] Live visual device acceptance.

### Centered viewport studio and bottom CTA (2026-12-28)
- [x] ChatGPT — main (base 0f9940f): center avatar and hero in the full viewport on every screen; replace floating promotion with a fixed full-width 64px brand-blue bottom link, left copy without AI, right existing typebox arrow.
- [x] Center projection on portrait/landscape at each zoom, typography fit, exact CTA arrow and bar geometry, CSS/JSX parse and all 18 AR/system-appearance test files passed.
- [ ] Physical-device visual acceptance.

- [x] ChatGPT — apply the 4px hero type scale (160px desktop, 64px phone, intermediate tablet sizes), wrapping/hyphenation and fixed baseline; 17 targeted tests pass.

### Extended Vayn appearance styles (2026-12-29)
- [x] ChatGPT — main (base 8d8a14d): convert seven supplied GIFs to grayscale masks; include mixed-size polka dots, cow print and four-tone camouflage in the tap rotation.
- [x] 23 targeted regression tests plus actual-rig pattern shader checks passed.
- [ ] Physical-device visual acceptance; verify Vercel production after push.

### Animated replacement GIFs (2026-12-29)
- [x] ChatGPT — main (base 7ccb571): match four replacement GIFs to original single-frame sources and add a fifth checkerboard tunnel. Preserve nine animated styles, three procedural prints and three original static gradient patterns.
- [x] 24 targeted regression tests, actual-rig shader uniform checks and all five atlas frame counts/durations/distinct frame checks passed.
- [ ] Verify Vercel deployment and physical-device visual acceptance.

### Outer-edge GET VAYN color picker and raised hero (2026-12-29)
- [x] ChatGPT — main (base 1bcf242): preserve both hue endpoints and GET VAYN text; use arc-length top hue and bottom full-range lightness, raise enlarged CTA and coordinate typography/avatar with measured terms and reserved picker.
- [x] Eleven targeted picker/navigation/curve geometry tests passed; source-only workspace lacked Three.js/Next.js for full local rendering.
- [ ] Vercel build verification and physical-device visual acceptance.

### Detached color picker thumbs (2026-12-29)
- [x] ChatGPT — main (base b39fb6a): replace Difference handles with 20px selected-color circles with theme outlines and 8px gap, follow rounded track; preserve existing picker actions and responsive clearance.
- [x] Twelve focused regression tests passed, including exact 8px gap and invertible thumb projection at four scales.
- [ ] Vercel production and physical-device visual acceptance.

### Persistent inline Vayn appearance picker (2026-12-29)
- [x] ChatGPT — main (base 056d72e): raise current-size color-wheel CTA, activate via tap/drag/icon or permitted mobile shake, replace bottom nav with X/swap/tick and preserve the terms, baseline and style cycling.
- [x] Fifteen focused picker, geometry, navigation and mobile motion regression tests passed.
- [ ] Vercel build and physical iPhone acceptance; full Three.js tests require dependencies not present in the source snapshot.

### Persistent handles and timed centered icon groups (2026-12-29)
- [x] ChatGPT — main (base 35d9c17): show all three handles in normal view; keep X/swap/tick centered in the original tool group, match icon weight, smoothly restore tools after 5s idle without interrupting drag.
- [x] Fifteen focused tests passed, including fake-clock timer and responsive handle geometry.
- [ ] Vercel production and mobile visual acceptance.

### Desktop Vayn frame and color wheel (2026-12-30)
- [x] ChatGPT — main (base 76fcaf9): lower desktop hero and wheel, shrink Vayn with extra terms clearance, preserve the 24px side and 16px + 32px ground-contact limits and mobile layout.
- [x] Sixteen focused tests passed, including desktop-fit geometry and unchanged mobile/short-height behavior.
- [ ] Vercel production and physical-device visual acceptance.

### Lift desktop group to reference line (2026-12-30)
- [x] ChatGPT — main (base 13e442a): shift all three elements 36px up together, preserve scale and rails.
- [x] Sixteen focused tests passed, including desktop frame shift and mobile invariance.
- [ ] Vercel production and visual acceptance.

### Restore GET VAYN hover arrow (2026-12-30)
- [x] ChatGPT — main (base 9b692e6): restore exact Figma arrow animation without changing wheel, slider or CTA layout.
- [x] Seventeen focused tests passed.
- [ ] Vercel production and visual acceptance.

### Mobile composer keyboard framing (2026-12-30)
- [x] ChatGPT — main (base 13e565c): fit the visible Vayn and ready/typing heading above the real composer on small screens; preserve normal studio framing, results visibility and navigation. 39 focused tests passed. Superseded by typography-sized composer framing at user request.
- [ ] Physical iOS keyboard and rendered WebGL acceptance; production build verification.

### Typography-sized composer Vayn (2026-12-30)
- [x] ChatGPT — main (base b30050b): replace mobile keyboard projection with cap-height + 32px avatar on all composer screens, restore interaction whenever input is not focused and results are absent. 39 focused checks passed.
- [ ] Physical-device/webGL acceptance pending.

### Theme-aware default Vayn launch gradient (2026-12-30)
- [x] ChatGPT — main (base 7fbd9c6): signature green top, typography-colored bottom, follow theme while default remains selected, preserve custom gradients and picker. 43 focused checks passed.
- [ ] Real WebGL and physical-device visual acceptance pending.
