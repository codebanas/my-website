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

## 2027-01-02 — Banas profiles and scene personalization
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/[code]/page.js, [code]/personalize/page.js, checkout/CheckoutForm.jsx, ar/ar-harness.js, ar/ar.module.css, ar/ar-color-picker.jsx, ar/ar-color-picker.module.css, ar/profile-style.mjs and its tests, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after d9657ed
- **Summary** Restore idle and interaction controls on profiles. PERSONALIZE opens a dedicated scene player with persistent instructions, move and counter. Refresh the emoji trio independently of the plan and material saved locally at preview checkout. Account sync and device verification remain pending.
- **Checks** Six profile and scene tests passed, esbuild syntax checks.

## 2027-01-02 — Stepped directional scenes
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/ar/ar-harness.js, ar-scene-list.mjs, ar-scene-list.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after 6bd62df
- **Summary** Idle_Soft lacks Root.quaternion. Added explicit directional idle tracks and a scene player that uses the robot's existing left/right steps to reach absolute headings. A half turn uses two 0.68s steps. Rapid swipes retarget at the next foot plant. The pose holds until another scene is chosen. Public personality controls unchanged.
- **Checks** Three Node tests passed. Actual GLB bone tracks passed cardinal headings, held idle, 25 rapid changes and exit to Dance. AG can run node --test rebuild/app/ar/ar-scene-list.test.mjs with dependencies installed and check /A7K9M2 in a browser. Live visual review pending.

## 2027-01-02 — Add `TURN FRONT` and `TURN BACK` to scene list
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-scene-list.mjs`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `acd9cb4` on `main`
- **Summary:** Added `TURN FRONT` and `TURN BACK` entries to `SCENE_ANIMATIONS` (now 24 total) using a cloned `Idle_Soft` root yaw pose helper (`createTurnPoseClip`) with a smooth `0.35s` mixer crossfade in `sceneMode`. Left `ar-personality-controller.mjs` and the public `/` and `/ar` pages untouched.

## 2027-01-02 — Fix touch swipe animation switching on mobile scene mode
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2ab78f3` on `main`
- **Summary:** Fixed duplicate `onTouchStart`/`onTouchEnd` props on `<canvas>` where the default handlers overwrote the `sceneMode` swipe handlers. Moved touch swipe handling (`touchstart`/`touchend` + `pointerType === "touch"`, `32px` threshold, debounced, ignoring interactive controls) onto `window` inside the `sceneMode` effect and disabled the standard canvas touch handlers when `sceneMode` is true.

## 2027-01-02 — Keep Banas in front of top scene notice writing
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `649b59f` on `main`
- **Summary:** Added `data-scene-mode="true"` on the `/[code]` shell and lowered `.studioLegalLayer` to `z-index: 0` in scene mode so Banas (`.arCanvas` at `z-index: 1`) always renders in front of both the hero typography and the top instruction notice. Public `/` and `/ar` layering is unchanged.

## 2027-01-02 — Show device-specific scene switching instructions in top notice
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b0cf68c` on `main`
- **Summary:** On `/[code]` (`sceneMode`), replaced the top terms notice with screen-specific instructions: `Swipe left or right to switch scenes.` on touch screens and `Scroll or press the left and right arrow keys to switch scenes.` on larger screens. Left `/` and `/ar` terms untouched.

## 2027-01-02 — Add mouse wheel and arrow key controls to scene mode
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `583a91a` on `main`
- **Summary:** Added `ArrowLeft` / `ArrowRight` keyboard controls and debounced mouse wheel (`260ms` cooldown, `8px` deadzone) to cycle through all 22 animations on `/[code]` (`sceneMode`), and guarded the standard studio keyboard/wheel listener when `sceneMode` is active.

## 2027-01-02 — Add signed-in scene mode with swipe animation switching
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-scene-list.mjs`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/[code]/page.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4a5b43f` on `main`
- **Summary:** Enabled `sceneMode` exclusively on `/[code]` (leaving `/` and `/ar` unchanged). Sets the hero typography to `BRING YOUR PERSONALITIES INTO SCENES.`, shows `/ <NAME>` and `(n/22)` in the hint row (starting at `/ STANDING (0/22)` with Banas standing still), disables idle/automatic/interactive behaviors, keeps the bottom color-wheel pill visible for future wiring, and adds left/right touch swipe to loop through all 22 Banas animations (12 dances + 10 baked action/idle clips).

## 2027-01-02 — Add signed-in `/XXXXXX` studio route after checkout
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/[code]/user-code.mjs`, `rebuild/app/[code]/page.js`, `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6804fee` on `main`
- **Summary:** Created the dynamic root route `/[code]` validating strict 6-character uppercase alphanumeric codes (`/^[A-Z0-9]{6}$/`, returning 404 otherwise) and rendering the current Banas 3D studio (`ArHarness`). Added placeholder `PREVIEW_USER_CODE = "A7K9M2"` and updated valid `/checkout` submit to clear sensitive card state and navigate to `/A7K9M2` without transmitting or persisting card details.

## 2027-01-02 — Restore original navbar logo mark
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/brand-mark.js`, `rebuild/public/nav/logo-4974-73.svg` (removed), `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c6da445` on `main`
- **Summary:** Reverted `BrandMark` back to `/nav/logo-4950-100.svg?v=2` and removed the unused `logo-4974-73.svg` asset. Favicon remains unchanged.

## 2027-01-02 — Refresh navbar logo SVG from Figma node `4974:73`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/nav/logo-4974-73.svg`, `rebuild/app/brand-mark.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ea5c26e` on `main`
- **Summary:** Re-exported the updated logo SVG from Figma node `4974:73` (sharper inner cutout corners) and bumped the cache-busting query in `BrandMark` to `?v=3`. Favicon remains unchanged.

## 2027-01-02 — Update navbar logo mark to Figma node `4974:73`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/nav/logo-4974-73.svg`, `rebuild/app/brand-mark.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `69a7292` on `main`
- **Summary:** Downloaded the new logo SVG from Figma node `4974:73` to `rebuild/public/nav/logo-4974-73.svg` and updated `BrandMark` to use it as the nav mask icon. Left the favicon untouched.

## 2027-01-02 — Add Date of Birth field with 18+ validation to checkout
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f293627` on `main`
- **Summary:** Added a required `Date of birth` (`MM / DD / YYYY`) field below `Email` for all `/checkout` plans (`FREE`, `PLUS`, `PRO`). Formats input numerically, persists across plan switches in `sessionStorage`, validates calendar dates and enforces the `18+` requirement with the shared validation feedback styling.

## 2027-01-02 — Match checkout `MOST POPULAR` pill size to pricing
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c10f536` on `main`
- **Summary:** Updated `.popularPill` on `/checkout` to match `/pricing` (`height: 20px`, `padding: 0 8px`, `font-size: 10px`, `line-height: 16px`), keeping the existing `--brand-blue-light` / `--brand-blue` tokens.

## 2027-01-02 — Remove yellow styling from checkout PRO plan card
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d277f09` on `main`
- **Summary:** Removed the `--brand-pro` tint and border overrides from `.planCard[data-plan="pro"]` in both dark and light modes so the `PRO` card matches the neutral styling of the other plan cards on `/checkout`.

## 2027-01-02 — Add `Must be 18+.` to end of studio terms notice
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `746dd39` on `main`
- **Summary:** Appended `Must be 18+.` to the end of `.studioLegalNote` in the home/AR studio.

## 2027-01-02 — Return checkout X button to home studio with saved style restored
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/color-picker.test.mjs`, `rebuild/app/checkout/page.js`, `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ead5af1` on `main`
- **Summary:** Passed `from=studio` from the home `GET BANAS` button to `/checkout` (and preserved it across plan switches on checkout). When closing checkout opened from `GET BANAS`, the `X` button now returns to `/`, sets `banas:studio:restore-appearance`, and `ar-harness.js` reapplies the saved style from `readPricingStyle()` and reopens the Appearance editor. Checkout opened from `/pricing` still closes back to `/pricing`.

## 2027-01-02 — Route home `GET BANAS` button to matching checkout plan
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/tests/color-picker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `326cd7e` on `main`
- **Summary:** Updated the home/AR studio `GET BANAS` button to save the current style, map `style.gradientStyle` via `skinPlanTier()` (`free`, `plus`, or `pro`), and navigate directly to `/checkout?plan=<tier>` where the corresponding plan card is selected and ticked. Kept `SEE PRICING` routed to `/pricing`.

## 2027-01-02 — Limit checkout Country options to United States only
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `74978ed` on `main`
- **Summary:** Restricted `COUNTRIES` in `/checkout` to `["United States"]`.

## 2027-01-02 — Add billing sublabels under checkout plan card prices
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ddc4bb6` on `main`
- **Summary:** Added centered `12px` dim sublabels (`--color-field-placeholder`) under the price inside `/checkout` `Change Plan` cards: `/no purchase` for `FREE` and `/billed monthly` for `PLUS` and `PRO`.

## 2027-01-02 — Pin checkout shell with `position: fixed; inset: 0` so close button stays stationary
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `163a25f` on `main`
- **Summary:** Changed `.page` from `height: 100dvh` to `position: fixed; inset: 0; overflow: hidden;` and added `touch-action: none` on `.topBar` so iOS Safari can no longer scroll the outer page and move the `X` close button with it. Physical Safari verification pending.

## 2027-01-02 — Put checkout scrolling content inside clipped overflow container
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9036802` on `main`
- **Summary:** Turned `.page` into a `100dvh; overflow: hidden` flex column with a dedicated non-scrolling `.topBar` (containing the `X` close button) and moved checkout content into an inner `.scrollArea` (`overflow-y: auto; overscroll-behavior-y: contain`) clipped below `.topBar` with a `24px` `.topFade` overlay. Scrollbars remain hidden at `<= 640px`. Initial positions match exactly (`96px` desktop, `80px + safe-top` mobile). Physical Safari verification pending.

## 2027-01-02 — Use real fixed DOM elements for checkout top mask on Safari
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0b84cb5` on `main`
- **Summary:** Replaced `.page::before`/`.page::after` (and removed `box-shadow` overscroll and `transform: translateZ(0)`) with real fixed `<div className={styles.topMask} />` (solid `background-color: var(--theme-background)` extending `120px` above the viewport to cover rubber-band overscroll) and `<div className={styles.topFade} />` (24px fade overlapping by 1px below it) for better iOS/macOS Safari WebKit compatibility. Physical Safari verification pending.

## 2027-01-02 — Split checkout top mask into solid bar and fade for Safari
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d9ee3d1` on `main`
- **Summary:** Replaced the single gradient `.page::before` (which extended to a negative `top` with no solid `background-color`) with a solid `background-color: var(--theme-background)` `.page::before` anchored at `top: 0` (plus upward `box-shadow` for rubber-band overscroll and `transform: translateZ(0)`) and a separate 24px fading `.page::after` overlapping by 1px below it so iOS Safari properly masks scrolled checkout content behind the top bar/status bar. Physical iPhone Safari verification pending.

## 2027-01-02 — Checkout top fade on Safari
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/checkout/checkout.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after 5e4703e
- **Summary** Keep the gradient opaque until 4px below the close control, retain the overscroll cover, and offset the initial heading by the same safe-area inset. Checked 42 width/inset combinations statically. Physical Safari verification pending.

## 2027-01-02 — Move mobile `Change Plan` link beside `Checkout` heading
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `11dc4fa` on `main`
- **Summary:** Moved the mobile underlined `Change Plan` link (`<= 960px`) from the fixed top-left corner into the `.header` row beside `Checkout` on the right (`justify-content: space-between`).

## 2027-01-02 — Make Banas 3D Studio (`/ar`) the site root (`/`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/page.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `da72dd0` on `main`
- **Summary:** Updated `rebuild/app/page.js` to re-export `default` and `metadata` from `./ar/page` so `www.codebanas.com` (`/`) renders the Banas 3D Studio directly. Preserved `/ar` and `home-page.js` so no existing links, bookmarks, or tests break.

## 2027-01-02 — Show selected plan feature bullets with ticks below `/checkout` selector
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d762ca7` on `main`
- **Summary:** Added the selected plan's `features` list with matching Figma ticks (`/nav/tick-4954-19.svg?v=2`, `85%` foreground, `16px / 24px` `var(--color-text)`) directly underneath the `FREE | PLUS | PRO` selector row on `/checkout`.

## 2027-01-02 — Use light button with dark text for Free CTA in dark mode
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `a27ab67` on `main`
- **Summary:** Updated dark-mode `.submitButton[data-plan="free"]` to `var(--neutral-white)` background with `var(--neutral-black)` text (light mode remains `--neutral-black` with `--neutral-white` text).

## 2027-01-02 — Match `/checkout` CTA button color to the selected plan
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4cd6c9a` on `main`
- **Summary:** Added `data-plan={plan.id}` on the `/checkout` submit button so `FREE` uses dark neutral (`--surface-popup-control` in dark mode, `--neutral-black` in light mode), `PLUS` keeps `var(--brand-blue)`, and `PRO` uses `var(--brand-pro)` with dark text (matching `/pricing`).

## 2027-01-02 — Fix Safari top fade bleed on `/pricing` and `/checkout`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c3195c8` on `main`
- **Summary:** Extended `.page::before` above the viewport (`inset: -48px 0 auto`, `+48px` height), raised `z-index` to `9` (under `z-index: 10` controls), and kept `0%–56%` solid `var(--theme-background)` so scrolled content never peeks above the top fade on Safari.

## 2027-01-02 — Show underlined `Change Plan` link at top-left on mobile `/checkout`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0ca18ea` on `main`
- **Summary:** Hid the `Change Plan` column and 3 selector boxes on smaller screens (`<= 960px`). Added an underlined `Change Plan` link (`var(--color-text)`) pinned at the top-left aligned with the top-right close X, returning to `/pricing` while preserving the contact draft.

## 2027-01-02 — Slightly darken light-mode `/checkout` input field shade
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e40b22b` on `main`
- **Summary:** Increased light-mode `.inputWrap` fill from `6%` (`--surface-popup-control-hover`) to `9%` black over `--neutral-white` (`12%` on hover) for clearer separation without borders.

## 2027-01-02 — Use borderless shaded `/checkout` fields (border only on focus/error)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `403dcec` on `main`
- **Summary:** Made `.inputWrap` borderless by default (`border: 1px solid transparent`) with subtle surface shading in both dark (`--surface-popup-control`, hover `--surface-popup-control-hover`) and light (`--surface-popup-control-hover`, hover `--typebox-tint`) modes. Borders now appear strictly on focus (`:focus-within`) or validation error (`[data-invalid="true"]`).

## 2027-01-02 — Remove `ALMOST` / `THERE` animation from `/checkout`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutAlmostThere.jsx` (deleted), `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `5b34c85` on `main`
- **Summary:** Removed the looping `ALMOST` / `THERE` animation component and its unused styles from `/checkout`.

## 2027-01-02 — Center prices inside `/checkout` plan selector cards
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bcff9e8` on `main`
- **Summary:** Added `align-items: center` to `.planCard` so `$0`, `$12`, and `$25` sit dead-center inside each box.

## 2027-01-02 — Remove `/month` and enlarge prices inside `/checkout` plan cards
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4b07bf5` on `main`
- **Summary:** Removed `/month` (`cadence`) inside the 3 `/checkout` selector cards and enlarged `.planCardPrice` from `var(--text-size-32)` to `clamp(40px, 3.6vw, 52px)`.

## 2027-01-02 — Remove subtitles inside `/checkout` plan selector cards
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7488577` on `main`
- **Summary:** Removed `.planCardSubtitle` (`Give Banas a face and a voice`, `Match Banas to your mood`, `Bring Banas to life in AR`) from the 3 `/checkout` selector cards so each box shows only the bold price, cadence, and select circle.

## 2027-01-02 — Restore 24px column rhythm on `/checkout` (`Change Plan` & `ALMOST`/`THERE`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7f43b47` on `main`
- **Summary:** Restored `.planCol` `gap` to `24px` (matching `.container` gap `1`) so `FREE` / `PLUS` / `PRO` labels align pixel-for-pixel with `Full name` and the `144px` cards align with `John Doe → Email`. Placed `.almostThere` directly `24px` beneath the boxes (`margin-top: 0; padding-top: 0;`).

## 2027-01-02 — Add looping `ALMOST` / `THERE` animation and move footer note below button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutAlmostThere.jsx`, `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `79cba7e` on `main`
- **Summary:** Added `CheckoutAlmostThere` anchored flush left at the bottom of the `Change Plan` column, cycling `ALMOST` ↔ `THERE` on loop using the studio's existing `studioHeadingFrames` scramble/erase/type animation (respects reduced motion, hidden at `<= 960px`). Moved the tax/upgrade note directly below the submit button, left-aligned on desktop and centered on `<= 960px`.

## 2027-01-02 — Fill unselected `/checkout` plan circles with page background
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `13ed122` on `main`
- **Summary:** Changed `.planSelectCircle` unselected background from `transparent` to `var(--theme-background)` so it adapts cleanly to both dark and light modes (including on the tinted Pro card).

## 2027-01-02 — Brighten default `/checkout` Pro card border
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ddd390b` on `main`
- **Summary:** Brightened the default unselected `PRO` selector card border from `32%` / `36%` to `60%` / `64%` of `var(--brand-pro)` (hover `82%` / `85%`) in dark and light modes.

## 2027-01-02 — Add subtle `--brand-pro` tint to `/checkout` Pro plan box
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e784b4b` on `main`
- **Summary:** Added a subtle `var(--brand-pro)` background and border tint to the `PRO` selector card on `/checkout` in both dark (`10%` / `16%` hover) and light (`12%` / `18%` hover) modes.

## 2027-01-02 — Add 24×24 selection circle with Figma tick to `/checkout` plan cards
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `dbccbb1` on `main`
- **Summary:** Added a `24×24px` circular selection indicator in the top-right corner of each `FREE` / `PLUS` / `PRO` card. On select, the circle fills with `var(--brand-blue)` and shows the white Figma tick (`/nav/tick-4954-19.svg?v=2`, node `4954-19`).

## 2027-01-02 — Convert `/checkout` `Change Plan` cards to 3-column top row with labels above
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2e5fd5c` on `main`
- **Summary:** Arranged `FREE`, `PLUS`, and `PRO` side-by-side in one `144px`-tall 3-column row aligned with `John Doe → Email`, moved the plan names above each card (like input labels), and removed the 3D Plus and Crown icons from the selector cards.

## 2027-01-02 — Match `/checkout` left card distribution exactly to right input boxes
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1e81b8c` on `main`
- **Summary:** Matched `.planCol` heading-to-first-card gap to `52px` (`24 + 20 + 8`) and `.planList` to `grid-template-rows: repeat(3, 144px); gap: 48px` (`20 + 20 + 8`) so the top/bottom edges of `FREE` and `PLUS` align pixel-for-pixel with the `John Doe → Email` and `Card number → Expiry/CVC` input pairs, and `PRO` matches the exact same `144px` height and `48px` rhythm.

## 2027-01-02 — Top-align `/checkout` layout and make all 3 plan cards equal height (`172px`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c70c366` on `main`
- **Summary:** Switched `.page` back to `justify-content: flex-start` and `.layout` to `align-items: start` so both columns align cleanly from top to bottom. Changed `.planList` to `grid-template-rows: repeat(3, 172px)` so `FREE`, `PLUS`, and `PRO` are all the exact same height (`172px`, `20px` gap).

## 2027-01-02 — Align `/checkout` `Change Plan` cards directly to form group heights
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f0e0fb8` on `main`
- **Summary:** Aligned `Change Plan` and `Checkout` headings identically (`align-items: stretch`). Sized `.planList` rows to match the exact desktop right-column form groups (`172px 172px 144px` with `20px` gap) and centered card content vertically. Uses natural `auto` heights on Free (`data-free="true"`) and mobile (`<= 960px`).

## 2027-01-02 — Replace `/checkout` left column with `Change Plan` cards and center footer note
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e2c1605` on `main`
- **Summary:** Replaced the left `HURRAY / YOU'RE / ALMOST / THERE` + dancing Banas showcase on `/checkout` with a `Change Plan` column displaying full-width clickable `FREE`, `PLUS`, and `PRO` cards (preserving `CheckoutDancer.jsx` and `checkout-dancer.mjs` in the repo for quick reuse). Removed the pill/icon next to the `Checkout` heading. Moved the tax/total/upgrade note to sit centered at the bottom of the page below both columns.

## 2027-01-02 — Expand `/checkout` dancer headroom to prevent top fur clipping
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `50e3263` on `main`
- **Summary:** Expanded `.dancerHost` insets to `-120px 0 -32px 0` and bumped `fitHeight` to `size.y * 1.48` so Banas's head fur and bouncing dances never touch or clip the canvas edge.

## 2027-01-02 — Fix `/checkout` stack row gap and Banas head/foot framing
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6c13159` on `main`
- **Summary:** Split `ALMOST THERE` into separate rows (`HURRAY`, `YOU'RE`, `ALMOST`, `THERE`) so every row uses the exact same `16px` `.repeatStack` gap. Increased `fitHeight` to `size.y * 1.28`, tightened `footPad` to `size.y * 0.04`, and set `.dancerHost` to `inset: -48px 0 -24px 0` so Banas's head never cuts off and his feet stand cleanly below the typography.

## 2027-01-02 — Center `/checkout` two-column layout along the middle horizontal axis
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ddb72ec` on `main`
- **Summary:** Added `justify-content: center` on `.page` and changed `.layout` from `align-items: start` to `align-items: center` so both the left `HURRAY / YOU'RE / ALMOST THERE` + Banas column and the right checkout form sit centered along the viewport's horizontal centerline.

## 2027-01-02 — Keep full hero font size on `/checkout` stack and wrap instead of shrinking
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `13a970e` on `main`
- **Summary:** Restored `.repeatWord` to full hero size `clamp(48px, 6vw, 112px)` and changed `white-space` from `nowrap` to `normal` so `ALMOST THERE` wraps instead of shrinking.

## 2027-01-02 — Equal-width two-column `/checkout` grid with 96px gap
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `57a678a` on `main`
- **Summary:** Updated `.layout` to `grid-template-columns: repeat(2, minmax(0, 1fr))` with `96px` gap, aligning the left `HURRAY / YOU'RE / ALMOST THERE` + Banas column to the start and the right checkout form to the end. Adjusted `.repeatWord` to `clamp(44px, 4.8vw, 88px)` so `ALMOST THERE` fits cleanly inside the half-width column.

## 2027-01-02 — Update `/checkout` hero stack text to `HURRAY / YOU'RE / ALMOST THERE`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `64235e6` on `main`
- **Summary:** Replaced the 3 repeated `CHECKOUT` rows with `HURRAY`, `YOU'RE`, `ALMOST THERE` keeping the exact 3-row geometry and dancing Banas alignment.

## 2027-01-02 — Add foot/fur padding so `/checkout` Banas feet never clip
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6ce6302` on `main`
- **Summary:** Added `footPad = size.y * 0.08` below `y = 0` inside the `/checkout` dancer camera and expanded `.dancerHost` bottom inset to `-32px` so Banas's feet, fur, and forward dance steps never get clipped at the bottom edge while sitting visually `~16px` below the 3rd `CHECKOUT` row.

## 2027-01-02 — Anchor `/checkout` Banas feet exactly 16px below `CHECKOUT` stack
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `956d561` on `main`
- **Summary:** Set the `/checkout` dancer camera height to `halfWorldH` (so `y = 0` / Banas's feet project flush onto the bottom edge of `.dancerCanvas`) and expanded `.dancerHost` top inset to `-64px` with `bottom: -16px` so Banas stands cleanly `16px` below the 3rd `CHECKOUT` row.

## 2027-01-02 — Increase `/checkout` two-column gap from 32px to 96px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1873d5d` on `main`
- **Summary:** Increased `.layout` column gap from `32px` to `96px` for extra breathing room between the dancing Banas column and the checkout form.

## 2027-01-02 — Left-align hugging 3-row `CHECKOUT` + Banas column; expand right form
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `932e6e4` on `main`
- **Summary:** Changed `/checkout` desktop grid to `grid-template-columns: auto minmax(0, 1fr)` with `32px` gap so the left column hugs the left-aligned 3-row `CHECKOUT` stack and Banas while the form fills all remaining width (single-column `< 1344px` keeps `max-width: 520px` centered). Anchored Banas's feet right below the base of the 3rd `CHECKOUT` row (`inset: -48px 0 -16px 0`, `model.position.y -= box.min.y`).

## 2027-01-02 — Show `/checkout` dancing Banas column only at full hero width (`>= 1344px`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/CheckoutDancer.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c77f7c3` on `main`
- **Summary:** Hid `.showcaseCol` (4× `CHECKOUT` stack + dancing Banas) below `1344px` (`1280px` wrapper + `2 × 32px` page gutters) so narrower viewports show only the centered checkout form. Guarded `CheckoutDancer.jsx` with `matchMedia("(min-width: 1344px)")` so smaller devices skip loading the 3D model entirely.

## 2027-01-02 — Attach `DRACOLoader` to `/checkout` Banas dancer loader
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e69324e` on `main`
- **Summary:** Fixed `THREE.GLTFLoader: No DRACOLoader instance provided.` by configuring `DRACOLoader` with the same decoder path used in `ar-harness.js` (`https://www.gstatic.com/draco/versioned/decoders/1.5.6/`) and disposing it cleanly after load.

## 2027-01-02 — Limit `/checkout` repeat stack to 4 `CHECKOUT` rows and match hero bounds
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `cef732a` on `main`
- **Summary:** Reduced `REPEAT_COUNT` from `8` to `4` in `checkout/page.js`. Made `.repeatStack` size `.showcaseCol` naturally (auto height, centered vertically against the form) and updated `checkout-dancer.mjs` camera fitting to keep Banas cleanly bounded inside the 4-row `CHECKOUT` frame both horizontally and vertically, matching the hero section limits.

## 2027-01-02 — Two-column `/checkout` layout with dancing Banas and repeated `CHECKOUT` hero stack
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/checkout.module.css`, `rebuild/app/checkout/CheckoutDancer.jsx`, `rebuild/app/checkout/checkout-dancer.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `5a3ca10` on `main`
- **Summary:** Expanded `/checkout` to match the hero wrapper width (`max-width: 1280px`, auto height) with a two-column grid (`32px` gap): checkout form on the right, and a repeated vertical stack of `CHECKOUT` in the hero display typography (`16px` gap) on the left with a centered 3D Banas dancer overlay (`CheckoutDancer`). Banas loads `/cli/ar-robot.glb` with `RoomEnvironment` PMREM, applies the selected studio material from `readPricingStyle()`, loops a random dance picked from all 12 routines (`Dance` + `createDanceClips`), and disables all controls, music, and 3D speaker. Stacks cleanly on `<= 960px`.

## 2027-01-02 — Match light-mode `/checkout` field fill shade to dark mode
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `20bd033` on `main`
- **Summary:** Set light-mode `.inputWrap` background to `var(--surface-popup-control)` (`3%` black over `--neutral-white`) so light-mode checkout inputs have the same subtle surface tint as dark mode (`#101010` over `#080808`).

## 2027-01-02 — Update Free checkout footer copy to encourage upgrading
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f633b41` on `main`
- **Summary:** Updated the Free plan note below `Start with Banas Free` to `Upgrade anytime to unlock more ways to personalize Banas.`.

## 2027-01-02 — Require Full name and add Free plan support to `/checkout`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/pricing/page.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `72457bd` on `main`
- **Summary:** Made `Full name` required on `/checkout` (removed `(optional)`, added blur/submit validation with inline error using `--field-error` / `--color-feedback-ink`). Enabled `/checkout?plan=free` and wired `/pricing`'s `Try Banas for free` button to it. On Free, card fields (Card number, Expiration date, Security code) are omitted, the submit button reads `Start with Banas Free`, and the footer line reads `No card required · Total: $0.00 / month.`.

## 2027-01-02 — Add fixed top gradient fade on `/pricing` and `/checkout`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `a0b4bd1` on `main`
- **Summary:** Added a fixed `.page::before` top gradient fade (`height: calc(var(--screen-edge-y, 24px) + var(--nav-safe-top, 0px) + 56px)`, `z-index: 8`, `pointer-events: none`) using `var(--theme-background)` on both `/pricing` and `/checkout` so scrolling content fades smoothly behind the top back arrow / close X in both light and dark modes.

## 2027-01-02 — Remove preview disclaimer text below `/checkout` button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `925c571` on `main`
- **Summary:** Removed the `Preview checkout UI — test data only. Card fields are never sent or saved.` line below the `/checkout` submit button, keeping the tax/total details line.

## 2027-01-02 — Move `/checkout` close control to top-right with Figma X icon (`4954-22`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `09432a4` on `main`
- **Summary:** Moved the `/checkout` back link from top-left to top-right aligned to `--page-gutter`, swapped its icon mask from the back arrow to the existing Figma X icon (`/nav/close-4954-22.svg?v=2`, node `4954-22`), and updated its label to `Close checkout`.

## 2027-01-02 — Remove `Banas` prefix from `/checkout` plan pills
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7f09ce5` on `main`
- **Summary:** Updated the `/checkout` plan pill text and aria-label from `Banas {plan.name} · {plan.price} / mo` to `{plan.name} · {plan.price} / mo`.

## 2027-01-02 — Level `/checkout` Crown icon (`rotate(-18deg)`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `00585ee` on `main`
- **Summary:** Adjusted `.planBadgeIcon[data-plan="pro"]` rotation from `rotate(-12deg)` to `rotate(-18deg)` so the crown base sits straight beside the Pro pill.

## 2027-01-02 — Keep `/checkout` pill hue on hover and straighten Plus icon to `+`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `473f376` on `main`
- **Summary:** Reconciled with ChatGPT's `f6aeba0` and `473f376`. Fixed `.planBadge:hover` / `:focus-visible` so Free stays neutral, Plus shifts to a richer shade of `--brand-blue`, and Pro shifts to a richer shade of `--brand-pro` (instead of turning dark/black) in both light and dark modes. Changed Plus icon rotation from `rotate(24deg)` (which looked like an X) to `rotate(-20deg)` so it sits upright as a true `+`.

## 2027-01-02 — Mobile checkout card details
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/checkout/CheckoutForm.jsx, rebuild/app/checkout/checkout.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after f6aeba0
- **Summary** Only stack the billing row on mobile. Expiry and CVC retain two equal columns and 12px spacing. Static layout and text width checks passed. Device review pending.

## 2027-01-02 — Responsive checkout logos
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/checkout/CheckoutForm.jsx, rebuild/app/checkout/checkout.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after f977d22
- **Summary** Limit matching to the checkout mobile breakpoint. Wider screens always display all four logos. Chromium passed light and dark mode checks at 320, 375, 640, 641 and 1280px, including resizing while typing.

## 2027-01-02 — Style `/checkout` title and plan pills with straightened Plus/Crown icons
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3d2b71c` on `main`
- **Summary:** Reconciled with ChatGPT's `33930fc` and `3d2b71c` (preserving plan switching and inline card network logos). Updated `/checkout` title to `var(--text-size-32)` matching `Pricing Plans` typography (`font-weight: var(--weight-semibold)`, `line-height: 1`, `letter-spacing: -0.045em`). Styled plan pills for both themes: grey for Free, `MOST POPULAR` blue for Plus (`--brand-blue-light` / `--brand-blue`), and Pro amber (`--brand-pro` / `--color-feedback-ink`). Added the 24×24 Plus and Crown 3D icons beside their pills with an `8px` gap and counter-rotated them so they sit level.

## 2027-01-02 — Inline checkout card recognition
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/checkout/CheckoutForm.jsx, rebuild/app/checkout/checkout.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit after 33930fc
- **Summary** Display a single matching logo on the right from the first supported prefix. Hide it for empty and unmatched input. Reserve a 16px gap with native horizontal text scrolling. Chromium checks passed at 320, 375, 441 and 1280px in light and dark modes, with overflow forced at 235px. No payment or storage changes.

## 2027-01-02 — Switch plans from checkout
- **Responsible AI** ChatGPT
- **Affected Files** rebuild/app/checkout/{page.js,CheckoutForm.jsx,checkout.module.css}, rebuild/public/cards/*.svg, TASKS.md, CHANGELOG.md
- **Commit Reference** This commit on main after 56c2d85
- **Summary** The plan pill and back arrow open pricing without confirmation. Only full name, email, country and ZIP survive the switch via a single-use session draft. Card fields reset. Four local SVGs from https://github.com/payrexx/payment-logos (CC0, assets/card-icons) replace text chips and move below the number on narrow screens.
- **Checks** Chromium component harness with a local router substitute passed Plus ↔ Pro at 320, 375, 441 and 1280 px, light and dark. Checked keyboard focus, icon loading, layout, storage contents and clearing. No payment submitted. Physical devices untested.

## 2027-01-02 — Derive light-mode `--color-feedback-ink` from Pro yellow token (`--brand-pro`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4be75e9` on `main`
- **Summary:** Promoted the existing Pro button color (`#f6ab55`) to `--brand-pro` in `globals.css`, reused it on `.cta_accent` in `/pricing`, and updated light-mode `--color-feedback-ink` to `color-mix(in srgb, var(--brand-pro) 58%, var(--neutral-black))` so `/checkout` light-mode error borders and helper text come directly from the site's own Pro palette. Dark mode remains `#EADB99`.

## 2027-01-02 — Shift light-mode warning/validation token to dark amber/ochre
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9291f7b` on `main`
- **Summary:** Reconciled with ChatGPT's `9291f7b` (preserving neutral/hover borders and blue focus outline). Shifted light-mode `--color-feedback-ink` from muted olive (`72%` black + `#EADB99`) to warm saturated dark amber/ochre (`hsl(36 86% 32%)`) with zero hardcoded hex values, and pointed light-mode `--field-error` on `/checkout` to `var(--color-feedback-ink)` so invalid 1px borders and helper text match across all five required fields (`Email`, `Card number`, `Expiration date`, `Security code`, `ZIP code`). Dark mode stays `#EADB99`.

## 2027-01-02 — Checkout field borders
- Responsible AI: ChatGPT
- Affected Files: rebuild/app/checkout/checkout.module.css
- Commit Reference: This commit
- Summary: Strengthen neutral borders, preserve a blue focus outline on invalid fields and adapt gold feedback to both themes. Static state and contrast checks passed. Device testing pending.

## 2027-01-02 — Remove `/checkout` summary box and move tax details below button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c7c7a22` on `main`
- **Summary:** Removed the boxed Subtotal/Tax/Total order summary above the submit button on `/checkout` and moved concise tax & total details (`Tax: $0.00 · Total: $XX.XX / month. Local taxes may apply at checkout.`) beneath the button. Cleaned up unused `.summary*` styles.

## 2027-01-01 — Retry `/pricing` arm mount on mobile WebGL context loss / bfcache
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingArm.jsx`, `rebuild/app/pricing/pricing-arm.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7ed5c00` on `main`
- **Summary:** Returned a boolean from `mountArm` (checking `gl.isContextLost()`), added up to 3 automatic `180ms` retries in `PricingArm.jsx` on context acquisition failure or `webglcontextlost`, and added a `pageshow` listener so mobile browsers reliably remount Banas's 3D arm when returning from `/ar`.

## 2027-01-01 — Mount fresh `/pricing` arm `<canvas>` on every route entry
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingArm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `a32633d` on `main`
- **Summary:** Created and removed the `<canvas>` imperatively inside `PricingArm`'s `useEffect` so navigating `/pricing → /ar → /pricing` always gets a brand-new WebGL context instead of reusing a disposed/context-lost cached canvas.

## 2027-01-01 — Fix `/pricing` arm missing after client navigation from `/ar`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing-arm.mjs`, `rebuild/app/pricing/PricingArm.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d142e6b` on `main`
- **Summary:** Passed the obtained WebGL context directly to `THREE.WebGLRenderer` (with WebGL1 fallback), called `renderer.forceContextLoss()` on unmount, reset `canvas.style.visibility` and `last` on mount, and deferred `mountArm` by one animation frame in `PricingArm.jsx` so `/ar`'s WebGL context finishes releasing during route transitions.

## 2027-01-01 — Keep `/pricing` arm visible while swiping on mobile; return at top
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing-arm.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0492f65` on `main`
- **Summary:** Removed the permanent `touched` hide flag and `pointerdown` listener on mobile in `pricing-arm.mjs` so Banas's 3D arm stays visible while swiping horizontally across pricing cards, hides on vertical scroll past `8px`, and peeks back up whenever scrolled back to the top.

## 2027-01-01 — Banas pricing arm
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing/PricingArm.jsx, pricing/pricing-arm.mjs, pricing/page.js, pricing/pricing.module.css, pricing tests, ar/ar-color-picker.jsx, ar/pricing-style.mjs, ar/ar-appearance.mjs, public/banas/pricing-arm.gltf, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to bde8078 on main
- **Summary:** Extract the left arm from Body_Suit with three joints and use the studio shader with original rest bounds. Carry only material parameters in session storage. Avoid hovered and focused cards, retract for touch, and skip rendering for reduced motion. Refresh stale pricing assertions to match the existing layout. Live visual check pending.

## 2027-01-01 — Simplify `/checkout` to card-only (remove payment method selector)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `216bf0c` on `main`
- **Summary:** Removed the Payment Method Selector (Card, Bank, Google Pay, Cash App Pay) and unused styles/handlers from `/checkout` so the form displays card fields directly.

## 2027-01-01 — Build `/checkout` monthly subscription UI using theme tokens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/checkout/page.js`, `rebuild/app/checkout/CheckoutForm.jsx`, `rebuild/app/checkout/checkout.module.css`, `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bd5f477` on `main`
- **Summary:** Created `/checkout` matching the reference Stripe subscription layout with strictly theme tokens (zero hardcoded hex values), supporting light and dark modes with crisp 1px borders. Includes Full name (optional), Email (required), Payment method selector (Card, Bank, Google Pay, Cash App Pay), Card number with network chips, Expiration date & CVC side by side, Country & ZIP code side by side, and monthly Subtotal/Tax/Total summary wired to `?plan=plus` (`$12.00 / month`) and `?plan=pro` (`$25.00 / month`). Excluded Discount code, Tax ID, and Link. Wired Plus/Pro CTAs on `/pricing` to `/checkout?plan=...`. Preview UI never transmits or persists card values.

## 2027-01-01 — Scale down biggest hero & pricing display typography by ~20%
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bd80cf4` on `main`
- **Summary:** Reduced the shared biggest display scale on both `/ar` (`gridHeroFontSize`) and `/pricing` (`.price`) from `clamp(56px, 7.5vw, 144px)` / `clamp(44px, 13vw, 56px)` to `clamp(48px, 6vw, 112px)` / `clamp(36px, 10.5vw, 48px)`. Updated `studio-hero.test.mjs`.

## 2027-01-01 — Set `/ar` interaction hints to 16px everywhere with upward wrap
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f78e376` on `main`
- **Summary:** Removed the `12px` touch and `<= 480px` overrides on `.studioInteractionHints` so hints stay `16px / 24px` everywhere (`hintLineHeight = 24` in `ar-harness.js`). Updated `.studioHintFrame` to `gap: 16px; align-items: flex-start; white-space: normal;` and removed ellipsis clipping so long hints wrap cleanly. Added `min-height: 24px; transform: translateY(calc(-100% + 24px));` so wrapped lines grow upward and keep the bottom line `16px` above the hero typography.

## 2027-01-01 — Uppercase `/pricing` plan names and Title Case `Pricing Plans` heading
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `30600e8` on `main`
- **Summary:** Added `text-transform: uppercase` to `.planName` (`FREE`, `PLUS`, `PRO`). Changed `HEADING_TEXT` to `"Pricing Plans"` and `.heroTitle` `text-transform` to `none`.

## 2027-01-01 — Remove `No card required.` / `Cancel anytime.` and `YOU'LL GET` labels on `/pricing`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3d248ae` on `main`
- **Summary:** Removed the `.note` (`No card required.` / `Cancel anytime.`) and `.featuresLabel` (`YOU'LL GET`) elements from all three pricing cards in `page.js` and removed their unused CSS rules.

## 2027-01-01 — Bump `/pricing` `YOU'LL GET` label from 11px to 12px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e64ce2d` on `main`
- **Summary:** Changed `.featuresLabel` (`YOU'LL GET`) from `11px` to `var(--font-size-12)` (`12px`).

## 2027-01-01 — Set `/pricing` `PRICING PLANS` heading to `var(--text-size-32)`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `74047c4` on `main`
- **Summary:** Updated `.heroTitle` (`PRICING PLANS`) from `36px` to `var(--text-size-32)` (`32px` desktop, `28px` at `<= 640px` per `AGENTS.md`).

## 2027-01-01 — Set `/pricing` `PRICING PLANS` heading to 36px on all screens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ceed14e` on `main`
- **Summary:** Set `.heroTitle` (`PRICING PLANS`) to fixed `font-size: 36px` and removed the `<= 767px` size override so it renders at `36px` on all screen sizes.

## 2027-01-01 — Halve `/pricing` `PRICING PLANS` heading size
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b4cb999` on `main`
- **Summary:** Halved `.heroTitle` (`PRICING PLANS`) from `clamp(28px, 3.75vw, 72px)` to `clamp(14px, 1.875vw, 36px)` on desktop and from `clamp(22px, 6.5vw, 28px)` to `clamp(11px, 3.25vw, 14px)` at `<= 767px`.

## 2027-01-01 — Remove `will-change: transform` from `/pricing` Plus and Crown icons
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9b01677` on `main`
- **Summary:** Removed `will-change: transform` from `.planSymbol` so Chrome stops caching the filtered Plus and Crown icons as low-resolution GPU layers.

## 2027-01-01 — Restore razor-sharp text during `/pricing` scroll glide
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `561f070` on `main`
- **Summary:** Restored `top: round(nearest, var(--pricing-y), 1px)` (removing `translate3d` and `will-change: transform`) on `.cardsGroup > *` so Chrome renders card text sharply at native resolution during the desktop scroll glide. Mobile remains unaffected because `PricingHero.jsx` already skips scroll-offset updates on mobile/touch.

## 2027-01-01 — Brighten `/pricing` feature bullets and check ticks
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3cb5c42` on `main`
- **Summary:** Updated `.featureItem` from `var(--color-secondary-text)` to `var(--color-text)` and `.iconCheck` from `55%` to `85%` of `var(--theme-foreground)` for clearer contrast in both dark and light modes.

## 2027-01-01 — Slow `/pricing` card hover transition to 420ms
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `a9681a4` on `main`
- **Summary:** Increased `.card` transform transition duration from `220ms` to `420ms` (`cubic-bezier(0.22, 0.75, 0.24, 1)`) for a smoother, unhurried hover lift.

## 2027-01-01 — Reduce `/pricing` card hover lift from 12px to 4px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `5a4e4ed` on `main`
- **Summary:** Reduced `.card:hover` vertical lift from `translateY(-12px)` to `translateY(-4px)` for a subtler hover feedback.

## 2027-01-01 — Brighten `/pricing` hero subtitle contrast
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1a10af9` on `main`
- **Summary:** Changed `.heroSubtitle` color from `var(--color-field-placeholder)` to `var(--color-secondary-text)` so it reads more clearly in both dark and light modes.

## 2027-01-01 — Expand `/pricing` CTA button gap on hover while staying centered
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `a9bf1bd` on `main`
- **Summary:** Expanded `.cta` gap from `8px` to `16px` on `:hover` / `:focus-visible` (fine-pointer hover devices) with a smooth `180ms cubic-bezier(0.22, 0.75, 0.24, 1)` transition while keeping label and arrow centered via `justify-content: center`.

## 2027-01-01 — Reduce `/pricing` Plus and Crown drop shadow to 5%
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2f01b51` on `main`
- **Summary:** Reduced `.planSymbol` drop-shadow opacity from `16%` to `5%` (`rgb(0 0 0 / 5%)`) and the light-mode Plus shadow from `24%` to `5%` (`color-mix(in srgb, var(--theme-foreground) 5%, transparent)`).

## 2027-01-01 — Change `/pricing` heading to `PRICING PLANS` and center header
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `44b75ac` on `main`
- **Summary:** Updated `HEADING_TEXT` in `PricingHero.jsx` from `"POWER UP BANAS"` to `"PRICING PLANS"` and centered `.hero` (`align-items: center; text-align: center;`) with `transform-origin: center` on `.heroTitle`.

## 2027-01-01 — Keep `/pricing` 15% bottom fade visible while scrolling
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0b14677` on `main`
- **Summary:** Removed `.page[data-centered="true"] .bottomFade` so the 15% bottom fade stays visible while scrolling instead of vanishing as soon as `scrollY > 24px`. It still fades out at the bottom of the page via `data-hidden="true"`.

## 2027-01-01 — Keep `/pricing` icon bounce desktop-only for smooth mobile scroll
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `fd01baf` on `main`
- **Summary:** Removed the mobile `el.animate()` bounce trigger from `PricingHero.jsx` while keeping the real `.planSymbol` DOM nodes and direct-transform desktop spring (`>= 961px`, fine pointer), restoring pure native vertical scroll on mobile.

## 2027-01-01 — Move `/pricing` Plus and Crown to real elements with GPU-composited mobile bounce
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/pricing/PricingHero.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d968c36` on `main`
- **Summary:** Replaced the `::before` pseudo-elements with real `<span className={styles.planSymbol} data-plan={plan.id} data-plan-symbol="" />` nodes for Plus and Pro. On desktop (`>= 961px`, fine pointer), the damped spring writes `style.transform` directly on the element (no CSS custom property recalc). On mobile/touch, vertical scrolling stays 100% native with zero `rAF` updates during drag, triggering a one-shot GPU-composited Web Animations API bounce (`el.animate`) when scroll settles (`120ms` debounce). Respects `prefers-reduced-motion`.

## 2027-01-01 — Keep `/pricing` icons static and scroll native on smaller devices
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `rebuild/app/pricing/PricingHero.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `94cc75f` on `main`
- **Summary:** Restricted the bouncy Plus/Crown CSS transforms and `--pricing-scroll-offset` / `--pricing-group-shift` scroll math strictly to desktop fine-pointer viewports (`>= 961px`). On smaller/touch devices, the icons use plain static `translateY(-100%)` and vertical scrolling is 100% native.

## 2027-01-01 — Fix mobile vertical scroll jank on `/pricing` (GPU transform + `svh`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ae02c93` on `main`
- **Summary:** Switched `.cardsGroup > *` from layout-thrashing `top: round(nearest, var(--pricing-y), 1px)` to GPU-composited `transform: translate3d(0, var(--pricing-y), 0)` with `will-change: transform` so vertical scroll glides without per-frame layout recalculations. Changed `.page` `min-height` from `100dvh` to `100svh` so mobile browser URL-bar collapse doesn't resize the scroll container mid-scroll.

## 2027-01-01 — Scope `/pricing` icon bounce CSS vars and disable scroll spring on mobile
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6936fe6` on `main`
- **Summary:** Moved `--pricing-plus-y`/`--pricing-plus-r` and `--pricing-crown-y`/`--pricing-crown-r` off `[data-pricing-page]` directly onto the individual `[data-plan="plus"]` and `[data-plan="pro"]` cards to avoid full-page style recalcs during scroll. Gated the scroll-velocity spring and `will-change: transform` to `(hover: hover) and (pointer: fine) and (min-width: 961px)` so mobile/touch scrolling stays 100% native and smooth.

## 2027-01-01 — Sharpen `/pricing` font-weight hierarchy (`POWER UP BANAS` & CTAs)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7d80ca4` on `main`
- **Summary:** Dropped `.heroTitle` (`POWER UP BANAS`) from `var(--weight-bold)` (`700`) to `var(--weight-semibold)` (`600`) so it doesn't compete with the bold price numerals (`$0`, `$12`, `$25`), and bumped `.cta` button labels (`Try Banas for free`, `Get Banas Plus`, `Get Banas Pro`) from `var(--weight-medium)` (`500`) to `var(--weight-semibold)` (`600`). Left all card titles, subheadings, prices, and feature bullets untouched.

## 2027-01-01 — Set `POWER UP BANAS` heading to half the `.price` font size
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b196442` on `main`
- **Summary:** Removed the `/ ` prefix from `PricingHero.jsx` so the heading reads `POWER UP BANAS` directly. Updated `.heroTitle` to exact half of `.price`: `clamp(28px, 3.75vw, 72px)` on desktop and `clamp(22px, 6.5vw, 28px)` at `<= 767px` (`font-weight: var(--weight-bold)`, `line-height: 1`, `letter-spacing: -0.045em`). Removed the older `16px` coarse/narrow override.

## 2027-01-01 — Revert `Get Banas Plus` button back from brand blue
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Reverts `76f557c` on `main`
- **Summary:** Restored `.cta_primary` (`Get Banas Plus`) to `var(--neutral-white, #FAFAFA)` / `#080808` in dark mode and `var(--neutral-black)` / `var(--neutral-white)` in light mode.

## 2027-01-01 — Switch `Get Banas Plus` button to brand blue in both modes
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6fdb885` on `main`
- **Summary:** Updated `.cta_primary` (`Get Banas Plus`) to `var(--brand-blue)` with `var(--color-on-brand)` and removed the light-mode black override so it uses brand blue consistently in both dark and light modes.

## 2027-01-01 — Keep bottom nav icon group gap fixed at 16px on hover
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `946ba65` on `main`
- **Summary:** Removed the hover/focus-within `gap: 24px` expansion and `gap` transition on `.studioToolGroup` so the bottom nav icons stay fixed at `16px` (`12px` on `<= 480px`, `4px` on `<= 320px`).

## 2027-01-01 — Fix invalid CSS rotate calc() on `/pricing` Plus and Crown bounce
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bef8c4c` on `main`
- **Summary:** Fixed `rotate(calc(var(--pricing-plus-y) * 0.4deg))` which was invalid CSS (`<length> * <angle>`) and caused the browser to drop the entire `transform` (including `translateY(-100%)`), displacing both icons and disabling the bounce. Now sets explicit `--pricing-plus-r` / `--pricing-crown-r` degree properties directly in `PricingHero.jsx`.

## 2027-01-01 — Lift `/pricing` cards 12px on hover without resizing layout
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `33fda04` on `main`
- **Summary:** Added smooth `translateY(-12px)` hover lift on `.card` (`@media (hover: hover) and (min-width: 961px)`) with `220ms cubic-bezier(0.22, 0.75, 0.24, 1)` transition and reduced-motion support so hovered cards rise 12px out of the wrapper without altering card or wrapper dimensions or interfering with the mobile carousel scale.

## 2027-01-01 — Add smooth damped-spring bounce to `/pricing` Plus and Crown icons on scroll
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ea18e22` on `main`
- **Summary:** Added a lightweight `requestAnimationFrame` damped harmonic spring driven by signed scroll delta inside `PricingHero.jsx` driving `--pricing-plus-y` and `--pricing-crown-y` with slightly staggered stiffness/damping. On scroll up or down, both 3D icons dip below rest, overshoot smoothly past rest, and settle back with a subtle rotational tilt. Respects `prefers-reduced-motion` and stops automatically at rest.

## 2027-01-01 — Restore `/pricing` bottom fade at 15% viewport height
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingBottomFade.jsx` (restored), `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d5482ff` on `main`
- **Summary:** Restored `PricingBottomFade` (without the scroll chevron) at `height: 15dvh` instead of `25dvh`, using `var(--theme-background)` so it adapts cleanly to both light and dark modes.

## 2027-01-01 — Constrain Banas horizontal walk rails 16px inside hero typography bounds
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-stage-boundary.mjs`, `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `fccff25` on `main`
- **Summary:** Added `HERO_SIDE_GAP = 16` and `heroSideRails()` in `ar-stage-boundary.mjs`, exposed `studio.heroRails(heroLeft, heroRight)` in `ar-desktop-preview.mjs`, and recorded `heroLeft` / `heroRight` in `overlayBoundsRef` in `ar-harness.js` so Banas cannot walk past `16px` inside the hero typography's left and right edges at any screen width. Preserved `stageRails` for `speakerRails`.

## 2027-01-01 — Cycle `/ar` styles deterministically through FREE → PLUS → PRO → FREE
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/motion-style.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2fbc985` on `main`
- **Summary:** Updated `nextStylePattern` to cycle tiers in order (`free` → `plus` → `pro` → `free`) using `STYLE_TIER_CYCLE` and `skinPlanTier`, picking randomly within the next tier without repeating the current style. Added a retry loop in `randomizeStyle()` so back-to-back taps always produce a different color pair. Updated `motion-style.test.mjs`; all 11 style/hero/pricing tests pass.

## 2027-01-01 — Anchor `/ar` hero typography 16px above Banas walk-back limit
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `893b223` on `main`
- **Summary:** Changed `.studioHeroTitle` from `justify-content: center` to `justify-content: flex-end` so the visible hero baseline sits flush at `bounds.bottom` (directly above the existing `HERO_WALK_GAP = 16` deadzone) instead of floating vertically centered with empty space beneath it. Updated `studio-hero.test.mjs` assertion; all hero/hint/wrap tests pass.

## 2027-01-01 — Match `/ar` hero wrapper max-width to `/pricing` (1280px)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6ec8e14` on `main`
- **Summary:** Constrained `.studioHeroTitle` and `.studioInteractionHints` on `/ar` to `max-width: 1280px` with auto horizontal centering (`margin: 0 auto` / `margin-inline: auto`), matching the `/pricing` `.container` wrapper width on large screens while staying full-width responsive on smaller devices. Updated `studio-hero.test.mjs` assertion; all 13 AR hero/hint/wrap tests pass.

## 2027-01-01 — Change `/ PRICING` heading to `/ POWER UP BANAS`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `44451dc` on `main`
- **Summary:** Updated `HEADING_TEXT` in `PricingHero.jsx` from `"Pricing"` to `"POWER UP BANAS"` so the slash-label heading reads `/ POWER UP BANAS`.

## 2027-01-01 — Rename user-facing `Vayn` / `VAYN` to `Banas` / `BANAS`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/account-sheet.js`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-cta-label.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-interaction-hints.mjs`, `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/page.js`, `rebuild/app/home-page.js`, `rebuild/app/navigation.js`, `rebuild/app/pricing/page.js`, `rebuild/app/pricing/vayn-plans.mjs`, `rebuild/app/vayn-ai/cloud-intent.mjs`, `rebuild/app/vayn-lighting.js`, `rebuild/app/vayn-viewer.js`, matching test files (`appearance-heading-wrap.test.mjs`, `color-picker.test.mjs`, `curved-picker.test.mjs`, `interaction-hints.test.mjs`, `studio-hero.test.mjs`, `style-pricing.test.mjs`, `vayn-plans.test.mjs`), `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `118dd28` on `main`
- **Summary:** Renamed all user-facing `Vayn` → `Banas` and `VAYN` → `BANAS` copy, headings, metadata, buttons, aria-labels, titles, and interaction hints across the site. Added `banas` alongside `vayn` in the cloud intent vocabulary so both resolve. Left internal filenames, Supabase table/column names (`vayn_faces`, `vayn_lighting`), API routes (`/api/vayn/intent`), localStorage keys, CSS classes/tokens, and asset folders untouched to avoid breaking existing data or assets.

## 2027-01-01 — Restore previous `/pricing` card borders
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `5eeb098` on `main`
- **Summary:** Reverted only the `/pricing` card border changes from `5eeb098` back to their previous values (`var(--neutral-border-strong)` on `.card`, `#4d70f5` on `.cardFeatured`, light-mode `var(--neutral-border-soft)` on `.card`, and light-mode `#2848c4` + `rgba(40, 72, 196, 0.2)` on `.cardFeatured`). Kept the uppercase `/ PRICING` label, fade/chevron removal, and light-mode Plus icon contrast boost.

## 2027-01-01 — Refine `/pricing` contrast, uppercase label, remove fade/chevron, boost Plus icon
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/pricing/PricingBottomFade.jsx` (deleted), `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `53a2273` on `main`
- **Summary:** Standardized `/ PRICING` to uppercase in both modes (`var(--color-text)`, `20px / 28px`, full opacity). Strengthened 1px Free/Pro card borders to `var(--neutral-focus)` across both modes (removed light-mode `--neutral-border-soft` override) and used `var(--brand-blue-light)` / `var(--brand-blue)` on Plus so it stays the focal point with zero hardcoded hex values. Removed `PricingBottomFade` and the bottom scroll chevron so every feature bullet displays at full contrast. Added subtle brightness/contrast/shadow using `var(--theme-foreground)` to the floating Plus 3D icon in light mode.

## 2027-01-01 — Bump `/ XXXX` interaction and pricing label text to 20px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `rebuild/app/pricing/pricing.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `247eb8e` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.studioInteractionHints` on `/ar` and `.heroTitle` (`/ PRICING`) on `/pricing` from `16px / 24px` to `20px / 28px` (`--font-size-20`), keeping the `12px` mobile fallback on `<= 480px`.

## 2027-01-01 — Add bouncy scroll-down arrow cue on `/pricing`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingBottomFade.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7a538e3` on `main` (auto-deploy via Vercel)
- **Summary:** Added a centered bouncy downward chevron button inside `PricingBottomFade.jsx` at `bottom: var(--screen-edge-y)` (`28×28`, `16px` radius, `var(--typebox-tint)` hover, existing `/nav/expand-right-2165-4846.svg` rotated 90°). Clicking scrolls smoothly to the bottom; both the arrow and gradient hide once scrolled down and respect `prefers-reduced-motion`.

## 2027-01-01 — Expand bottom nav button group gap on hover
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `be7a48c` on `main` (auto-deploy via Vercel)
- **Summary:** Added a smooth hover/focus-within pop on `.studioToolGroup[data-visible="true"]` expanding the centered bottom-nav button group gap from `16px` to `24px` (`220ms cubic-bezier(.22, .75, .24, 1)`), keeping the icons centered and respecting `prefers-reduced-motion`.

## 2027-01-01 — Pricing typography
- **Responsible AI:** ChatGPT
- **Affected Files:** PricingHero.jsx, pricing.module.css, vayn-plans.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 8f2b1e8 on main
- **Summary:** Give all three amounts the responsive Vayn hero scale. Align the interaction-style label and subtitle with the cards and keep a 16px gap.

## 2027-01-01 — Styling pricing actions
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-harness.js, ar-color-picker.jsx, ar-color-picker.module.css, tests/color-picker.test.mjs, tests/style-pricing.test.mjs, TASKS.md, CHANGELOG.md, AGENTS.md
- **Commit Reference:** Follow-up to 38aaaeb on main
- **Summary:** Replace ALMOST THERE with SEE PRICING and a hover chevron. Keep the blue GET VAYN button on every tier. Both save edits before opening pricing.

## 2027-01-01 — Pro styling headline
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-harness.js, ar-studio-hero.mjs, tests/studio-hero.test.mjs, tests/style-pricing.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 73382ba on main
- **Summary:** Display “PRO INCLUDES ALL FREE AND PLUS SKINS” on crown styles and keep existing Free and Plus messages and pricing controls.

## 2027-01-01 — Responsive Vayn hero sizes
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-studio-hero.mjs, tests/studio-hero.test.mjs, tests/studio-composer.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to b03914e on main
- **Summary:** Match the preferred studio heading size to Pricing. Retain phrase wrapping, shared baseline, word gaps, and fitting for restricted heights.

## 2027-01-01 — Pricing hero
- **Responsible AI:** ChatGPT
- **Affected Files:** PricingHero.jsx, pricing.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 3c73137 on main
- **Summary:** Use responsive uppercase Vayn typography. Replace letter deletion with a fade and 8% shrink while cards glide into view. Preserve the centered subtitle and reduced-motion behavior.

## 2027-01-01 — Vayn styling bags and launch badge
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-harness.js, ar-objects.mjs, tests/plus-orbit.test.mjs, tests/style-pricing.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 1db3c27 on main
- **Summary:** Launch without the pin. Keep manual badge previews local to the visit. Preview Free without bags, Plus with the waist bag and Pro with the backpack. Restore manual selections on exit.

## 2027-01-01 — Vayn styling accessories
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-objects.mjs, ar-harness.js, ar-plus-orbit.mjs, tests/plus-orbit.test.mjs, tests/style-pricing.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to aea1159 on main
- **Summary:** Hide the verified pin during styling. Gradients leave the head clear, prints show the silver Plus and moving skins show the crown. Shrink the previous symbol before growing the new one. Restore saved settings when leaving. All 29 related tests passed. Physical device review pending.

## 2027-01-01 — Muted pricing ticks
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing.module.css, vayn-plans.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to bda8e0c on main
- **Summary:** Use the theme foreground at 55% opacity for all pricing feature ticks. Calculated contrast is about 6.0:1 in dark mode and 4.7:1 in light mode. All 14 tests passed.

## 2027-01-01 — Theme-aware pricing ticks
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing.module.css, vayn-plans.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 071f779 on main
- **Summary:** Reused --color-vayn-ink for every plan's feature checks. Calculated contrast against page backgrounds is 14.08:1 in dark mode and approximately 10.44:1 in light mode. All 14 pricing tests passed.

## 2027-01-01 — Pricing text clarity
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing.module.css, pricing-swipe.mjs, pricing-scroll.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 9c6ffa7 on main
- **Summary:** Move pricing content with rounded layout offsets instead of a permanent transform layer. Keep 420ms easing, 25% fade and 5% swipe scale. Snap subpixel carousel endpoints to full scale. All 13 pricing tests passed.

## 2027-01-01 — Pricing scroll and borders
- **Responsible AI:** ChatGPT
- **Affected Files:** PricingHero.jsx, pricing-scroll.mjs, pricing-scroll.test.mjs, pricing.module.css, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 2d26a59 on main
- **Summary:** Use stable layout geometry to center cards and tax note below the back button. Preserve native scrolling for tall groups. Keep the 25% fade until centered or at the end. Make cards transparent, strengthen dark outlines and center the tax text at carousel widths. All 11 pricing tests passed.

## 2027-01-01 — Paid style heading and pricing action
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-color-picker.jsx, ar-studio-hero.mjs, ar-harness.js, ar-color-patterns.mjs, tests/style-pricing.test.mjs, tests/studio-hero.test.mjs, tests/color-picker.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 5c9c4fd on main
- **Summary:** Gradients keep the styling prompt. Plus static patterns and Pro motion styles show THIS VAYN STYLE REQUIRES A PURCHASE and See Pricing. Kept /pricing, interaction hints, idle behavior and color wheel unchanged. Updated stale assertions for existing layout and icon changes. 23 tests passed. Mobile visual check pending.

## 2027-01-01 — Theme-aware Free visor
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing.module.css, vayn-plans.test.mjs, public/vayn/pricing-head.webp, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 4a27bbd on main
- **Summary:** Re-rendered the Free head with a transparent visor. The theme background fills the opening so the card edge stays hidden.

## 2027-01-01 — Free plan head
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing.module.css, vayn-plans.test.mjs, public/vayn/pricing-head.webp, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 7836f44 on main
- **Summary:** Rebuilt Vayn’s green furry head for a static Free card render with a white visor and no membership marks. Reused the tilted plan symbol placement.

## 2027-01-01 — Pricing plan symbols
- **Responsible AI:** ChatGPT
- **Affected Files:** pricing/page.js, pricing.module.css, vayn-plans.test.mjs, public/vayn/pricing-plus.webp, public/vayn/pricing-crown.webp, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to c9b8746 on main
- **Summary:** Rendered Vayn's silver Plus and Pro crown at fixed clockwise angles for the pricing card borders. Added clearance for mobile swiping and kept Free unchanged.

## 2027-01-01 — Centered Plus motion
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-plus-orbit.mjs, ar-harness.js, tests/plus-orbit.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 1f01e85 on main
- **Summary:** Increased width from 21% to 34% of the head. Fixed the pivot above the center and combined a clockwise spin with a counterclockwise tilt. All 18 related tests passed.

## 2027-01-01 — Plus orbit clearance
- **Responsible AI:** ChatGPT
- **Affected Files:** ar-plus-orbit.mjs, tests/plus-orbit.test.mjs, TASKS.md, CHANGELOG.md
- **Commit Reference:** Follow-up to 507a83a on main
- **Summary:** Raised the orbit by 10% of head width after desktop review showed contact with the fur.

## 2027-01-01 — Silver Plus orbit
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/account-sheet.js`, `ar-objects.mjs`, `ar-plus-orbit.mjs`, `ar-verified-badge.mjs`, `ar-harness.js`, `tests/plus-orbit.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b8b96f3` on main
- **Summary:** Add a beveled silver plus above the head that follows a six-second orbit, replacing the crown while visible. Control panel preview is cosmetic only. Automatic display reads Supabase app_metadata.plan = plus and subscription_status = active on session changes or focus. No billing writer implemented. Physical device and live paid-account checks pending.

## 2027-01-01 — Vayn Pro color
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `baf88da` on main
- **Summary:** Set the Pro button and both crown materials to #F6AB55. Kept the metallic finish and used a lighter hover and focus shade.

## 2027-01-01 — Pricing photo copy and studio chevron
- **Responsible AI:** ChatGPT
- **Affected Files:** `vayn-plans.mjs`, `vayn-plans.test.mjs`, `ar-color-picker.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e776bcf` on main
- **Summary:** Omit photo dimensions from pricing. Use the same chevron outline in CSS to avoid an external mask dependency.

## 2027-01-01 — Center the Vayn CTA
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `09b03a7` on main
- **Summary:** Removed asymmetric padding. Slide the inset arrow right on hover only while the picker is closed. Ten picker and studio tests passed.

## 2027-01-01 — Rename paid Vayn plans
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/pricing/vayn-plans.mjs`, `rebuild/app/pricing/vayn-plans.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4e88774` on main
- **Summary:** Renamed the $12 tier to Plus and the $25 tier to Pro across cards, buttons and pagination. Kept features and prices unchanged.

## 2027-01-01 — Move "ALMOST THERE" to color wheel pill; restore "GET VAYN" nav button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0b44de9` on `main` (auto-deploy via Vercel)
- **Summary:** Reverted the blue nav button back to `"GET VAYN"` (`width: 104px`, `92px` at `<= 359px`) and updated the curved color wheel label while editing (`open === true`) to `"ALMOST THERE"`.

## 2027-01-01 — Change editing nav button text to "ALMOST THERE"
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `168a8e2` on `main` (auto-deploy via Vercel)
- **Summary:** Changed the blue `36px` rounded pill button in the `/ar` style editor from `"GET VAYN"` to `"ALMOST THERE"` and set `.getVayn` width to `auto` with `padding-inline: 16px` (`12px` at `<= 359px`).

## 2027-01-01 — Update Figma logo/menu icons and set `GET VAYN` small rounded button to 36px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/brand-mark.js`, `rebuild/app/navigation.js`, `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/globals.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b5bd43d` on `main` (auto-deploy via Vercel)
- **Summary:** Swapped `BrandMark` to `/nav/logo-4950-100.svg?v=2` and the bottom-nav menu icon to `/nav/menu-4950-86.svg?v=2` (`24×24` masked `currentColor`). Set `.getVayn` to `height: 36px` with `padding-inline: 16px` and `border-radius: var(--radius-pill, 999px)`. Added reusable `.small-rounded-button` in `globals.css` and documented it in `AGENTS.md` for all AI agents.

## 2027-01-01 — Smoothly center `/pricing` cards group on scroll
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bc1d5e9` on `main` (auto-deploy via Vercel)
- **Summary:** Wrapped the pricing cards and footer disclaimer in `.cardsGroup` and smoothly translated it (`420ms cubic-bezier(.22, .75, .24, 1)`) to the vertical center of the viewport area below the top-left back button when scrolled past the hero, eliminating instant snapping while respecting `prefers-reduced-motion`.

## 2027-01-01 — Change `/pricing` heading to "Pricing"
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f87b18a` on `main` (auto-deploy via Vercel)
- **Summary:** Updated the `/pricing` hero heading from `"Power up Vayn"` to `"Pricing"`.

## 2027-01-01 — Cache-bust cleaned Figma icon URLs (`?v=2`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/pricing/pricing.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `8977734` on `main` (auto-deploy via Vercel)
- **Summary:** Appended `?v=2` to all cleaned Figma SVG icon URLs so browsers and CDN immediately fetch the transparent-background versions instead of the cached `#E5E5E5`-backed exports.

## 2027-01-01 — Strip opaque `#E5E5E5` background rects from exported Figma SVGs
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/nav/*-49*.svg`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `07fe3c7` on `main` (auto-deploy via Vercel)
- **Summary:** Removed the `<rect width="24" height="24" fill="#E5E5E5"/>` background layer from all 11 exported Figma SVGs so CSS `mask` renders the crisp icon silhouettes instead of solid white squares.

## 2027-01-01 — Import exact 24×24 Figma icons and restore Play/Stop music toggle on `/ar` nav
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/nav/*-49*.svg`, `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `034d15c` on `main` (auto-deploy via Vercel)
- **Summary:** Exported 11 exact 24×24 SVG icons directly from Figma (`9Jdq4bq9XY3ZqEKOSdcdwc`) into `rebuild/public/nav/` (`color-picker-4950-104`, `play-4950-58`, `stop-4949-49`, `drawer-open-4921-16`, `drawer-close-4921-19`, `world-4950-72`, `swap-4950-164`, `tick-4954-19`, `close-4954-22`, `menu-4950-86`, `logo-4950-100`). Replaced the disabled `Scan` button in the `/ar` bottom nav with the live Play/Stop music dancing toggle wired to `toggleStudioMusic`, updated `ar-color-picker.jsx` icons, and updated `/pricing` feature ticks to `tick-4954-19.svg`.

## 2027-01-01 — Set bottom nav center icon group gap to 16px (12px on narrow screens)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f63ebdb` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.centerControls` and `.studioToolGroup` gap from `8px` to `16px` for finger-friendly tap spacing with `28×28` highlights, falling back to `12px` at `<= 480px` (preserving `4px` at `<= 320px`).

## 2027-01-01 — Shrink icon button highlights to 28×28 (16px radius)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/pricing/pricing.module.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3916cd5` on `main` (auto-deploy via Vercel)
- **Summary:** Updated icon button highlight wrappers on page/nav surfaces (`.menuToggle`, `.controlToggle`, `.iconButton`, `.backButton`) from `36px × 36px` pills to `28px × 28px` with `border-radius: 16px`, keeping `24px × 24px` icons inside. Updated `AGENTS.md`. Pending Figma link or exported `.svg` files to swap the exact icon vectors.

## 2027-01-01 — Use CG's custom scrollbar across all pages
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3444ac3` on `main` (auto-deploy via Vercel)
- **Summary:** Promoted CG's exact custom scrollbar styling from `command.module.css` (`--scrollbar-size: 8px`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--dark` track, `4px` radius thumb, Firefox thin fallback) into `globals.css` across all `>= 641px` fine-pointer pages, leaving `<= 640px` mobile scrollbar hiding and explicit class-level hides intact.

## 2027-01-01 — Remove green head icon from Free pricing card
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `rebuild/app/pricing/vayn-plans.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9cfa6c5` on `main` (auto-deploy via Vercel)
- **Summary:** Removed `.card[data-plan="free"]::before` so the green head no longer renders on the Free pricing card. Kept the Plus silver plus and Pro gold crown intact.

## 2027-01-01 — Align `/ar` interaction hints row to studio hero edges
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `b861d3a` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.studioInteractionHints` `left`/`right` to `max(calc(2 * var(--page-gutter, 32px)), env(safe-area-inset-left/right, 0px))` so the hint label and counter align flush with `.studioHero` typography edges across all screen sizes.

## 2027-01-01 — Add margin-sized inner horizontal padding to `/ar` studio hero
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `92d8f02` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.studioHero` `padding-inline` to `max(calc(2 * var(--page-gutter, 32px)), env(safe-area-inset-left/right, 0px))` so `/ar` matches `/pricing`: screen margin plus an equal margin-sized inner padding (`32px`/`48px`/`64px` total across small/medium/large viewports).

## 2027-01-01 — Add margin-sized inner horizontal padding to `/pricing` hero
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `57e0679` on `main` (auto-deploy via Vercel)
- **Summary:** Added `padding-inline: var(--page-gutter, 32px)` and `box-sizing: border-box` to `.hero` on `/pricing` so the hero sits inside the screen margin plus a matching padding width across all screen sizes (`16+16px`, `24+24px`, `32+32px`).

## 2027-01-01 — Normalize site-wide horizontal margins (16/24/32px) and edge highlights
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/navigation.module.css`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/ar/ar.module.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d4f83cc` on `main` (auto-deploy via Vercel)
- **Summary:** Unified `--page-edge-gutter` to match `--page-gutter` (`16px` on `<= 640px`, `24px` on `641–1024px`, `32px` on `> 1024px`). Zeroed `--nav-hit-inset` and removed the `-6px` left offset on `.backButton` so rounded hover/active highlights and standalone edge elements sit flush on the margin line across all screens. Aligned `/ar` `.studioMotionAccess` and `.studioLegalNote` horizontal padding to `var(--page-gutter)`. Saved the rule permanently in `AGENTS.md`.

## 2027-01-01 — Align `/pricing` 3D card icons and fix `MOST POPULAR` contrast
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `8a09176` on `main` (auto-deploy via Vercel)
- **Summary:** Nudged the Free green head (`top: 28px`) and Pro gold crown (`top: 24px`) down to line up cleanly with the Plus silver plus (`top: 20px`) across a single horizontal top line. Improved `.popularPill` contrast for both dark mode (`#9db0ff` on 22% blue tint) and light mode (`#1d38a0` on 12% blue tint).

## 2027-01-01 — Give `/pricing` hero generous breathing room
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `47b9e8a` on `main` (auto-deploy via Vercel)
- **Summary:** Expanded vertical spacing around the `/pricing` hero on the 4px grid: desktop `padding-top: 128px`, `gap: 12px`, `margin-bottom: 96px`, `padding-bottom: 64px`; mobile `padding-top: 96px`, `margin-bottom: 56px`, `padding-bottom: 48px`.

## 2027-01-01 — Refine `/pricing` header, Popular pill, icon alignment, and feature copy
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/vayn-plans.mjs`, `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/pricing/vayn-plans.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `bfec37e` on `main` (auto-deploy via Vercel)
- **Summary:** Switched heading to centered Title Case `"Power up Vayn"` (semibold, `-0.015em`) with trailing period on subtitle and `56px` margin below. Added subtle `MOST POPULAR` pill next to Plus, nudged all three floating 3D symbols inward (`right: 28px`) with uniform bottom-edge overlap (`top: 20px; transform: translateY(-100%)`), tightened Pro bullets, bolded **WebAR avatar**, simplified Free face copy (`1 static face photo`) and expiry (`7 days`), and clarified Pro voice clips (`50 saved voice clips, up to 2 minutes each`).

## 2027-01-01 — Refine `/pricing` width, 64px heading scale, and vertical spacing
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `164ea85` on `main` (auto-deploy via Vercel)
- **Summary:** Widened `.container` to `1280px`, scaled `"POWER UP VAYN"` from `64px` (`>= 1440px`) down to `32px` (`<= 480px`) on 4px increments, and balanced vertical spacing (`96px` top padding, `8px` title/subtitle gap, `48px` hero-to-cards margin; `84px`/`32px` on mobile).

## 2027-01-01 — Add `POWER UP VAYN` hero, 25% bottom fade, and scroll delete animation on `/pricing`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/PricingHero.jsx`, `rebuild/app/pricing/PricingBottomFade.jsx`, `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1034224` on `main` (auto-deploy via Vercel)
- **Summary:** Added the `"POWER UP VAYN"` heading scaling from `128px` on large desktops down to `48px` on phones and the `16px` subtitle `"Start free with the essentials. Upgrade when you want more"`. Added a `25dvh` bottom gradient overlay using the exact nav gradient stops that fades out at the bottom of the page. Added quick typing-delete animation on scroll (with instant subtitle fade) and re-typing when scrolled back to top, respecting `prefers-reduced-motion`.

## 2027-01-01 — Use existing circular back button, arrows, and ticks on `/pricing`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c339bb1` on `main` (auto-deploy via Vercel)
- **Summary:** Moved the Back to Vayn link to the fixed top-left corner as a shared `36px` circular icon button (`var(--typebox-tint)` hover, `24px` `/cli/inventory/back.svg`). Replaced inline CTA right arrows with `/cli/continue.svg` and inline feature checkmarks with `/cli/yes.svg` (keeping `#3cc96e`). Left all card sizing, copy, 3D renders, and carousel behavior intact.

## 2027-01-01 — Update `/pricing` body typography to 16px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/pricing.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `04e9718` on `main` (auto-deploy via Vercel)
- **Summary:** Updated the back link, plan subtitles, billing cadence, CTA button labels, and feature list items from `14px / 20px` to `16px / 24px` (`--font-size-16`), and optically recentered check/X icons (`margin-top: 4px`). Fine print (`12px`), micro-labels/badges (`11px`), plan names (`20px`), and prices (`44px`) remain unchanged.

## 2027-01-01 — Add `/pricing` page and wire `GET VAYN` button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/pricing/page.js`, `rebuild/app/pricing/pricing.module.css`, `rebuild/app/ar/ar-color-picker.jsx`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f40f0f5` on `main` (auto-deploy via Vercel)
- **Summary:** Created the responsive 3-card `/pricing` page (**Free**, **Pro**, **Ultra**) matching the supplied design on the 4px layout grid with `--font-geist-sans`, blue-outlined Pro card, amber Ultra CTA, green checkmarks, muted X icons, `coming soon` pills, and footer disclaimer. Wired clicking the `GET VAYN` CTA label on `/ar` to navigate straight to `/pricing` while preserving `STYLE VAYN` and track dragging for inline color editing.

---

## 2027-01-01 — ChatGPT — Confirmed Vayn display rates
- Based on edb03d4. Updated vayn-plans.mjs, vayn-plans.test.mjs and TASKS.md. Free $0, Pro $12/month and Ultra $25/month. Removed quarterly copy. Billing backend unchanged.

## 2027-01-01 — ChatGPT — Three Vayn pricing cards
- Based on 076e0ec. Updated rebuild/app/pricing/page.js, rebuild/app/pricing/pricing.module.css, rebuild/app/pricing/vayn-plans.mjs, rebuild/app/pricing/vayn-plans.test.mjs, TASKS.md.
- Replaced template copy with the annotated Vayn benefits, combined upper tiers, kept 50+ voice clips and removed crossed-out extras and coming-soon badges. Preserved current plan names, rates and billing cadence. Display copy only. No changes to billing or entitlements.
- 4 pricing and 35 studio checks passed. Phone verification pending.

## 2027-01-01 — ChatGPT — Swipeable pricing plans
- Based on aafc0c4. Updated rebuild/app/pricing/page.js, rebuild/app/pricing/pricing.module.css, rebuild/app/pricing/PlanCarousel.jsx, rebuild/app/pricing/pricing-swipe.mjs, rebuild/app/pricing/pricing-swipe.test.mjs, TASKS.md.
- At 960px and below, center one plan at a time with native horizontal snapping. Scale each plan by distance from the center and provide pagination buttons, arrow navigation and reduced motion. Preserve the desktop grid.
- 2 pricing and 35 studio checks passed. Phone verification pending.

## 2027-01-01 — ChatGPT — Movement during styling
- Based on f290937. Updated rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar-color-picker.jsx, rebuild/app/ar/ar-desktop-input.mjs, rebuild/app/ar/ar-personality-controller.mjs, rebuild/app/ar/tests/styling-movement.test.mjs, TASKS.md, AGENTS.md.
- Allow keyboard, touch, wheel and head movement during styling. Preserve style taps, slider keys, focused button activation and composer guards. Wait for movement to settle before the short styling idle begins.
- 35 focused checks passed. Physical phone and live 3D interaction checks pending.

## 2027-01-01 — ChatGPT — Styling before pricing
- Based on 425de61. Updated rebuild/app/ar/ar-color-picker.jsx, rebuild/app/ar/ar-color-picker.mjs, rebuild/app/ar/ar-color-picker.module.css, rebuild/app/ar/ar-navbar.jsx, rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar-interaction-hints.mjs, rebuild/app/ar/tests/color-picker.test.mjs, rebuild/app/ar/tests/interaction-hints.test.mjs, TASKS.md, AGENTS.md.
- Both rotating labels show the chevron and open the same editor. Replaced the check with a compact blue GET VAYN pill leading to /pricing. Removed the five-second return and updated the instructions. Retained cancel, swap and color editing.
- 32 focused checks passed. Physical phone verification pending.

## 2026-12-31 — ChatGPT — Restore motion banner over terms
- Based on fd9cdc5. Updated rebuild/app/ar/tests/motion-access.test.mjs, rebuild/app/ar/tests/interaction-hints.test.mjs, rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar-interaction-hints.mjs, rebuild/app/ar/ar-touch-input.mjs, rebuild/app/ar/ar.module.css, TASKS.md, AGENTS.md.
- Restored the check and dismiss banner in a fixed layer sized by the terms. Only the banner animates. Restored numbered hints and the original two-finger controls shortcut. Preserved the text-only heading and single iOS WebKit permission request.
- 31 focused checks passed. Physical phone verification pending.

## 2026-12-31 — ChatGPT — Single iOS WebKit motion request
- Based on 73cef5f. Updated rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar-motion-access.mjs, rebuild/app/ar/ar.module.css, rebuild/app/ar/tests/motion-access.test.mjs, TASKS.md.
- Call the shared motion permission directly before changing the button state, pause animation during touch, and preserve the separate request path on other platforms.
- 34 focused checks passed including mocked Chrome on iPhone. Physical phone verification pending.

## 2026-12-31 — ChatGPT — Inline TURN ON action
- Based on d49f1ef. Updated rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar-interaction-hints.mjs, rebuild/app/ar/ar.module.css, rebuild/app/ar/tests/interaction-hints.test.mjs, TASKS.md, AGENTS.md.
- Replaced the counter on the motion permission hint with an underlined action. Only the button receives touches above the canvas. Preserved other counters and the two-finger gesture.
- 33 focused checks passed. Physical phone verification pending.

## 2026-12-31 — ChatGPT — Swap two-finger controls
- Based on 797fa42. Updated rebuild/app/ar/tests/motion-access.test.mjs, rebuild/app/ar/ar-touch-input.mjs, rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar.module.css, rebuild/app/ar/ar-interaction-hints.mjs, TASKS.md, AGENTS.md.
- A two-finger tap requests motion access on release. A 600ms hold toggles the panel while both fingers are down. Removed motion feedback popups, updated the public interaction hint and retained pinch and menu controls.
- 32 focused checks passed. Physical iPhone verification pending.

## 2026-12-31 — ChatGPT — Motion permission retry
- Based on 6d91750. Updated rebuild/app/ar/ar-touch-input.mjs, rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar.module.css, rebuild/app/ar/tests/motion-access.test.mjs, rebuild/app/ar/ar-motion-access.mjs, TASKS.md, AGENTS.md.
- Capture studio touches above the canvas, show hold feedback independent of model frames and use final release to request permissions sequentially. Track granted sensors for direct retry. Only show denial for an explicit denied result. Shake behavior unchanged.
- 32 focused checks passed. Physical iPhone permission flow still requires on-device verification.

## 2026-12-31 — ChatGPT — Text-only Vayn headings and motion access repair
- Based on 2c32189. Updated rebuild/app/ar/tests/studio-hero.test.mjs, rebuild/app/ar/tests/appearance-heading-wrap.test.mjs, rebuild/app/ar/ar-harness.js, rebuild/app/ar/ar.module.css, rebuild/app/ar/ar-studio-hero.mjs, rebuild/app/ar/ar-touch-input.mjs, rebuild/app/ar/tests/motion-access.test.mjs, TASKS.md, AGENTS.md.
- Remove the SVG from the measured and visible headings. Use both gutters and retain the baseline, 4px sizing and transition offsets. Leave button icons unchanged.
- Use native touch identifiers and touchend on supported browsers. Allow a staggered hold during probing, provide release and access feedback, and keep pointer fallback.
- 29 automated checks passed. Browser rendering and physical phone permission checks pending.

## 2026-12-31 — ChatGPT — Motion access gesture
- Files in rebuild/app/ar include ar-harness.js, ar-touch-input.mjs, ar-motion-access.mjs, ar-interaction-hints.mjs, ar.module.css and tests/motion-access.test.mjs. Updated AGENTS.md and TASKS.md.
- Commit based on fcb4b36. Removed blue slide-down and layout inset. Show the motion hint when access is needed and request on first lift after a stationary 600ms two-finger hold. Preserve pinch, quick tap and panel fallback.
- 22 focused tests passed. Four unrelated motion-style tests failed on both baseline and change in partial checkout, including missing atlas assets. Physical phone permission UI pending.

## 2026-12-31 — Alternating studio button
- ChatGPT updated the color picker, CTA label timer, picker tests and notes from 62d4e45. Start with STYLE VAYN and type/delete between both labels while retaining picker behavior. Timer and picker checks passed.

## 2026-12-31 — Temporary studio menu shortcut
- ChatGPT updated Navigation, AR navbar, harness and menu tests from b392c7e. The studio menu now toggles Vayn controls independently of Ask Vayn. Preserve the inventory defaults elsewhere. 15 focused checks passed.

## 2026-12-31 — Front waist bag
- ChatGPT updated ar-backpack.mjs, ar-objects.mjs and objects.test.mjs from 13fce1c. Added an optional spine-mounted waist bag with a wraparound belt, front pocket and matching theme hardware. Preserved previous saved selections. All 11 rig clips and 17 additional checks passed. Device visuals pending.

## 2026-12-31 — Chrome cheek pin
- ChatGPT updated AR harness, appearance, verified badge module, texture and tests from b57a93f. Added an embossed silver badge below the visor on the viewer’s right with a local control-panel switch. Cosmetic preview defaults on independently of account verification. 17 focused checks passed.

## 2026-12-31 — Home-only terms notice
- ChatGPT updated the AR harness, studio and command styles, and composer tests from 02535a7. Hide the notice during Ask Vayn and remove the legal fade and reserved result offset. Preserve the home notice and heading measurements.

## 2026-12-31 — Account faces and continuous photo rotation
- ChatGPT updated account sheet, home menu, AR harness, eyes, visor and tests from ffa4819. All visible Photo views rotate until an account saves a face. Verified welcome and signed-in menu support optional preview and save. Applied Supabase migration 20261231094218 for owner-only storage. Ten focused checks passed. Real signup and physical device tests pending.

## 2026-12-31 — Vayn home photo rotation
- ChatGPT updated the AR harness, eye and visor modules, photo tests and four supplied WebPs from 9a767ee. Cycle every four seconds while the studio greeting is visible in Photo mode, preload the next face and skip failed loads. Preserve manual eye styles and pause in panels.

## 2026-12-31 — Studio startup during visor trial
- ChatGPT limited ar-harness.js heading state updates to changed word rows after observing React error 185 on the live page. Measurements still update CSS directly. Base c9a3016.

## 2026-12-31 — Photo visor trial
- ChatGPT updated the AR harness and eye controls, added ar-photo-visor.mjs, visor-eyes.webp and photo-visor tests from dc43244. Studio defaults to Photo using a separate preference key. Original and Asterisk remain selectable. Six checks passed. Visual testing pending.

## 2026-12-31 — Remove Processing pattern
- ChatGPT updated ar-color-patterns.mjs, color-patterns and motion-style tests, and shared notes from 6072255. Removed the moving rings (animated3) from selection and loading. Checked all 132 transitions and remaining atlas dimensions and timing. Device visual testing pending.

## 2026-12-31 — Retire two Vayn patterns
- ChatGPT updated ar-color-patterns.mjs, the color-patterns and motion-style tests, and shared notes from d2612a1. Removed animated8 and animated9 from selection and atlas loading. Retained static assets for cached clients and preserved numeric IDs.
- Verified 13 styles, 156 tap transitions, remaining atlas dimensions and timing, and four launch checks. Full Three.js and device checks pending.

## 2026-12-30 — Consistent Vayn launch colors
- ChatGPT updated ar-launch-colors.mjs, launch-colors.test.mjs and the project notes based on 149538e. Both modes now start with Vayn green above pure black. Four focused tests passed.

## 2026-12-30 — Theme-aware launch gradient
- **Responsible AI:** ChatGPT
- **Affected files:** AR harness, launch-color helper, color-picker draft handling and regression tests.
- **Reference:** Base 7fbd9c6; corresponding implementation commit.
- **Summary:** Launch studio Vayn in the upright gradient with signature green (CSS Vayn accent) at his head and the theme foreground at his feet. Live theme changes update the untouched launch palette; defer while editing and preserve committed custom styles. Keep exact incoming picker tokens until their respective handle moves, including neutral shades; retain the 75% chromatic wheel, current styling and physical-camera AR defaults.
- **Validation:** 43 focused checks passed; real WebGL/physical-device acceptance pending.

## 2026-12-30 — Typography-sized composing Vayn and focus-aware interactions
- **Responsible AI:** ChatGPT
- **Affected files:** AR preview, harness, studio layout/composer, CSS, embedded home composer and focused tests.
- **Reference:** Base b30050b; corresponding implementation commit.
- **Summary:** Revert the keyboard-specific fitting and heading placement. On every screen, center the visible composing avatar on the measured READY/TYPING cap with a nominal 16px extension above and below. Restore the normal camera on closing; keep the original world walking bounds. Only gate movement, gestures and idle behavior while the input is focused or results hide Vayn. Keep actual results instant and leave the typebox, terms and normal hero design unchanged.
- **Validation:** 39 focused tests passed. Physical Safari and WebGL visual acceptance pending.

## 2026-12-30 — Keep Vayn above the mobile keyboard composer (superseded)
- **Responsible AI:** ChatGPT
- **Affected files:** AR preview camera, harness, studio layout and CSS, embedded home composer, mobile composer frame tests.
- **Reference:** Base 13e565c; corresponding implementation commit.
- **Summary:** Fit the camera and centered READY/TYPING heading to the measured visual viewport and actual composer top on smaller devices, with 16px clearance; refit on keyboard pan/resize and composer growth, restore ordinary framing on close. Keep desktop, results visibility and normal walking limits unchanged.
- **Validation:** 39 focused checks passed; full local render unavailable, physical iOS verification pending.

## 2026-12-30 — Keep Vayn visible until results; fade beneath the terms
- **Responsible AI:** ChatGPT
- **Affected files:** AR harness and CSS, studio composer helper and tests, shared home composer and results CSS; remove obsolete fur-pop module.
- **Reference:** Base 7a51100; corresponding implementation commit.
- **Summary:** Remove avatar spin/pop/scale effects. Keep Vayn in normal pose and the existing READY/TYPING headline while composing, conceal both immediately when the actual results view appears, restore on exit without changing the camera or rails. Preserve drafts/results. Give fixed terms an opaque theme surface plus a 32px downward gradient; measure wrapped terms so the first result begins below it and scrolls underneath.
- **Validation:** 36 focused checks passed; physical-device scrolling and visual acceptance pending.

## 2026-12-30 — Furry Vayn pop
- **Responsible AI:** ChatGPT
- **Affected files:** AR harness, composer presentation, new fur-pop effect and composer tests.
- **Reference:** Base 3b6cd08; corresponding implementation commit.
- **Summary:** Replace the spin/shrink with a small balloon-like swell and instant pop into 96 soft, colored tufts sampled from the current posed fur meshes. Reverse the same effect on close; keep the 280ms shared heading transition, reduced motion behavior, original pose and walking rails. One reusable particle draw call with explicit GPU cleanup; no new audio.
- **Validation:** 36 focused checks passed; WebGL/device visual acceptance pending.

## 2026-12-30 — Inline Ask Vayn studio composer
- **Responsible AI:** ChatGPT
- **Affected files:** AR harness, navigation, hero/composer presentation, original home composer, shared CSS and tests.
- **Reference:** Base cf8c030; corresponding implementation commit.
- **Summary:** The bottom drawer icon opens the existing Ask Vayn composer in the AR studio, replaces the color wheel, and switches the fixed typography baseline to I'M READY / TYPING... while the avatar performs a synchronized 280ms anticlockwise spin and shrink. Toggle closes and restores the avatar; preserve appearance/style, movement limits, command guards, draft and results. Private controls retain Alt-click and existing gesture.
- **Validation:** 34 focused tests passed; full Three.js suite, Vercel build and physical-device rendering pending.

## 2026-12-30 — Balance compact CTA clearances and number public interaction hints
- **Responsible AI:** ChatGPT
- **Affected files:** Studio layout/camera, CTA and hero CSS, AR harness, tests and shared project notes.
- **Reference:** Base 97202f9; corresponding implementation commit.
- **Summary:** Compact studio uses an 80px CTA gap token (74px rim clearance) and matches the neutral avatar-to-wheel clearance without resizing Vayn. Keep the 28px handle envelope, terms, desktop and short landscape. Add a synchronized current/total hint counter at the opposite hero gutter, matching the existing 500-weight treatment.
- **Validation:** 30 focused tests passed; actual rendered/device visual acceptance pending.

## 2026-12-30 — Proportional Vayn hero word spacing
- **Responsible AI:** ChatGPT
- **Affected files:** Hero layout helper, harness, CSS, tests, shared project notes.
- **Reference:** Base 5947a5f; corresponding implementation commit.
- **Summary:** Replace fixed 8px word gaps with the approved 20%-of-font gap rounded to 4px, passed from the row/arrow fitter directly to visible headings. Keep tracking, lower-row justification, 16px minimum arrow gap, baseline and walking reference intact.
- **Validation:** 28 focused tests passed; physical-device and actual browser visual acceptance pending.

## 2026-12-30 — Fit the appearance heading in two rows when space permits
- **Responsible AI:** ChatGPT
- **Affected files:** Hero layout helper, regression tests, shared project notes.
- **Reference:** Base f839cb8; corresponding implementation commit.
- **Summary:** Promote whole words into spare first-row capacity only when it saves a row. Keep the standard greeting, shared 160-to-64px type scale, actual cap baseline, arrow width and head rules, and walking rail unchanged. The 1919px reference fits TAP ME TO / SEE DIFFERENT STYLES at 160px under representative cap metrics.
- **Validation:** 26 focused tests passed; actual browser and physical-device visual acceptance pending.

## 2026-12-30 — Keep Vayn controls-opening hints private
- **Responsible AI:** ChatGPT
- **Affected files:** Interaction hint data, hero CSS, regression tests, shared project notes.
- **Reference:** Base c93d7e4; corresponding implementation commit.
- **Summary:** Remove desktop controls-icon and mobile two-finger controls-opening hints from public guidance, including screen reader text. Use 500 medium font weight for all instruction text. Existing controls access, gestures and public interactions stay unchanged.
- **Validation:** 23 focused tests passed; physical-device visual acceptance pending.

## 2026-12-30 — Rotating Vayn interaction hints
- **Responsible AI:** ChatGPT
- **Affected files:** AR harness, hero CSS, interaction-hint data and tests, shared project notes.
- **Reference:** Base b38ce0c; corresponding implementation commit.
- **Summary:** Separate touch and desktop guidance by input capability; rotate real controls above measured heading caps with theme-aware typography and reduced motion. Appearance mode describes color/style controls. Reserve legal clearance without moving the bottom cap or walking reference. No new playback button.

## 2026-12-30 — Restore GET VAYN hover arrow
- **Responsible AI:** ChatGPT
- **Affected files:** Color wheel CSS, navigation regression test, shared project notes.
- **Reference:** Base 9b692e6; corresponding implementation commit.
- **Summary:** Restore the exact original Figma arrow slide/fade with a 20px optical inset, theme color and reduced-motion support. Keep wheel/handles stationary and existing editing action unchanged.
- **Validation:** Seventeen focused tests passed; live device visual acceptance pending.


## 2026-12-30 — Lift desktop Vayn group to reference line
- **Responsible AI:** ChatGPT
- **Affected files:** Studio layout geometry/CSS, regression tests and shared notes.
- **Reference:** Base 13e442a; corresponding implementation commit.
- **Summary:** Raise the entire large-screen typography/Vayn/color-wheel group 36px to the annotated crown line. Keep the previously reduced scale, group spacing, screen boundaries and mobile layout.
- **Validation:** Sixteen focused tests passed; visual acceptance pending.


## 2026-12-30 — Larger-screen Vayn framing
- **Responsible AI:** ChatGPT
- **Affected files:** Studio layout and orthographic fit, studio CSS, geometry regression tests and project notes.
- **Reference:** Base 76fcaf9; corresponding implementation commit.
- **Summary:** On viewports at least 1024×481, lower the wheel and standing ground/hero reference by 48px, reduce prior fitted Vayn size by 12%, leave terms, mobile layout and all walking rails intact.
- **Validation:** Sixteen focused tests passed, including eight desktop frame cases and mobile/short-window invariance; full 3D visual acceptance pending.


## 2026-12-29 — Always-visible Vayn handles and timed tool group
- **Responsible AI:** ChatGPT
- **Affected files:** AR color picker logic/JSX/CSS, studio navbar, navigation CSS, focused regression tests and shared notes.
- **Reference:** Base 35d9c17; corresponding implementation commit.
- **Summary:** Always render all three color handles outside the wheel. Keep logo/menu unchanged, place cancel/swap/save in the existing central tool group, match 24px icons and 2px outline strokes, stagger group transitions. Commit and restore normal tools/heading after five idle seconds, reset for color/style interaction and pause during dragging.
- **Validation:** Fifteen focused tests passed, including simulated clock timeout/reset/hold/cancel, curve geometry, navigation and mobile motion. Device verification remains pending.


## 2026-12-29 — Persistent inline Vayn color wheel
- **Responsible AI:** ChatGPT
- **Affected files:** AR picker, studio geometry, harness, nav/CTA, shared navigation slots, regression tests and project notes.
- **Reference:** Base 056d72e; corresponding implementation commit.
- **Summary:** Keep the 224×56px wheel visible, raise by 48px on normal screens; activate by click/drag, picker icon or deliberate permission-enabled mobile shake. Place X/swap/tick in original navigation slots, preserve terms and hero baseline, keep style taps, and restore original appearance on cancel.
- **Validation:** Fifteen focused tests passed, including actual handheld eligibility and shake thresholds plus exact curved thumb geometry. Device visual testing and full build pending.


## 2026-12-29 — Detached color picker thumbs
- **Responsible AI:** ChatGPT
- **Affected files:** AR color picker JSX/CSS, studio layout geometry/CSS, curve tests and shared project notes.
- **Reference:** Base b39fb6a; corresponding implementation commit.
- **Summary:** Replace all three blended handles with 20px circles filled with their actual selected colors, 2px theme-text borders and an exact 8px exterior gap. Preserve curved drag mapping, selected colors, label and all existing controls; reserve clearance on narrow and short screens.
- **Validation:** Twelve focused tests passed, including responsive curve/drag geometry; full device visual acceptance pending.


## 2026-12-29 — Outer-edge GET VAYN color picker and raised hero
- **Responsible AI:** ChatGPT
- **Affected files:** AR color picker, studio layout and preview camera, harness, CSS, nav CSS, regression tests and project preferences.
- **Reference:** Base 1bcf242; corresponding implementation commit.
- **Summary:** Two curved tracks follow exact arc length, with both hue endpoint handles and active full-range lightness, live preview and explicit save/cancel. Keep GET VAYN text, enlarge and raise CTA, and use measured terms and reserved picker to fit the raised title and avatar with shared spacing.
- **Validation:** Eleven focused tests passed; full local rendering unavailable in this source-only workspace, Vercel and physical-device acceptance pending.


## 2026-12-29 — Align mobile Vayn navigation with typography
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar.module.css`, `tests/studio-nav.test.mjs`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base `c54d404`; corresponding implementation commit.
- **Summary:** Share the existing 24px hero gutter with the bottom studio nav at 767px and below; no optical-inset subtraction on mobile outer button bounds. Full-width color picker inherits it, safe-area insets remain respected, desktop and top navigation unchanged. Ten regression tests and component/CSS bundle passed; live and physical visual checks pending.

### 2026-12-29 — ChatGPT — Animated replacement GIFs
- Files: AR color pattern descriptors, tests, five versioned grayscale atlases, AGENTS.md, TASKS.md.
- Reference: base 7ccb571; corresponding implementation commit.
- Replaced four single-frame source patterns with their exact matching animated GIFs and added the checkerboard tunnel. Preserved original frame counts and delays, stable style IDs, two-color controls and one-resident-atlas memory budget. The 180-frame two-tone GIFs use 96px tiles and 32 grayscale levels for download size; remaining replacements use 128px tiles. Kept old small texture URLs for cached clients.
- Validation: 24 targeted regressions, rig checks and all atlas frame counts passed; physical-device visual acceptance pending.


### 2026-12-29 — ChatGPT — Additional Vayn prints and motion patterns
- Files: AR color patterns, appearance, studio hero, regression tests, ten grayscale PNG masks, AGENTS.md, TASKS.md.
- Reference: base 8d8a14d; corresponding implementation commit.
- Converted seven supplied GIFs (three animated, four single-frame); added mixed-size polka dots, cow print and four-tone camouflage. All 14 studio styles are recolorable; no immediate repetition, one resident atlas, stale-load disposal, original frame cycles retained (zero-delay first frame normalized to 40ms).
- Validation: 23 targeted tests and actual rig pattern tests passed; physical-device visual check pending.


## 2026-12-29 — Match style hero’s painted baseline and row spacing
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar-studio-hero.mjs`, `ar.module.css`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base `9f9581f` on main.
- **Summary:** Anchor alternate heading to the original greeting’s measured visible cap baseline and copy the actual first and subsequent line gaps using per-row cap markers. Correct the alternate bottom inset rather than moving the title frame or Vayn. Refit before paint on responsive row-count changes and preserve the arrow and walk-rail measurement. Automated regressions passed; physical device visual acceptance pending.

## 2026-12-29 — Style preview hero and tap-to-randomize
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar-studio-hero.mjs`, `ar.module.css`, `ar-color-picker.jsx`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base `37b959a` on main.
- **Summary:** Show TAP ME TO SEE DIFFERENT STYLES while the current color picker is open, returning to the original hero on X. Use the same scramble/erase/reveal timing and arrow geometry, keeping the measured normal hero bottom fixed. Responsive fourth row expands up. Real body taps commit random picker-compatible colors and a different pattern, sync both hue handles and preserve normal body reactions outside the picker. Keep music stop accessible by disabling picker while playing. Automated tests passed; physical device visual acceptance pending.

## 2026-12-29 — Fix motion banner slide-down after closing color picker
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4fb8848` on `main` (auto-deploy via Vercel)
- **Summary:** Fixed the blue motion access banner failing to slide back down when closing the color picker by driving `data-motion-access` with a `motionBannerActive` state activated on the next animation frame after mounting `.studioMotionAccess`, preserving the 360ms slide-up and unmount behavior for iOS Safari.

## 2026-12-29 — Align color picker X to motion banner X position
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `abb9788` on `main` (auto-deploy via Vercel)
- **Summary:** Aligned `.picker .close` to the exact coordinates of `.studioMotionClose` on the blue motion banner (`top: calc(env(safe-area-inset-top, 0px) + 32px); transform: translateY(-50%); right: max(18px, calc(env(safe-area-inset-right, 0px) - 6px));`) so the X sits right where the banner X appears without mounting it inside the banner.

## 2026-12-29 — Set centered color picker width to 320px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `rebuild/app/ar/tests/studio-nav.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `24a1fbb` on `main` (auto-deploy via Vercel)
- **Summary:** Changed `.picker` width from `50vw` to `320px` on larger screens (`> 640px`), keeping `width: 100%` on `<= 640px` mobile viewports.

## 2026-12-29 — Hide top legal note and move color picker X to top-right
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f60cb6c` on `main` (auto-deploy via Vercel)
- **Summary:** Hidden the top `.studioLegalNote` while changing Vayn colors. Moved the color picker close `X` button to the fixed top-right corner where the top nav menu sits (`var(--screen-edge-y)` / `var(--page-edge-gutter)` with safe-area insets) and switched its background to transparent at rest so it highlights only on hover/focus-visible using `var(--typebox-tint)`.

## 2026-12-29 — Keep logo/menu visible with 50vw centered color picker on larger screens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/navigation.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `rebuild/app/ar/tests/studio-nav.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `65dc4de` on `main` (auto-deploy via Vercel)
- **Summary:** Rendered `ArColorPicker` inside `ArNavbar`'s `centerSlot` at `width: 50vw` on larger screens (`> 640px`) so the Codebanas logo and two-line menu remain in their original positions while the close `X` floats `16px` above the centered picker bar. On screens `<= 640px`, CSS hides `.brand`/`.actions` and expands the picker to full width.

## 2026-12-29 — 24px top/bottom screen edge spacing on larger screens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/ar.module.css`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `5665c4b` on `main` (auto-deploy via Vercel)
- **Summary:** Added shared `--screen-edge-y` token (`24px` on screens wider than `640px`, `16px` on `<= 640px`) in `globals.css` and applied it to the top and bottom nav bars, the `/ar` color picker bar, and the `/ar` top legal note. Recorded the permanent default in `AGENTS.md`.

## 2026-12-29 — 16px color slider tracks with overhanging thumbs
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1c1e2d5` on `main` (auto-deploy via Vercel)
- **Summary:** Reduced `.sliderTrack` height to `16px` with `overflow: visible` so the `24px` circular thumbs overhang cleanly without clipping, while centering the `24px` range input vertically for comfortable drag/tap targeting.

## 2026-12-29 — Full-width dual-thumb hue & lightness color picker bar
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-color-picker.mjs`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `rebuild/app/ar/tests/studio-nav.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `177c046` on `main` (auto-deploy via Vercel)
- **Summary:** Removed the intermediate active-colors/style screen so clicking the color picker opens straight into the full-width bar aligned identically to the bottom nav across all screens. Matched all icon buttons to nav specs (`36×36` pill wrappers, `24×24` icons, `var(--typebox-tint)` hover). Placed Shuffle/Swap at left, two `1fr` sliders with `16px` gaps in the middle (75%-saturation rainbow Hue track with dual interactive thumbs for `colorA`/`colorB`, plus a Lightness track `20–80%` synced to the selected thumb), blue Tick/Save at right, and kept `X` at top.

## 2026-12-29 — Color picker nav trigger, instant nav swap, top X, and 75% hue slider
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-color-picker.mjs`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, `rebuild/app/ar/tests/studio-nav.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ae0de6b` on `main` (auto-deploy via Vercel)
- **Summary:** Kept the exact Figma paintbrush, world icon, two-line menu, and iOS fixes from `ae0de6b`. Wired the `color-picker` nav button to hide `<ArNavbar>` instantly and open `ArColorPicker` in its place (`bottom: max(12px, env(safe-area-inset-bottom, 0px))`). Moved the close `X` button to the top, replaced boxed palette swatches with a pill rainbow hue slider featuring a white-ringed thumb with the selected color dot inside, and locked all chromatic picker/shade colors to `75%` saturation (`VAYN_SATURATION = 75`).

## 2026-12-29 — Vayn two-line menu and World icon
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/navigation.js`, `navigation.module.css`, `ar/ar-navbar.jsx`, `ar/tests/studio-nav.test.mjs`, `public/nav/world-2165-5647.svg`, collaboration docs.
- **Commit Reference:** Base `c46f407` on main.
- **Summary:** Reuse the existing adjusted close-up/down menu artwork for the bottom-right Vayn button, scaled proportionally to match 2px studio outlines. Add Figma world_2 exact vector after drawer, disabled pending its functionality. Keep center group centered, existing actions and CLI top menu unchanged. Automated regressions passed; device visual acceptance pending.

## 2026-12-29 — Restore responsive Vayn audio and stabilize motion banner rendering
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-footsteps.mjs`, `ar-harness.js`, removed `ar-native-effects.mjs`, `ar-desktop-preview.mjs`, footstep/framing tests, collaboration docs.
- **Commit Reference:** Base `900c6d5` on main; audio restored from `0c9bb48`.
- **Summary:** Roll back both unsuccessful iPhone audio fixes after reported stutter/delay, preserving the original two step samples and jump spin cue. Retain Safari banner dismissal/theme and Figma color-picker icon. Stabilize WebGL backing dimensions during the banner slide in/out and defer genuine drawing buffer reallocations until render; camera, typography, and hit geometry still follow actual stage size. Automated regressions passed; physical iPhone smoothness and old audio restriction need device testing.

## 2026-12-29 — Vayn native iOS SFX, Safari top tint and Figma color picker
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-native-effects.mjs`, `ar-footsteps.mjs`, `ar-harness.js`, `ar.module.css`, `ar-navbar.jsx`, `public/nav/color-picker-2165-7051.svg`, relevant tests and collaboration docs.
- **Commit Reference:** Base `0be4641` on main.
- **Summary:** Reuse gesture-authorized native media elements on Apple handhelds for independent non-looping original step and jump cues, preserving desktop Web Audio. Remove blue motion CTA after exit animation instead of leaving a fixed hidden element, and expose the current theme surface at the top edge. Replace paintbrush with exact Figma eyedropper 24px/2px vector, preserving color action and navbar alignment. Relevant automated checks passed; physical iPhone audio and Safari chrome need verification.

## 2026-12-29 — Paintbrush icon for Vayn color control
- **Responsible AI:** ChatGPT
- **Affected Files:** Figma Custom component `4936:19`, `rebuild/app/ar/ar-navbar.jsx`, `tests/studio-nav.test.mjs`, collaboration docs.
- **Commit Reference:** Base `578462c` on main.
- **Summary:** Trace Robert's paintbrush reference into an editable 24px Custom icon and replace the former transformed Shake artwork with the same centered 24px SVG, matching Scan, Drawer and Apps outline weight (2px). Retain color randomization and physical shake/permission actions, theme tokens and layout. Record persistent clean UI/icon consistency preference. Figma screenshot and regression checks passed; live phone/desktop visual acceptance pending.

## 2026-12-29 — Make Vayn effects independent of music on iOS
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-footsteps.mjs`, `ar-harness.js`, `tests/footsteps.test.mjs`, collaboration docs.
- **Commit Reference:** Base `0c9bb48` on main.
- **Summary:** On supported Apple handhelds, set the browser Audio Session API to media playback from trusted interaction, before resuming the shared Web Audio context. This also handles a running but silently muted context, and attempts recovery after interruption. Listen to touch start and end, avoid fake events, restore prior audio session on teardown, and leave desktop/unsupported browsers on existing Web Audio. Preserve original footstep alternation, one-shot jump spin cue, music separation and movement. All applicable tests passed; physical iPhone listening test pending.

## 2026-12-29 — Align motion banner icon controls
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `tests/motion-access.test.mjs`, collaboration docs.
- **Commit Reference:** Base `7bdeed0` on main.
- **Summary:** Remove extra action-group and nested icon wrappers, preserve direct accessible buttons with the existing tick and X artwork, and align the visible X to the same 24px inset as the wording. No hover/press background; 44px vertical click area and keyboard focus remain. Permission and slide behavior unchanged. Regression checks passed; phone visual acceptance pending.

## 2026-12-29 — Suppress motion prompt when existing access is verified
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-motion-access.mjs`, `ar-harness.js`, `tests/motion-access.test.mjs`, collaboration docs.
- **Commit Reference:** Base `49f2c73` on main.
- **Summary:** Verify current mobile motion access at launch without showing a redundant prompt or using local storage as permission authority. Both supported sensor permission queries returning granted or a genuine finite tilt sample enable motion immediately. Unknown access waits up to 1.5 seconds before the existing banner; delayed real readings close it. New permission requests remain click-initiated, and disposal cancels pending probes. Preserve AG's inverted phone tilt, desktop behavior and current CTA. Automated checks passed; physical browser reload/permission-reset acceptance pending.

## 2026-12-29 — Invert Vayn head movement for phone tilt
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-touch-input.mjs`, `rebuild/app/ar/tests/touch-studio.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `22ee7cf` on `main` (auto-deploy via Vercel)
- **Summary:** Inverted the `x` and `y` relative tilt outputs returned by `createStudioMotion().tilt()` (normalized with `|| 0` to prevent `-0`) so head movement responds opposite to the previous tilt direction on mobile/touch devices that enable phone movement. Desktop pointer aim, touch hold-drag, and shake detection remain unchanged.

## 2026-12-29 — Vayn handheld motion access banner
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-motion-access.mjs`, `ar-desktop-preview.mjs`, `ar-fart-effect.mjs`, motion/hero tests and collaboration docs.
- **Commit Reference:** Base `54d7278` on main.
- **Summary:** After launch, a brand-blue 64px motion-access banner slides down only on handheld clients that require orientation/motion permission. The existing tick requests access and X dismisses for the current visit; both successful grant and dismissal restore the full viewport with the same 360ms inset animation. No hover highlight. Resize the real canvas and hero rather than overlaying them; convert projected lane/music/effect positions to the resized stage. Existing gesture and shake behavior remains. Automated logic and layout regressions passed; physical motion permissions and browser animation visual acceptance pending.

## 2026-12-29 — Vayn jump whoosh at spin onset
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-personality-controller.mjs`, `tests/jump-whoosh.test.mjs`, collaboration docs.
- **Commit Reference:** Base `1dc74a8` on main.
- **Summary:** Remove the 500ms cue offset; start Tiny Whoosh at the first Root yaw interval (0.45s into Jump_360), retaining its natural short attack, one-shot playback, cancellation and original audio and animations. Timing at 60/30/20fps and walking/scroll regressions passed; physical playback acceptance pending.

## 2026-12-29 — Vayn jump whoosh
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-personality-controller.mjs`, `ar-footsteps.mjs`, `ar-harness.js`, `tests/jump-whoosh.test.mjs`, `rebuild/public/vayn-sfx/jump-tiny-whoosh.wav`, collaboration docs.
- **Commit Reference:** Base `bb915df` on main.
- **Summary:** Predecode Robert's selected original Tiny Whoosh WAV in the existing gesture-unlocked SFX context. Derive the 500ms spin-relative cue from Jump_360 Root quaternion track (0.45s spin start, 0.95s cue). Play once on the first animation frame reaching that time, cancel pending cue on interruption/reset, preserve walk samples and all motion. Verified actual rig cue timing and regression tests; physical device acceptance pending.

## 2026-12-29 — Vayn furry step sounds
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-footsteps.mjs`, `ar-harness.js`, `ar-personality-controller.mjs`, footstep and scroll tests, two WAV assets under `rebuild/public/vayn-sfx/`, collaboration docs.
- **Commit Reference:** Base `2d2bf34` on main.
- **Summary:** Trim the first two distinct impacts from Robert's selected original Vayn-Furry.wav to 113ms and 155ms mono WAVs with short edge fades and moderate gain. Predecode both, unlock on user interaction, fire alternating one-shots from the planted-foot completion callback (including final settling and automatic home walking). No loop, scheduled cadence, backlog, or change to motion/other audio. Actual browser/physical device audio acceptance pending.

## 2026-12-28 — Enlarge Vayn signature eyes
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-eyes.mjs`, `rebuild/app/ar/tests/eyes.test.mjs`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f3b0911` on `main`
- **Summary:** Increase the asterisk eye face silhouette by 50% without changing depth, pivot, material, original square eyes or animation. Validate the larger actual rig eye geometry against visor margins through maximal gaze and dizzy rotation, flips and dance, including stage bounds. Physical visual acceptance pending.

## 2026-12-28 — Tighten hero line spacing and match letter-weight arrow
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2282cbb` on `main`
- **Summary:** Center the compact text rows within the existing hero frame instead of distributing them, measure real cap boxes for the 16px optical row gap (minimum clearance for the comma descender), and match both arrow shaft and original curved head to the measured font stem. Preserve cap height, equal desktop greeting width, fill-width mobile mode, text sizing, theme, music button and existing Vayn movement lane. Fit, JSX and AR regressions checked; physical device acceptance pending.

## 2026-12-28 — Match hero arrow to cap height and responsive greeting width
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f09eb1f` on `main`
- **Summary:** Measure the real greeting width and capital height, scale the original arrowhead proportionally and match its shaft stroke, and align to the capital baseline. Above 767px, equal-width greeting/arrow sit at opposite hero edges with an automatic gap; at and below 767px the arrow fills the remaining space with a 16px gap. The equal type size, wrapped lower lines, music button, hero placement and Vayn behavior are unchanged. Responsive fit and JSX checked; physical mobile visual acceptance pending.

## 2026-12-28 — Selectable signature eyes and equal-size arrow typography
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-eyes.mjs`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar.module.css`, `rebuild/public/vayn/hero-arrow-head.svg`, `rebuild/app/ar/tests/eyes.test.mjs`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9f6c11b` on `main`
- **Summary:** Add Original/Asterisk eyes in the action drawer, persist selection locally, extrude the existing signature outline within the original eye envelope, share the original eye materials and transforms, flip-blink the asterisks and retain their silhouette during dance. Rebuild the bounds sampler when eye geometry switches. Remove typography stars; keep HELLO, I'M together on the left, followed by a 16px gap and right arrow using the exact downloaded Figma 6325:11 head with proportional dimensions and measured bold-letter stem stroke. All hero rows use a unified fitted font and retain responsive wrapping, existing side padding, centered block, shadow clearance and interactive music O. All AR suites and JSX bundle parse passed; browser visual and physical device acceptance pending.

## 2026-12-28 — Enforce Vayn stage margins on every screen
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-stage-boundary.mjs`, `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/tests/stage-boundary.test.mjs`, `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e796860` on `main`
- **Summary:** Remove compact-only gating of 24px-plus-antialias side rails and apply existing full posed geometry/fur correction and proactive stride limit on all studio screens. Apply the existing pose-width framing cap only when needed at any viewport size; preserve normal framing, gait, animation, speaker, depth lane and physical AR. Tested eight viewport sizes, three zoom levels, actual rig with both wearables, all tested action/dance poses in four directions on phone and desktop, and the full AR suite. Physical visual acceptance pending.

## 2026-12-28 — Place music speaker on a safe random side of Vayn
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-speaker.mjs`, `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/speaker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2b976f9` on `main`
- **Summary:** Choose an independent random left/right side on Play, offset alongside Vayn's current ground anchor. Use actual yaw-dependent mesh support to fit its entire width within 24px-plus-antialias screen rails on every viewport; prefer the opposite side if the requested side cannot fit. Keep that safe side until another boundary conflict or new playback; damp lateral motion and clamp the rendered silhouette each frame. Shrink only the prop if an unusually narrow viewport cannot fit it on either side. Preserve the existing 8px rear lane clearance, ±35° yaw, shadow, music, Vayn walk limits and animation. Edge fallback, live movement, all tested sizes/zooms and AR regression checks passed; physical visual acceptance pending.

## 2026-12-28 — Replace music headset with grayscale floor speaker
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-speaker.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/ar/ar-mobile-realism.mjs`, `rebuild/app/ar/ar-stage-boundary.mjs`, `rebuild/app/ar/tests/objects.test.mjs`, `rebuild/app/ar/tests/speaker.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ccafcea` on `main`
- **Summary:** Deleted headphone geometry, playback mounting and crown lift. Added a standalone unbranded gray cabinet with carry handle, cone woofer, tweeter and status dot. Speaker scales in on confirmed music playback, remains during track changes, scales out on stop/error and randomly chooses ±35° on each new Play click. Its frontmost projected ground footprint stays 8 CSS px behind the rear walking rail at horizontal center on every studio viewport. Shares Vayn's existing light-mode contact shadow texture/material/opacity, no studio dark-mode shadow; music, animations, existing crown/backpack and walking controls unchanged. Geometry, playback, projection, theme/disposal and AR regression checks passed; visual acceptance pending.

## 2026-12-28 — Vayn typography-relative walking lane and rotating gap signatures
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-studio-hero.mjs`, `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/ar-stage-boundary.mjs`, `rebuild/app/ar/ar-walk-controller.mjs`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `rebuild/app/ar/tests/hero-walk-lane.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `083b576` on `main`
- **Summary:** Restored the O in HELLO; decorative cap-height signatures occupy measured word gaps only, reserving 16 CSS px each side, with differing 18–26s counterclockwise rotations and reduced-motion support. Kept YOU music control and responsive text layout. All studio viewports constrain the neutral ground-contact rear edge to a 32px lane starting 16px under the hero title. Pre-limit strides and translate planted-foot targets and dance lock with any final depth correction, preserving compact side rails and original world AR. Full AR regression and eight-size projection tests passed; physical visual acceptance pending.


## 2026-12-28 — Darken dark mode background to `#080808`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/layout.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f4d3708` on `main` (auto-deploy via Vercel)
- **Summary:** Darkened dark mode `--theme-background` from `--surface-popup` (`#101010`) to `#080808`—halfway between pure black and `#101010`—so the canvas stays calm and near-black while restoring subtle elevation for `--surface-popup` (`#101010`) overlays. Updated dark `themeColor` in `layout.js` to `#080808`.

## 2026-12-28 — Use calmer dark mode background token (`--surface-popup`)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/globals.css`, `rebuild/app/layout.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `6cf7d7d` on `main` (auto-deploy via Vercel)
- **Summary:** Switched dark mode `--theme-background` from `--neutral-black` (`#000000`) to the existing `--surface-popup` token (`#101010`) so dark mode is calmer without getting too light and preserves elevation below `--surface-dark` (`#181818`) and `--typebox-tint` (`#191919`). Updated the dark `themeColor` meta value in `layout.js` to `#101010` to match browser chrome; kept `--neutral-black` intact for light-mode foregrounds and contrast tokens.

## 2026-12-28 — Vayn snug backpack straps
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-backpack.mjs`, `rebuild/app/ar/tests/objects.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `7cfead5` on `main` (production Vercel)
- **Summary:** Pulled the front fabric straps inward to follow the torso at approximately one shaggy-fur length above its base surface. Bag shape, shoulder path, theme tokens and accessory behavior unchanged. Verified front clearance against neutral skinned body geometry, all baked poses and stage bounds; physical visual acceptance pending.

## 2026-12-28 — Vayn fur patterns and lower headset crown stack
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-color-patterns.mjs`, `rebuild/app/ar/ar-appearance.mjs`, `rebuild/app/ar/ar-color-picker.jsx`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/ar-appearance-controls.jsx`, `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/ar/tests/color-patterns.test.mjs`, `rebuild/app/ar/tests/objects.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d65afb8` on `main` (auto-deploy via Vercel)
- **Summary:** Added Gradient/Stripes/Plaid choices using the existing two-color palette and randomizer, with diagonal rest-pose stripes and tiled triplanar plaid attached to the animated fur. Preserved the visor, eyes, accessories and prior gradient styles. Lowered the headset top arc and reduced crown lift without changing ear-cup placement. Actual rig pattern, accessory fit and regression checks passed; physical visual acceptance pending.

## 2026-12-28 — Vayn themed backpack and headset clearance
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-backpack.mjs`, `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/objects.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4ecd892` on `main` (auto-deploy via Vercel)
- **Summary:** Added a rounded chest-joint-mounted backpack, outer pocket, matching shoulder straps and opposite-color zipper/buckles in two batched meshes. Fabric follows the hero foreground token and hardware follows the background token on live system theme changes. Crown/Backpack toggle independently; Off clears both and prior single-choice storage migrates without changing choices. Widened and raised headset band/ear cups beyond the full shaggy fur shell envelope and adjusted crown lift. Music lifecycle, fur, model and motion remain intact. Actual rig fit, theme mapping, all baked clips, compact bounds and accessory lifecycle tests passed; physical visual acceptance pending.

## 2026-12-28 — Automatic Vayn music headset
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/objects.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `43c9d2e` on `main` (auto-deploy via Vercel)
- **Summary:** Add a low-profile rounded gray headband with soft side cups, fitted to the existing Head bone. Show on confirmed music playback, keep through song changes, smoothly remove on stop or playback error. The crown remains independent and rises slightly when the band is worn; both accessories follow animations and compact stage bounds. No changes to music files, animation clips, fur, nav, or other settings. Actual rig, playback lifecycle, toggle/disposal and AR regression tests passed; physical device visual acceptance pending.

## 2026-12-28 — Randomize left/right side for front-facing fart GIF
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `f85c112` on `main` (auto-deploy via Vercel)
- **Summary:** Pick a random `frontSide` (`-1` left / `+1` right) on each fart trigger when facing front or back, offsetting and horizontally flipping the GIF so it alternates cleanly between left and right instead of always peeking from the right.

## 2026-12-28 — Vayn Objects: golden crown
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-objects.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/objects.test.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `543d8dd` on `main` (auto-deploy via Vercel)
- **Summary:** Added reusable 3D accessory registry and a low-poly, rounded metallic gold crown, fitted once to the neutral head and attached to its existing bone. Objects > Off/Crown uses existing drawer chips and remembers selection locally; Crown is the initial default. Smooth visibility transitions, stage bounds, existing head hit routing, and disposal integrated without changing the robot GLB, animation rig, fur, colors, or navbar. All AR suites and JSX checks passed; physical browser visual acceptance pending.

## 2026-12-28 — Align rotated Shake icon top/bottom with Scan
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/public/nav/shake-4910-25.svg`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ab5c984` on `main` (auto-deploy via Vercel)
- **Summary:** Scaled the `-18°` rotated Shake icon to `0.88` (with compensated `stroke-width="2.25"` so rendered thickness stays `~2px`, cache-busted `?v=2`) so its rotated top and bottom corners align flush with the Scan icon (`20px` outer height).

## 2026-12-28 — Increase /ar bottom nav logo size to 20px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d526ec7` on `main` (auto-deploy via Vercel)
- **Summary:** Scaled `.header[data-placement="bottom"] .logo` and its `img` from `16px` to `20px` (4px grid) so it optically matches the `apps.svg` menu icon (`18–20px` painted area inside its `24px` box) without changing the main site top navbar.

## 2026-12-28 — Unify bottom nav icon stroke weight and optical size
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/public/nav/shake-4910-25.svg`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `c1fd8ea` on `main` (auto-deploy via Vercel)
- **Summary:** Unified Shake (`shake-4910-25.svg`, keeping CG's revised vector), Scan, and Drawer icons directly on a `24×24` viewBox (`3..21` optical box) with a uniform `stroke-width="2"` and round caps/joins so all four bottom-nav icons match `apps.svg`.

## 2026-12-28 — Update fart sound clip and strip leading silence
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/vayn/fart.mp3`, `rebuild/app/ar/ar-fart-effect.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `d023413` on `main` (auto-deploy via Vercel)
- **Summary:** Replaced `public/vayn/fart.mp3` with the new shorter clip (`9,645` bytes) and added Web Audio decoding with automatic leading-silence offset detection (`?v=2` cache-bust) so playback starts immediately with no delay.

## 2026-12-28 — Figma pointing-hand cursor throughout Codebanas
- **Responsible AI:** ChatGPT
- **Affected Files:** Shared global and component cursor styles, `rebuild/app/ar/ar-studio-cursor.mjs`, `ar-harness.js`, `rebuild/public/icons/pointer.svg` and `pointer.png`, cursor regression tests, collaboration docs.
- **Commit Reference:** Base abf5c9e1 (latest Antigravity changes preserved).
- **Summary:** Use the exact Figma pointer (6316:245), preserved as SVG and rasterized to 27×32 for a compatible native cursor with fingertip hotspot. Apply the shared cursor to enabled links, buttons, form actions, navigation and Vayn body targets. Keep native text/disabled/drag states, empty studio Difference circle and all existing interactions. No animation, music or layout change. Refreshed the outdated keyboard source assertion to cover AG’s existing split gates and added a regression for color shortcuts during music. Browser/device visual acceptance pending.

## 2026-12-28 — Block and hide fart during idle cycle state
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `faf15b1` on `main` (auto-deploy via Vercel)
- **Summary:** Exposed `inIdleCycle` on `createPersonalityController` so the fart effect blocks, resets cooldown, and hides any active fart throughout Vayn's entire idle cycle (including the 5-second pauses between idle actions). Standing front or walking outside the idle cycle continues to trigger both the GIF and synced audio every 30s.

## 2026-12-28 — Reset fart cooldown while Vayn is dancing
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2aaf2f7` on `main` (auto-deploy via Vercel)
- **Summary:** Added `isDancing()` check (music playback or performing a dance clip) inside `createFartEffect.update()` to reset `cooldown` to `0` so Vayn never farts immediately after dancing.

## 2026-12-28 — Add centered legal note at top of /ar studio
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `1b69f13` on `main` (auto-deploy via Vercel)
- **Summary:** Copied the exact Terms/Privacy note from `account-sheet.js` (`.note`) to the top center of `/ar` where the navbar used to sit, spanning full width (`16px` vertical / `24px` horizontal safe-area-aware padding on the 4px grid) on a single line and wrapping only on smaller screens.

## 2026-12-28 — Remove overlay shadows, spin asterisk behind Vayn, turn Play blue on overlap, sync fart audio
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `970573a` on `main` (auto-deploy via Vercel)
- **Summary:** Removed drop shadows from both the asterisk and Play/Stop button. Returned the hero asterisk to `.studioHero` (`z-index: 0`, behind Vayn) with a continuous 60-second `360°` spin animation (disabled under `prefers-reduced-motion`). Switched `.studioMusicButton` to `var(--brand-blue)` when Vayn overlaps it (`data-overlap="true"`). Preloaded `fart.mp3` and `fart.gif` on initialization and started audio on GIF `onload` so sound fires in sync with frame 1.

## 2026-12-28 — Use real single-loop animated fart GIF
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `rebuild/public/vayn/fart.gif`, removed `rebuild/public/vayn/fart.png`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `03aae79` on `main` (auto-deploy via Vercel)
- **Summary:** Replaced the static PNG WebGL billboard with the real 12-frame `fart.gif` (`480×480`, `13,447` bytes, exact 1-loop duration `0.96s`) rendered via a DOM `<img>` overlay projected from Vayn's 3D butt position. Restarts from frame 1 via query nonce on each trigger, hides cleanly after exactly 1 loop with no fade, flips horizontally for side walks, layers behind the transparent WebGL canvas (`z-index: 0`) when facing front for exact occlusion, and plays `fart.mp3` in sync.

## 2026-12-28 — Add fart sound effect and remove fade-out
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/public/vayn/fart.mp3`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `8aa386a` on `main` (auto-deploy via Vercel)
- **Summary:** Added the supplied `fart.mp3` audio (`public/vayn/fart.mp3`) played on each fart trigger with safe autoplay error handling and proper cleanup on dispose. Removed opacity fade-in/out so the fart stays at `opacity: 1` for the clip duration then hides cleanly (note: the earlier image upload arrived as a static PNG, so a single-loop `.gif` is still needed for true multi-frame playback).

## 2026-12-28 — Change fart interval from 2 minutes to 30 seconds
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `786cba8` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `FART_INTERVAL_SECONDS` from `120` to `30` and updated its unit test.

## 2026-12-28 — Fade asterisk and play button shadows based on Vayn overlap
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `75daf38` on `main` (auto-deploy via Vercel)
- **Summary:** Bound the `--neutral-black` drop shadows on `.studioSignatureOverlay` and `.studioMusicButton svg` to `--shadow-opacity` (default `0`). Projected Vayn's screen-space bounds each frame against the cached overlay bounds so each shadow is `0%` outside the edge and smoothly eases to `100%` opacity at center as he walks behind them.

## 2026-12-28 — Add 2-minute directional fart cloud behind Vayn
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-fart-effect.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/fart-effect.test.mjs`, `rebuild/public/vayn/fart.png`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `ee7a879` on `main` (auto-deploy via Vercel)
- **Summary:** Added a lightweight 3D billboard fart cloud (`ar-fart-effect.mjs`) using the supplied asset (`public/vayn/fart.png`, animated with pop-in/drift/fade since the upload arrived as a static PNG). Triggers every 2 minutes only when Vayn is standing (`idle`) or walking—blocked during sitting, standing up, jumping, flips, dancing/music, turning, falling, limb/body pokes, and idle motions. Uses `depthTest: true` for natural rear occlusion when facing front, flips horizontally to blow away from his butt when viewed from the side, and cleans up on reset/dispose.

## 2026-12-28 — Add theme-independent dark shadow to hero asterisk and play button
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `06c2309` on `main` (auto-deploy via Vercel)
- **Summary:** Added `drop-shadow(8px 12px 16px color-mix(in srgb, var(--neutral-black) 45%, transparent))` to both `.studioSignatureOverlay` (after the color filters so it is never inverted) and `.studioMusicButton svg`. Because `--neutral-black` never flips between modes, both shadows stay dark in light and dark mode and cast onto Vayn as he walks behind them.

## 2026-12-28 — Layer asterisk over Vayn and lock non-color controls during music dance
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-desktop-input.mjs`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `52041e9` on `main` (auto-deploy via Vercel)
- **Summary:** Rendered the hero `signature-asterisk.svg` in a fixed `z-index: 2` overlay matching the Play button pattern so Vayn walks behind it while preserving layout and light/dark inversion. While music is active (`loading`/`playing`), closed the controls drawer, cleared active non-color inputs, and locked movement/step/pointer/click/drawer controls; kept the Play/Stop button and color randomization (`Shake` button, device shake, and `Shift` key via `canUseColors`) active.

## 2026-12-28 — Vayn music player in the hero typography
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-personality-controller.mjs`, `ar-music-player.mjs`, `ar-music-tracks.mjs`, `MUSIC_SOURCES.md`, AR tests, `rebuild/public/vayn-music/`
- **Commit Reference:** Follow-up to `be2b548` on `main` (Vercel auto-deploy)
- **Summary:** Replace the O in YOU with a typography-matched theme-foreground circular play/stop button; keep original text width, cap baseline, viewport center, and touch target. Use Robert’s 28 supplied tracks only; full-length 128 kbps copies load one at a time on user activation. Independent shuffle bags avoid repeated tracks/dances until each cycle is exhausted and across reshuffles. Start dances after playback actually begins, reuse pose blending, cancel music-specific queued dances on stop, keep manual actions and settings idle behavior intact.

## 2026-12-28 — Center the Vayn bottom navigation tools
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/navigation.js`, `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/studio-nav.test.mjs`
- **Commit Reference:** Follow-up to `dd1506b` on `main` (Vercel auto-deploy)
- **Summary:** Removed the studio account slot, centered Figma Shake/Scan/Drawer icons with matching 24px icon boxes and 2px effective strokes, retained the right menu action, wired shake to permission/random colors, reserved scan for later camera AR, and connected the drawer toggle to the existing controls with a slide transition. Kept the color picker above navigation.

## 2026-12-28 — Remove studio CTA and move /ar navigation to bottom
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/navigation.js`, `rebuild/app/navigation.module.css`, `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `864451a` on `main` (auto-deploy via Vercel)
- **Summary:** Removed `.studioCta` completely from `/ar` (`ar-harness.js` and `ar.module.css`). Added optional `placement="bottom"` prop to shared `<Navigation>` (keeping `/` at top): pins `/ar` nav to `bottom: 0`, flips `::before` gradient fade from `to bottom` (`0 0 -28px 0`) to `to top` (`-28px 0 0 0`), and flips top/bottom nav padding (`var(--nav-padding-bottom)` on top, `calc(16px + env(safe-area-inset-bottom, 0px))` on bottom).

## 2026-12-28 — Use theme black/white colors for studio CTA
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `547ec10` on `main` (auto-deploy via Vercel)
- **Summary:** Switched `.studioCta` from `--brand-blue`/`--color-on-brand` to `--theme-foreground`/`--theme-background` (white bar with black text/arrow in dark mode, black bar with white text/arrow in light mode), with a matching `88%` hover tone and `--theme-background` focus outline.

## 2026-12-28 — Shrink studio CTA content inward on hover
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `11c7422` on `main` (auto-deploy via Vercel)
- **Summary:** Added `16px` (4px grid) to both horizontal sides of `.studioCta` padding on `:hover` (`24px` → `40px`, safe-area-aware) with a `160ms ease` transition (respecting `prefers-reduced-motion`), smoothly bringing the copy and arrow inward together.

## 2026-12-28 — Set studio CTA text font weight to regular
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `0f9940f` on `main` (auto-deploy via Vercel)
- **Summary:** Changed `.studioCtaText` `font-weight` from `500` to `400` (regular).

## 2026-12-28 — Position studio CTA 128px from bottom
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e57a208` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.studioCta` `bottom` from `64px` to `128px` (4px grid) while keeping full `.studioHero` width and horizontal layout.

## 2026-12-28 — Position studio CTA 64px from bottom and match studioHero width
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4483471` on `main` (auto-deploy via Vercel)
- **Summary:** Set `.studioCta` to `bottom: max(64px, env(safe-area-inset-bottom, 0px))` (4px grid) across all screens and aligned `left`/`right` with `.studioHero`'s `padding-inline` (`max(24px, env(safe-area-inset-*, 0px))`) so it fills the exact width of `.studioHero`. Removed the mobile `bottom + 96px` override.

## 2026-12-28 — Shift Vayn, hero typography, and studio CTA up 96px on smaller screens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/studio-hero.test.mjs`, `rebuild/app/ar/tests/touch-studio.test.mjs`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `64e6e19` on `main` (auto-deploy via Vercel)
- **Summary:** Added `SMALL_SCREEN_SHIFT_PX = 96` (4px grid) for viewports `<= 767px`: shifted the orthographic camera frustum downward in world space so Vayn (and his projected launch shadow reference) renders 96px higher, subtracted `96px` from `--studio-hero-top`, and added `96px` to `.studioCta` `bottom` inside `@media (max-width: 767px)`. Preserved hero proportions, 25% hierarchy, desktop framing, and all animations/interactions.

## 2026-12-28 — Lay out studio CTA horizontally with 16px gap
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `4d3c99f` on `main` (auto-deploy via Vercel)
- **Summary:** Changed `.studioCta` to `flex-direction: row` with `flex-wrap: wrap`, `justify-content: center`, and a `16px` 4px-grid gap so the text and `64px` `"Get now"` pill sit side-by-side horizontally. Verified with `next build`.

## 2026-12-28 — Update studio CTA button height to 64px
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `845722a` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.studioCtaButton` height from `36px` to `64px` (`padding: 0 32px`) on the 4px grid as requested. Verified with `next build`.

## 2026-12-28 — Anchor Vayn studio CTA below his floor distance across all screens
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `be4cf79` on `main` (auto-deploy via Vercel)
- **Summary:** Moved `.studioCta` from `top: calc(var(--studio-hero-shadow-y, 76dvh) + 24px)` (which overlapped Vayn's feet) to `bottom: max(24px, env(safe-area-inset-bottom, 24px))` so it sits cleanly below Vayn's feet and max floor distance across desktop, tablet, and mobile viewports. Verified with `next build`.

## 2026-12-28 — Add Vayn studio CTA below floor boundary on `/ar`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `2d7d46d` on `main` (auto-deploy via Vercel)
- **Summary:** Added centered promo CTA positioned `24px` below `--studio-hero-shadow-y` (default `76dvh`) with a `12px` 4px-grid gap: `"Want a fluffy friendly AI buddy to interact with?"` (`16px`, weight `500`, `var(--color-text)`) and `"Get now"` pill button (`height: 36px` on the 4px grid matching the navbar controls, `padding: 0 20px`, `background: var(--brand-blue)`, locked `color: #FAFAFA` in both dark and light modes, `data-vayn-cursor-solid`). Hidden while the Appearance color picker is open. Verified with `next build`.

## 2026-12-28 — Ghost Sign in button (weight 500) & crisper light-mode hover highlight
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/command.module.css`, `rebuild/app/globals.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e6438ef` on `main` (auto-deploy via Vercel)
- **Summary:** Changed `.accountButton` to borderless/fill-free (`background: transparent; border: 0; color: var(--color-text); font-weight: 500; height: 36px`) with `var(--typebox-tint)` hover highlight. Increased light-mode `--typebox-tint` from `4%` to `8%` black mixed into `--neutral-white` (`~#E6E6E6` on `#FAFAFA`) so light-mode hover highlights are clearly visible while keeping high contrast for `#000000` text/icons (`>16:1`). Verified with `next build`.

## 2026-12-28 — Theme-filled solid Sign in button (no border)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/command.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `3f2e32b` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.accountButton` in `rebuild/app/command.module.css` to a borderless solid pill using `background: var(--theme-foreground)` and `color: var(--theme-background)` (dark button + white text in light mode; light button + dark text in dark mode), `36px` height, with subtle opacity shift on hover (`0.86`) and active (`0.76`). Verified with `next build`.

## 2026-12-28 — Start `/ar` with Vayn HUD settings/option panels hidden
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `e480edb` on `main` (auto-deploy via Vercel)
- **Summary:** Initialized `hudHidden` and `hudHiddenRef` to `true` in `rebuild/app/ar/ar-harness.js` so `/ar` opens directly to the clean studio stage (shared navbar, hero typography, and Vayn) with the Vayn settings/option panels hidden alongside the hidden top-right eye toggle. Error retry card remains visible on error. Verified with `next build`.

## 2026-12-28 — Match small navbar button height to 36px icon pill & tactile hover border
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/command.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `9f76de1` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.accountButton` height to `36px` to match the `36px × 36px` navbar icon hover pills, keeping `var(--typebox-tint)` hover fill and adding a subtle, non-shifting thicker bottom edge (`box-shadow: inset 0 -1.5px 0 0 currentColor`) on hover with reduced-motion support. Verified with `next build`.

## 2026-12-28 — Outline-only Sign in button matching navbar icon stroke
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/command.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `60c2039` on `main` (auto-deploy via Vercel)
- **Summary:** Updated `.accountButton` in `rebuild/app/command.module.css` to remove the default background fill (`background: transparent`) and use a `1.75px solid currentColor` border matching the painted `apps.svg` stroke weight (`2px` in `24×24` viewBox scaled to `20×20` = `1.67px`) with `var(--typebox-tint)` hover highlight. Verified with `next build`.

## 2026-12-28 — Hide top-right eye toggle on `/ar` for navbar clearance
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar.module.css`, `CHANGELOG.md`
- **Commit Reference:** Follow-up to `fb25d2e` on `main` (auto-deploy via Vercel)
- **Summary:** Hid `.hudToggle` (top-right eye icon button) in `rebuild/app/ar/ar.module.css` so the shared live-site navbar has unobstructed space in the top-right corner with zero overlap. Verified with `next build`.

## 2026-12-28 — Add shared live-site navbar to `/ar`
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-navbar.jsx`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Pending push to `main` (auto-deploy via Vercel)
- **Summary:** Reused the live website's shared `<Navigation>` component (`rebuild/app/navigation.js`) on `/ar` via `rebuild/app/ar/ar-navbar.jsx`, wiring `useAccount()`, `ProfileCodeBadge`, `usePopupTheme()`, and `<AccountSheet>` with `data-vayn-cursor-solid` for the desktop studio cursor. Offset `.hud` and `.hudToggle` top spacing below `--nav-height` in `ar.module.css` so the navbar never overlaps the status panel, badge, or eye toggle. Verified with `color-picker.test.mjs` and `next build` (11/11 pages compiled).

## 2026-12-27 — Rebase CG pinch walking onto AG's updated AR baseline (local package)
- **Responsible AI:** ChatGPT (CG, runtime and rebase); Antigravity (installation only, pending)
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-walk-controller.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted; no push or deploy.
- **Summary:** Rebased the guarded two-finger walking package after AG's newer appearance/HUD/lighting revisions caused the prior installer to stop safely. Preserved latest appearance and realism modules byte-for-byte, eye HUD toggle and 1 Hz low-light warning. Sitting arm-spread uses current action state and is not applied during walking; dance lock also reads current action state. Pinch inward walks toward the camera, spread walks backward facing camera, release closes the current planted-foot step. Existing 11 clips, 23 morphs and GLB unchanged. Four offline simulation suites and JSX syntax check passed. Local installation and iPhone Safari verification pending; movement assumes a flat placement plane, not obstacle detection.

## 2026-12-26 — Install CG optional AR appearance panel & mobile fur (local-only)
- **Responsible AI:** ChatGPT (CG, `ar-appearance.mjs` shell fur & color/gradient controls) & Antigravity (local integration)
- **Affected Files:** `rebuild/app/ar/ar-appearance.mjs`, `rebuild/app/ar/ar-appearance-controls.jsx`, `rebuild/app/ar/ar-appearance-controls.module.css`, `rebuild/app/ar/ar-harness.js`, `ar_robot/backups/pre_appearance/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Verified all 8 baseline SHA256 hashes and all 4 installed SHA256 hashes against `manifest.json` (`python` was unavailable in sandbox) and backed up previous `ar-harness.js` to `ar_robot/backups/pre_appearance/`. Installed CG's optional Appearance panel (`Rubber` / `Velvet` / `Fluffy`, length/density/movement, `Auto`/`Low`/`Balanced`/`High` quality, `Original`/`Solid`/`Gradient` colors, direction, balance, swap, `Reset look`) using non-raycastable PBR cutout shells with 1 shared 128×128 procedural tuft texture. Preserved `ar-robot.glb` (`91b1acd9...`), `ar-personality-controller.mjs`, `ar-limb-poke.mjs`, `ar-mobile-realism.mjs`, `RoomEnvironment` PMREM + `reflection: false`, and all 20° Head controls byte-for-byte unchanged. Physical iPhone Safari WebAR verification remains pending.

## 2026-12-26 — Install CG limb poke reactions & shadow lifecycle fix (local-only)
- **Responsible AI:** ChatGPT (CG, `ar-limb-poke.mjs`, IK leg balance, controller & harness updates) & Antigravity (local integration)
- **Affected Files:** `rebuild/app/ar/ar-limb-poke.mjs`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-harness.js`, `ar_robot/backups/pre_limb_reactions/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Verified all 7 baseline SHA256 hashes and all 3 installed SHA256 hashes against `manifest.json` (`python` was unavailable in sandbox) and backed up previous files to `ar_robot/backups/pre_limb_reactions/`. Installed CG's new `ar-limb-poke.mjs` (heading-coordinate arm swings with elbow/wrist follow-through, two-bone analytic leg IK with weight transfer over the opposite grounded foot, synced head/eye look capped at 20°), additive integration in `ar-personality-controller.mjs`, skinned hit routing + delayed 320 ms tap burst in `ar-harness.js`, and shadow lifecycle fix (removed erroneous `mobileLook.dispose()` after `bind`). `ar-robot.glb` (`91b1acd9...`), `ar-mobile-realism.mjs`, `RoomEnvironment` PMREM, materials, and menus left byte-for-byte unchanged. Physical iPhone Safari verification remains pending.

## 2026-12-26 — Restore AR robot dynamic contact shadow visibility (local-only)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/ar-mobile-realism.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Shadow-only tuning to CG's 3 existing lightweight contact blobs in `ar-mobile-realism.mjs` (reusing the shared 64×64 shadow texture with zero extra passes). Increased peak opacity from `0.24`/`0.25` to `0.46` (feet) / `0.42` (body) so feathered shadows read clearly on bright desk surfaces, slightly widened footprint/height spread, lifted slightly to `floor + 0.002`, and added `side: THREE.DoubleSide` + `polygonOffsetFactor: -2`. Preserved `RoomEnvironment` PMREM, lighting, materials, rig, animations, morph targets, and controls untouched. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Fix AR robot black/flat shading by restoring RoomEnvironment PMREM (local-only)
- **Responsible AI:** Antigravity (per CG diagnostic checklist)
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-mobile-realism.mjs`, `ar_robot/backups/pre_black_fix/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Fixed early return in `handleCanvasClick` (removed stale `shadowPlaneRef` check after switching to CG's 3 soft contact blobs). Isolated black/flat-red shading using a temporary `MeshStandardMaterial` reference sphere and `AmbientLight = 0` under `reflection: false`: both the sphere and robot turned completely black, proving `XR8.Threejs` required `RoomEnvironment` + `PMREMGenerator` for 3D PBR shading on iPhone Safari (and fixed `targetHemi`/`targetKey` override in `ar-mobile-realism.mjs`). Restored `RoomEnvironment` PMREM in `ar-harness.js`, removed the temporary diagnostic sphere, and kept CG's 3 soft contact blobs, all 11 clips, 23 corrective morph targets, eye tracking/blinking, and 20° Head controls intact.

## 2026-12-26 — Integrate CG mobile realism package (local-only)
- **Responsible AI:** ChatGPT (CG, PBR rubber materials, micrograin & soft contact blobs) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `rebuild/app/ar/ar-mobile-realism.mjs`, `rebuild/app/ar/ar-harness.js`, `ar_robot/backups/pre_mobile_realism/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB and `ar-harness.js` to `ar_robot/backups/pre_mobile_realism/`. Verified exact refined-skin baseline SHA256 (`313352d50dc743e32b4352bd6c17534f35be3d2f5337ec8a0b32d2dc276021fc`) and installed CG's `ar-robot-mobile-realism.glb` (SHA256 `91b1acd9a4e0cee746b383b515a74f368bb31d08085a94f08ce9d52f6cab6ac7`, `6,582,612` bytes) and `ar-mobile-realism.mjs`. Replaced previous `RoomEnvironment` PMREM, directional/hemi lights, and single shadow plane in `ar-harness.js` with `createMobileRobotLook({ scene, renderer })` (bound to `gltf.scene` and `botAnchor`, updated after personality/mixer update, hidden on reset, disposed on unmount). Preserved all 11 clips, 23 corrective morph targets, `ar-personality-controller.mjs`, 20° Head controls, and menus untouched. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Install CG refined rubber skin with 23 corrective morph targets (local-only)
- **Responsible AI:** ChatGPT (CG, watertight remesh & 23 pose-correction morph targets) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `ar_robot/ar_robot_cg_refined_skin.blend`, `ar_robot/backups/pre_refined_skin/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB and `ar-harness.js` to `ar_robot/backups/pre_refined_skin/`. Verified exact organic-motion baseline SHA256 (`451cddfbbc3d233c3a41c39c023cd098e0d7c674b79ef637a1be3c7b8164ce07`) and installed CG's `ar-robot-refined-skin.glb` (SHA256 `313352d50dc743e32b4352bd6c17534f35be3d2f5337ec8a0b32d2dc276021fc`, `6,451,628` bytes; single watertight 8766-vert/17528-tri body mesh with 23 embedded pose-correction morph targets — 1 base + 22 flex components, position & normal correctives synced across all 11 clips). Saved optional blend separately as `ar_robot/ar_robot_cg_refined_skin.blend`. Left `ar-personality-controller.mjs`, `ar-harness.js`, and 20° Head controls untouched. Do not strip morph targets or overwrite `morphTargetInfluences`. Physical iPhone Safari WebGL2 testing remains pending.

## 2026-12-26 — Install CG organic-motion revision (local-only)
- **Responsible AI:** ChatGPT (CG, arm subdivisions/elbow flex/`Idle_Soft`/narrower aerial stance) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-harness.js`, `ar_robot/ar_robot_cg_organic_motion.blend`, `ar_robot/backups/pre_organic_motion/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB, `ar-personality-controller.mjs`, and `ar-harness.js` to `ar_robot/backups/pre_organic_motion/`. Verified exact rubber-motion baseline SHA256 (`350fa25d43abb319eb175bd2effb0f36681e502dd5e3e453317c5777f27674e4`) and installed CG's `ar-robot-organic-motion.glb` (SHA256 `451cddfbbc3d233c3a41c39c023cd098e0d7c674b79ef637a1be3c7b8164ce07`, `1,438,688` bytes; 11 clips including internal 3.6s `Idle_Soft` loop, subdivided arm shafts `2732 → 7458` body verts, blended forearm weighting, asymmetric elbow flex/wrist follow-through, narrower airborne legs on `Jump_360` and flips) plus updated `ar-personality-controller.mjs`. Filtered `Idle_Soft` out of the UI button row in `ar-harness.js`. Saved optional blend separately as `ar_robot/ar_robot_cg_organic_motion.blend`. Preserved 20° Head controls and all previous features. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Install CG rubber-motion & contact revision (local-only)
- **Responsible AI:** ChatGPT (CG, geometry/arm clearance/`Stand_Up`/3.95s `Get_Up`) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `rebuild/app/ar/ar-personality-controller.mjs`, `ar_robot/ar_robot_cg_rubber_motion.blend`, `ar_robot/backups/pre_rubber_motion/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB, `ar-personality-controller.mjs`, and `ar-harness.js` to `ar_robot/backups/pre_rubber_motion/`. Verified exact personality baseline SHA256 (`5e6fcb80301f254fea9930e4a254233db795495b9e476f991ac2770cd620e55a`) and installed CG's `ar-robot-rubber-motion.glb` (SHA256 `350fa25d43abb319eb175bd2effb0f36681e502dd5e3e453317c5777f27674e4`, `1,961,276` bytes; 10 clips including new 2.5s `Stand_Up` and 3.95s roll-to-sit-to-stand `Get_Up`, relaxed `Fall_Back` hands, subtle outward leg bow, adjusted arm clearance) plus updated `ar-personality-controller.mjs`. Saved optional blend separately as `ar_robot/ar_robot_cg_rubber_motion.blend`. Preserved `ar-harness.js`, 20° Head controls, and all previous features untouched. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Integrate CG autonomous personality system (local-only)
- **Responsible AI:** ChatGPT (CG, personality controller & 4 new clips) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-harness.js`, `ar_robot/ar_robot_cg_personality.blend`, `ar_robot/backups/pre_personality/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB and `ar-harness.js` to `ar_robot/backups/pre_personality/`. Verified exact head-tuck baseline SHA256 (`f2c79f0aceeb70fd7981a530f628d0407f097c72035aae3b4b0ca8bb4340e42d`) and installed CG's `ar-robot-personality.glb` (SHA256 `5e6fcb80301f254fea9930e4a254233db795495b9e476f991ac2770cd620e55a`, `908,884` bytes; 9 clips total including `Turn_Right_Step`, `Turn_Left_Step`, `Fall_Back`, `Get_Up`) plus `ar-personality-controller.mjs`. Updated `ar-harness.js` to wrap `gltf.scene` in a dedicated `heading` Group, hand exclusive ownership of the single `AnimationMixer` and eye/head tracking to `createPersonalityController`, pass `manualHead` adapter using live `headSelectedRef`, call `placedAt(camera)` on placement, `update(dt, camera)` per frame, `reset()`/`dispose()` on cleanup, and add body-turn buttons (`Left`/`Right`/`Back`/`Front`). Saved optional blend separately as `ar_robot/ar_robot_cg_personality.blend`. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Install CG head-tuck flip revision (local-only)
- **Responsible AI:** ChatGPT (CG, head-tuck flips) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `ar_robot/ar_robot_cg_head_tuck_flips.blend`, `ar_robot/backups/pre_head_tuck/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous GLB and `ar-harness.js` to `ar_robot/backups/pre_head_tuck/`. Verified exact `Jump 360` baseline SHA256 (`72bcaad56822f32abb3c29005bc0cda44eeebcb9fe3cf1b92ece76b011555f6a`) and new source SHA256 (`f2c79f0aceeb70fd7981a530f628d0407f097c72035aae3b4b0ca8bb4340e42d`) against `install-head-tuck.py` / `HEAD-TUCK-HANDOFF.md` (`python` was unavailable in sandbox). Installed CG's `ar-robot-head-tuck-flips.glb` (`671,244` bytes) into `rebuild/public/cli/ar-robot.glb` and saved optional editable blend separately as `ar_robot/ar_robot_cg_head_tuck_flips.blend`. Left rig, `Dance`, `Sit`, `Jump_360`, 20° Head controls, menus, and `ar-harness.js` untouched. Physical iPhone Safari testing remains pending.

## 2026-12-26 — Integrate CG validated `Jump_360` animation (local-only)
- **Responsible AI:** ChatGPT (CG, `Jump_360` animation & verification) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `ar_robot/ar_robot_cg_jump360.blend`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Verified exact baseline SHA256 (`6ae5c7bda8a13d93cde4388f9332b4abd3a92f9f7b1d31a954f2535b5c0b4ecc`) against `JUMP360-HANDOFF.md` (`python` was unavailable in sandbox) and installed CG's `ar-robot-jump360.glb` (SHA256 `72bcaad56822f32abb3c29005bc0cda44eeebcb9fe3cf1b92ece76b011555f6a`, 2.0s, 121 samples at 60 Hz, peak lift 0.39 units, min ground contact ~0.00003 units, min leg gap ~0.049 units) into `rebuild/public/cli/ar-robot.glb`. Saved optional blend separately as `ar_robot/ar_robot_cg_jump360.blend`; native `ar_robot.blend`, `ar_robot_cg_fixed.blend`, and `build_bot_v6.py` untouched. Wired **`Jump 360`** button in `ar-harness.js` to `Jump_360` (`THREE.LoopOnce`, 1 repetition, `clampWhenFinished = true`) while preserving `Dance`, `Sit`, and 20° Head controls. Physical iPhone Safari verification remains pending.

## 2026-12-26 — Reverted `Jump_360` attempt (local-only)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `ar_robot/ar_robot_cg_fixed.blend`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow)
- **Summary:** Restored working `ar-robot.glb`, `ar_robot_cg_fixed.blend`, and `ar-harness.js` from `ar_robot/backups/pre_jump360/` at user request after `Jump_360` broke the animation behavior.

## 2026-12-26 — Add independent `Jump_360` animation (local-only)
- **Responsible AI:** Antigravity
- **Affected Files:** `ar_robot/add_jump360.py`, `ar_robot/ar_robot_cg_fixed.blend`, `rebuild/public/cli/ar-robot.glb`, `rebuild/app/ar/ar-harness.js`, `ar_robot/backups/pre_jump360/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up working GLB, blend, and `ar-harness.js` to `ar_robot/backups/pre_jump360/`. Added independent `Jump_360` action (2.0s, 49 frames @ 24 fps: prep crouch, parabolic gravity jump, complete 360° vertical spin with alternating leg waddle/arm swing/torso wobble, landing absorb + recovery bounce, returning to neutral standing at `Z=0`) directly on `ar_robot_cg_fixed.blend` without modifying CG's `Dance`, `Sit`, mesh, materials, weights, or rig. Exported Draco-compressed `ar-robot.glb` (`['Dance', 'Jump_360', 'Sit']`). Configured `ar-harness.js` to display `Jump 360` and play it once per click (`LoopOnce` + `clampWhenFinished`). Physical iPhone Safari regression and visual testing remain pending.

## 2026-12-26 — Increase AR Head controls range to 20° (local-only)
- **Responsible AI:** Antigravity
- **Affected Files:** `rebuild/app/ar/head-pose-controller.mjs`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Updated `HEAD_POSES` in `head-pose-controller.mjs` from ±10° to ±20° (`left: +20°`, `right: -20°`, `front: +20°`, `back: -20°`). Preserved 320 ms smoothstep transitions, Neutral reset, head-only bone movement, `Dance`/`Sit` compatibility, and existing UI. Physical clearance at 20° across Standing, Sitting, and Dancing (front/side/back) on iPhone Safari remains pending verification.

## 2026-12-26 — Integrate CG additive Head controls on `/ar` (local-only)
- **Responsible AI:** ChatGPT (CG, controller & UI) & Antigravity (local integration)
- **Affected Files:** `rebuild/app/ar/head-pose-controller.mjs`, `rebuild/app/ar/ar-head-controls.jsx`, `rebuild/app/ar/ar-head-controls.module.css`, `rebuild/app/ar/ar-harness.js`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Copied CG's three Head controls source files into `rebuild/app/ar/` and wired `useArHeadControls` / `<ArHeadControls>` into `ar-harness.js` without modifying `rebuild/public/cli/ar-robot.glb` or its repaired `Dance`/`Sit` animations. Attaches strictly to the `Head` bone under `Neck`, applies a 10° max 320 ms smoothstep additive quaternion overlay bracketed around `mixerRef.current.update(dt)`, clears on reset/detach, and renders below the animation row above scale/placement. Respects reduced motion. Physical iPhone Safari verification remains pending.

## 2026-12-25 — Integrate CG-repaired AR robot Dance & Sit animations (local-only)
- **Responsible AI:** ChatGPT (CG, animation repair) & Antigravity (local integration)
- **Affected Files:** `rebuild/public/cli/ar-robot.glb`, `ar_robot/ar_robot_cg_fixed.blend`, `ar_robot/backups/pre_cg_fix/*`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Backed up previous `rebuild/public/cli/ar-robot.glb` and `ar_robot/ar_robot.blend` to `ar_robot/backups/pre_cg_fix/`. Replaced runtime asset `rebuild/public/cli/ar-robot.glb` with CG's repaired Draco-compressed `ar-robot-fixed.glb` (preserving mesh, materials, skin, URL, and keeping `build_bot_v6.py` + native `ar_robot.blend` intact). Saved CG's editable copy as `ar_robot/ar_robot_cg_fixed.blend`. CG repaired `Dance` (3s, 73 samples, planted sole at `Y=0`, forward wave, seamless loop) and `Sit` (2.5s, 91 samples, wide-leg separation authored in world space, subtle bounce, palms propping behind, held final pose). Verified `ar-harness.js` keeps dynamic clip discovery (`Dance` = `LoopRepeat`, `Sit` = `LoopOnce` + `clampWhenFinished`). Physical iPhone Safari acceptance testing remains pending.

## 2026-12-25 — Switch to local-first development workflow
- **Responsible AI:** Antigravity (per User / ChatGPT handoff)
- **Affected Files:** `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`
- **Commit Reference:** Uncommitted (local-first workflow — awaiting explicit user approval before commit/push/deploy)
- **Summary:** Updated project workflow rules in `AGENTS.md` to require local-first development, testing, and preview (`http://localhost:3000` and `http://localhost:3000/ar`) with no commits, pushes to GitHub, or Vercel deployments without explicit user approval. Updated `TASKS.md` to preserve existing tasks and mark unverified AR functionality (placement, animations, directional controls, scaling, reset, session management, dark-room behavior, and mobile testing) as needing testing.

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


## 2026-12-27 — CG-AR-FUR-PRESETS-2026-12-27 — Add six mobile fur presets (local)
- **Responsible AI:** ChatGPT (CG); AG installs only.
- **Affected files:** rebuild/app/ar/ar-appearance.mjs, rebuild/app/ar/ar-appearance-controls.jsx, new rebuild/app/ar/ar-fur-textures.mjs, TASKS.md, CHANGELOG.md.
- **Commit reference:** Uncommitted, local-only.
- **Summary:** Added six deterministic seamless procedural fur fields (one 256px advanced texture active at a time), rest-coordinate projection and groom direction, bounded PBR normal detail, independent style defaults/length/density/texture detail/sheen/movement strength, adaptive shell budgets (Auto up to 6; manual High up to 8 for long fur). Preserved all original appearance options, original Fluffy default, GLB, rig, 11 clips, 23 corrective morphs, gestures, walking if already installed, eyes, PMREM, contact shadows, CSS and harness/controller. Installer guards pre/post-walking source profiles and appends docs without overwriting previous entries. CG simulation and offline shader preview validation passed; physical iPhone and full browser PBR pending.

<!-- CG-AR-DESKTOP-PREVIEW-2026-12-27 -->
### 2026-12-27 — Desktop AR presentation (CG, approved GitHub/Vercel update)
- Added a desktop-only Three.js studio camera, automatically placed robot, responsive default framing, independent preview zoom, and temporary wider camera framing for aerial actions.
- Small/touch-first devices continue to use the existing XR8 real-world pipeline and physical scale. No model, clip, appearance, personality, walking, or lighting module edits.
- Projection checks passed; actual browser and iPhone verification pending.
- User approved this release. AG should fast-forward its local checkout to main before further changes; preserve local uncommitted work and do not reapply the old installer. Production verification tracked in TASKS.md.

<!-- CG-AR-FULLVIEW-GRADIENT-2026-12-27 -->
### 2026-12-27 — Full desktop viewport and simplified appearance (CG)
- Desktop uses viewport-only centered orthographic framing, with render-camera retreat along the optical axis to avoid virtual-floor clipping. Separate virtual interaction camera preserves the prior reaction/walking distance; mobile XR8 uses the original camera. HUD and appearance panels overlay the whole viewport.
- Fixed Shaggy Fur at requested values, High desktop / Balanced mobile, linear #A84032 to #F3A66C default. Gradient-only public controls; randomize colors, swap, reset gradient. No changes to model, clips, controller modules or lighting.
- Projection/corner rays, default and random color checks, JSX syntax and real decoded asset shell/morph checks passed. Live visual and physical device checks pending. User approved GitHub/Vercel publishing. AG should synchronize main before further edits.

<!-- CG-AR-FIXED-CAMERA-2026-12-27 -->
### 2026-12-27 — Fixed desktop aerial-safe framing (CG)
- Adopted the old settled aerial camera target (68% of previous framing) as permanent desktop 100% view; remove animation-driven camera zoom. Keep full-screen background, original virtual interaction camera, manual 75–120% preview zoom and mobile XR8 unaffected. At 1920×936 default nominal standing height is about 494px.
- Seven viewport/corner projection checks and sampled decoded GLB jump/flip mesh bounds including fur allowance passed. Manual zoom above default can crop the largest pose. Live browser animation and physical iPhone verification pending. User approved update.

### 2026-12-27 — Desktop drag orbit (CG, approved GitHub/Vercel update)
- Affected: ar-desktop-preview.mjs, ar-harness.js, tests/desktop-preview-orbit.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base: 9b461938ae24617b9e1eb71178c33c9739ab7624; recorded in this release commit.
- Desktop primary-pointer drag orbits both optical and virtual interaction cameras around the robot at fixed radius; horizontal yaw stays level, elevation clamps at 70° to activate the original fall reaction, reset returns to front. Pointer capture and threshold preserve limb click vs drag; mobile is unchanged.
- Projection/zoom/floor checks, decoded model plus exact controller fall/recovery/turn test, and JSX parse passed. Browser drag and iPhone acceptance pending.

### 2026-12-27 — Invert vertical drag and match desktop AR studio to dark token (CG, approved production update)
- Affected: ar-desktop-preview.mjs, tests/desktop-preview-orbit.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base: e390c4dc7863aa1a60cc9d0e2be5ac1d47f39f56; recorded in this release commit.
- Downward pointer drag raises the camera, upward drag lowers it. Same limits, yaw, fixed framing and robot reaction behavior. Studio floor/background read the site's computed --dark token at session start; floor is unlit and non-tone-mapped for exact color. PMREM, lighting, mobile and avatar materials untouched.
- Node/Three.js orbit, token/material, framing and decoded robot fall/recovery tests passed. Browser smoke blocked by missing Chromium binary; actual rendered visual acceptance pending. Black contact shadows blend into the black floor.

### 2026-12-27 — Desktop overhead fall recovery (CG, approved production update)
- Affected: ar-personality-controller.mjs, ar-harness.js, tests/desktop-fall-recovery.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base b3ff6682b3946e64dd77fd197108cd0f51da4bcb; recorded in this release commit.
- Desktop-only camera-triggered falls now wait until Fall_Back finishes, hold lying for one second, then play the existing Get_Up regardless of camera yaw or height. Overhead falling is latched until the camera drops below 45° anchor-relative elevation; physical XR8 camera-return and manual recovery retain their original behavior.
- Decoded robot tests passed for staying overhead, sideways recovery, repeat prevention, rearm, manual get-up and XR8 recovery. Existing orbit/viewport and JSX checks passed; real browser acceptance pending.
- Robert established a standing preference to automatically publish requested tested website updates to Vercel. AGENTS.md now replaces per-change approval with test-first publishing; risky/out-of-scope changes remain gated.

### 2026-12-27 — Desktop Vayn hover cursor (CG)
- Affected: ar-harness.js, ar-pointer-target.mjs, tests/desktop-pointer-target.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base 6fddf59ccb26157b74a2b7a87fa9d604ff85b679; recorded in release commit.
- Desktop hand pointer on clickable posed surface, grab outside, grabbing throughout camera drag. Shared exact triangle hit test for hover/click; throttle animated hover raycasts to 80ms, never raycast during drag or for touch. No changes to camera movement, reactions, visual appearance, or mobile controls.
- Cursor/mesh/decoded robot and previous orbit/recovery regression checks and JSX parse passed; live mouse interaction pending.

### 2026-12-27 — Desktop studio shadows and faster click response (CG)
- Affected: ar-harness.js, ar-mobile-realism.mjs, ar-limb-poke.mjs, tests/desktop-response.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base 5e4ac6b7f3501a82253e783e0f36e6b09275cb6c; recorded in release commit.
- No desktop contact shadow geometry, texture or updates; real-world XR8 keeps all three contact blobs and both modes preserve PMREM, lights, and eye/material updates. Desktop limb clicks start immediately, double click wait drops 320→220ms, triple triggers immediately; a later flip cancels the initial poke cleanly. New genuine mouse press clears drag-generated-click suppression. Mobile timing unchanged.
- Timer, decoded model, shadow allocation/disposal, lights, cursor, orbit and recovery checks and JSX parse passed; live interaction/device acceptance pending.

### 2026-12-27 — Random Vayn idle routines and wider seated support (CG)
- Affected: ar-idle-gestures.mjs, ar-personality-controller.mjs, ar-harness.js, tests/idle-personality.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md. Base f42a8bd7b1fd1a3d21dac8445c17113187feb76b; recorded in release commit.
- Shared desktop/AR scheduler waits 15 quiet seconds; randomly selects single/both-hand wave, left/right step-turn and return, look-around, standing yoga stretch, or sit/hold/get-up. Waits 5 seconds after each complete routine and excludes the last choice. Activity restarts the quiet timer. Existing rig and clips remain intact; new original procedural quaternion tracks add the waves, head scan and stretch. Seated arms fan outward around model vertical rather than bone-local Z, increasing separation at unchanged height.
- Decoded model timing, return-to-idle, movement/reset, seated spacing, existing desktop response, orbit, cursor, framing and fall recovery passed. Rendered desktop and mobile acceptance remains pending.

### 2026-12-27 — Desktop Vayn WASD and pointer head controls (CG)
- Affected: ar-desktop-input.mjs, ar-harness.js, ar-personality-controller.mjs, ar-walk-controller.mjs, tests/desktop-keyboard.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md; base 88eea30fa336df00e59fde76f048e17c5e0960d1, recorded in release commit.
- Space jump (existing spin jump), C sit/stand, Ctrl held 250ms fall and recover on release. WASD tap faces absolute back/left/front/right and hold 250ms executes one three-footfall forward gait in that heading, including the settling step. Fixed heading persists until camera drag; bounded studio movement and mobile pinch path preserved. Key-repeat, form controls, browser shortcuts, blur and reset handled. Pointer aim uses the rendered head projection, existing posed surface hit-test and a 20° head-only cap; excludes drag/press, HUD, full avatar hover, non-front and active/randomized idle animations.
- Decoded rig tests passed for new input, locomotion, pose and recovery, and existing pointer, framing/orbit, click/shadow, fall and idle regressions. JSX parse passed. Actual browser and mobile visual/device verification pending.

### 2026-12-27 — Front-only mouse wheel steps, game-style WASD and shared pose blending (CG)
- Affected: ar-desktop-input.mjs, ar-harness.js, ar-personality-controller.mjs, ar-walk-controller.mjs, ar-pose-transition.mjs, tests/desktop-scroll-transition.test.mjs, tests/desktop-keyboard.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md; base 7208f6ae16653a69962ce068ffcad6cdf1595d90, recorded in release commit.
- Wheel up/down takes one forward/backward advancing step and closing footfall, only while upright and front-facing both in local heading and camera view, without another action, drag, manual head control or idle routine. No queue during movement; head returns to neutral, stays there until genuine mouse movement after the step. Modifier gestures retained. Desktop fixed-walk border guard now handles reverse direction correctly.
- WASD no longer taps to turn or stops after three steps: press begins walking in the requested direction, a short tap completes one advancing step plus settle, hold continues within the studio boundary, newest held direction steers the same gait with planted pivots, and release settles. Ctrl/Space/C and camera controls unchanged.
- Shared 180ms smoothstep outgoing display-pose blending covers clip starts/interruptions and gait entry/exit; blends bones and skinned morphs with world-root rebasing across heading commits, plus smooth mouse-head return. Actual rig first-frame continuity verified for representative action switches, two-part turns, scroll, sit/stand, jump/fall; all previous keyboard/click/camera/idle tests and JSX parse passed. Browser/mobile visual acceptance pending; AGENTS.md requires shared transitions for future animations.

### 2026-12-27 — Replace Vayn idle yoga/look/turn with limb reactions (CG)
- Affected: ar-idle-gestures.mjs, ar-personality-controller.mjs, tests/idle-personality.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md; base d2d8ffe752b208b57b1227bf19adf616112b9b19, recorded in release commit.
- Seven random choices: one-hand wave, two-hand wave, existing left/right arm tap reactions, existing left/right foot tap reactions, and sit/stand. Removed random turn, head scan and yoga; head/body taps and falls excluded from the selector. Existing additive limb layer, shared transition, idle scheduling (15s then 5s), interruption, manual tap and real-world AR preserved.
- Decoded model: all seven choices, exact manual tap motion parity after blend, no fall/turn displacement, timing/non-repeat/auto-stand and manual interruption tested. Existing desktop regressions passed; live visual acceptance pending.

### 2026-12-27 — Smooth return to original position before idle (CG)
- Affected: ar-personality-controller.mjs, ar-walk-controller.mjs, tests/idle-return-home.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md; base 452978a2821d75851a0bc1e9916cff695c692c3b, recorded in release commit.
- Remember original placement and front heading independently of moving anchor and mutable locomotion heading. After 15 quiet seconds, stand if manually seated, then navigate to original pose with existing IK planted gait, pivot and exact two-foot settle; if already home, immediately choose the random idle. Keep five seconds between finished idle routines. New interaction cancels auto-return and queues genuine movement/action after safe settling; mobile neutral pinch input does not stop home return. No camera reset or anchor teleport.
- Decoded rig tests validate all four directions, exact position and front orientation, max per-frame translation under 5mm at 60Hz, nonzero physical launch position, stand-first and interruption; all existing regression suites passed. Live browser/device visual acceptance pending.

### 2026-12-27 — Fixed desktop camera, keyboard focus and Difference circle cursor (CG)
- Affected: ar-desktop-input.mjs, ar-desktop-preview.mjs, ar-harness.js, ar-pointer-target.mjs, ar-personality-controller.mjs, ar.module.css, tests/desktop-keyboard.test.mjs, tests/desktop-preview-orbit.test.mjs, tests/desktop-pointer-target.test.mjs, AGENTS.md, TASKS.md, CHANGELOG.md; base 6c9048bd2d11fa958f0192ab433ef5620304bf47, recorded in release commit.
- Stage receives focus automatically on launch, HUD toggles and appearance closure; capture keyboard movement even when the eye has focus, while preserving modal/input and native focused-button Space behavior. Remove desktop user orbit API and drag camera motion, keep original camera angle/zoom and true AR tracking. Pointer press movement only suppresses unintended clicks.
- Live desktop canvas uses an 8px white circle with 200ms scale/color transition to 16px inherited brand-blue on the exact posed clickable surface; CSS Difference compositing, immediate cursor position, no pointer events, native HUD/touch cursors. Existing head follow exclusion on body/press and click reactions preserved.
- Input, cursor CSS/hit tests, fixed camera frame/zoom, decoded robot/click/idle/return and JSX regressions passed. Actual rendered browser compositing and focus acceptance pending.

## 2026-12-27 — Responsive WASD and direct desktop launch
- **Responsible AI:** ChatGPT
- **Affected Files:** `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`, `rebuild/app/ar/ar-walk-controller.mjs`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/ar-pose-transition.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/tests/wasd-responsiveness.test.mjs`
- **Commit Reference:** Based on 61f8c81f97d43a60c58c685d394857ae4fad157e.
- **Summary:** Direct desktop launch without real camera activation; retain mobile Start AR and desktop error retry. WASD starts immediately, progresses during turning with reduced strides, and blends in 75ms while preserving shared 180ms default, mobile gait, scroll, and idle return. Hold input prevents idle countdown at the boundary. Decoded rig benchmark and automated regressions; actual rendered experience remains pending.

## 2026-12-27 — Adaptive desktop Vayn performance
- **Responsible AI:** ChatGPT
- **Affected Files:** `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`, `rebuild/app/ar/ar-desktop-quality.mjs`, `rebuild/app/ar/ar-desktop-preview.mjs`, `rebuild/app/ar/ar-appearance.mjs`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/tests/desktop-quality.test.mjs`
- **Commit Reference:** Based on 7ec2471d8778ba910e5f0026b99195b7cd72401f.
- **Summary:** Adaptive 3/4/6/8 visible fur shells with resolution budget and slow/fast frame hysteresis; start at 3 on limited hardware (no MSAA), 4 otherwise, increase as performance allows. Preserve full rig, gradient, fur length/density, action timings and input, framing, lighting, physical AR pipeline and mobile 4-shell appearance. Simulated tier policy and decoded rig regressions pass; device FPS and final visual checks pending.

## 2026-12-27 — Native white cursor and sensitive scrolling
- **Responsible AI:** ChatGPT
- **Affected Files:** `AGENTS.md`, `TASKS.md`, `CHANGELOG.md`, `rebuild/app/ar/ar.module.css`, `rebuild/app/ar/ar-harness.js`, `rebuild/app/ar/ar-desktop-input.mjs`, `rebuild/app/ar/ar-walk-controller.mjs`, `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/tests/desktop-pointer-target.test.mjs`, `rebuild/app/ar/tests/desktop-scroll-transition.test.mjs`
- **Commit Reference:** Based on 617aff74727d26925a11a5d5f5cdb1bb795c9f50.
- **Summary:** Native white cursor position independent of JS/WebGL, centered 8px and 16px assets, stepped 160ms growth/shrink, no blending/blue or canvas outline; preserve HUD native cursor and focus. Sensitive wheel input threshold 4px vs 24px, immediate wheel gait and quicker settle, preserved pose blend, front/action guards and mobile gait. Low-end adaptive fur remains. Automated rig and source checks; actual browser/device acceptance pending.

## 2026-12-27 — Desktop Vayn color picker from Figma
- **Responsible AI:** ChatGPT
- **Base commit:** bfee294ef7cbe0146fb97f831436990827c9ae4c
- **Summary:** New desktop Appearance panel matching Figma node 6292:117 with current endpoint colors, exact swatches/icons, center 48px bottom, draft HSL lightness −15 to +15, live preview, save/cancel and swap. Preserve gradient geometry, appearance/quality and mobile panel. Uses site highlight and brand-blue tokens. Automated color/asset and existing AR regressions, visual browser acceptance pending.

## 2026-12-27 — System-driven dark/light appearance
- **Responsible AI:** ChatGPT
- **Base commit:** c69fb39d60e17bad588301ac46231bcff3ea38d2
- **Summary:** Shared neutral tokens follow device/browser appearance on every route; root CSS controls initial paint; JS subscribes for favicon, Vayn visor/eyes, studio and picker. Light-mode surface boundaries, neutral icon inversion, studio illumination reduced approximately 35%, camera lighting and contact shadows preserved. Existing gradient colors and accent palette remain unchanged. Removed global popup-only override while retaining editor lighting settings. Automated theme and AR regressions passed, actual browser/device visual acceptance pending.

## 2026-12-27 — Neutral color ramps, light studio shadows and seated controls
- **Responsible AI:** ChatGPT
- **Base commit:** 1fc60ec7e541c96ee2dc6fac96ecd2fd2a74d493
- **Summary:** Black slider begins at far right with white thumb and usable lighter-to-black 30-point HSL ramp; white starts far left with black thumb and darkens over 30 points. Existing chromatic ramps unchanged. Restore soft contact blobs in light studio only, allocate/release them on live theme changes, preserve physical AR. Desktop C is sit-only; Space stands when seated (or smoothly after the sit animation finishes), and jumps on a fresh press after standing. No queued jump or repeated sit restart. Automated tests passed; browser visual acceptance pending.

## 2026-12-27 — Five new Vayn dances
- **Responsible AI:** ChatGPT
- **Base commit:** 6df3ad1db081f939d1d1fba01eaad7b294e83595
- **Summary:** Five new selectable looping routines: Groove, Disco, Robot Pop, Shuffle and Bounce. The last two reuse and retime existing user-owned lower-body dance footwork with newly authored arms and torso; the others use planted feet and bespoke upper-body moves. Generated once in memory, no GLB replacement, no additional per-frame generation. Shared pose transitions, stationary anchor, eye expression, dance toggle, existing action controls, original shake dance and idle choices preserved. Scrollable/pointer-accessible HUD uses themed existing animation chips. Automated decoded-rig tests passed; actual device visual acceptance pending.

### Neutral picker live theme follow-up
- The first swatch now resolves the current physical neutral token even during an active edit. Changing appearance updates its track, thumb and preview immediately, with no stale neutral shade or gradient commit. Chromatic editing stays independent.

## 2026-12-27 — Alternate dance choices and randomized 35° facing
- **Responsible AI:** ChatGPT
- **Base commit:** 77931c1a1cfebbe23e82b9c44be65f3f3f18d686
- **Summary:** Keep Original, Shuffle, Bounce; remove Groove, Disco, Robot Pop. Add Side Step, Kick Step, Heel Tap, Double Hop, Diagonal Step with separate authored full-body footwork. Randomly choose a ±35° root yaw at each dance entry, keep it throughout the loop, smoothly restore the prior facing on exit, retain the stable placement anchor and actual camera. Offline keyframes use cached sole geometry/analytic leg targets, no runtime per-frame IK. Existing full animation, appearance, mobile AR and adaptive-fur regressions passed. Visual acceptance pending.

## 2026-12-27 — Shared black/white slider with Difference thumb
- **Responsible AI:** ChatGPT
- **Base commit:** ab50129575b6574e63fdea98ba78f50e88a22b96
- **Summary:** Figma node 6296:148 reference. One complete physical neutral-token ramp replaces the separate 30-point ramps. Light theme white-to-black, dark theme black-to-white; the selected grayscale remains exact through theme changes and the handle mirrors accordingly. Use real CSS Difference compositing, a thin visible ring at mid-gray, and a native range input for mouse/touch/keyboard. All 251 shades round-trip in both directions, saved grayscale reopens at the chosen color, and chromatic HSL range/draft cancellation remain intact.

## 2026-12-27 — Dance leg polish, six new routines and neutral picker fix
- **Responsible AI:** ChatGPT
- **Base commit:** 8cf8a8af1f59844ce568c42d479b60f4b0c84d2b
- **Summary:** Preserve all eight previous dances and add Booty Shake (hands reach bent knees), Head Bounce, Shoulder Roll, Hip Sway, Arm Pump and Body Roll. Stable neutral-relative forward knee targets eliminate unstable leg twists, soften existing footwork, and preserve ground contact and smooth loops. Fixed 35° random facing, placement, shared transitions and fur retained. Neutral track renders resolved black/white endpoints and a visible border; only its thumb blends with Difference. Chromatic thumb returns to solid black with white ring. Automated rig and color regression tests; device visual acceptance remains pending.

## 2026-12-27 — Distinct steps and Booty Shake clearance
- **Responsible AI:** ChatGPT
- **Base commit:** a9c5404c62828a2c118901f5fc086e88174f303f
- **Summary:** Remove Kick Step and Diagonal Step (12 remaining choices). Side Step travels side-to-side with lead/follow feet and open sweeping arms; Heel Tap has short low touches, a contact hold and twisting shoulders. Keep upper-body rotation above the leg hierarchy to preserve planted soles. Speed Body Roll from 5.2s to 3.6s. Bend Booty Shake elbows outward and aim the hands forward/outside the thighs rather than at knee pivots; check skinned forearm/hand vs leg vertex envelope across the sustained pose. Keep all other dances, random 35° facing, common transitions, placement, fur, and appearance. Visual review remains pending.

## 2026-12-27 — Continuous dance playback
- **Responsible AI:** ChatGPT
- **Base commit:** 395bedc0a0398a246267d095b21e23a0d39a4027
- **Summary:** All generated routines retain full choreography strength for the entire repeated cycle instead of fading toward a neutral stance at every loop boundary. Original clip unchanged; shared controller still handles actual dance start/stop/switch. Tests measure movement near the repeat boundary and verify a non-neutral seam pose, in addition to matching endpoints, geometry clearance, smooth transitions and action controls. Device visual review pending.

## 2026-12-27 — Theme-independent neutral picker slider
- **Responsible AI:** ChatGPT
- **Base commit:** 001f05526b6b3d92b982b61747be1820e8ad1c72
- **Summary:** Only the listed neutral palette swatch changes with system appearance. The shared black/white/gray track remains white-left/black-right (Figma 6296:148), thumb position and selected color remain fixed, and neutral outline uses physical tokens. Retain Difference thumb, chromatic ramps, previews and Save. All 251 shades map identically regardless of mode; device visual review pending.

## 2026-12-27 — Fixed white neutral swatch
- **Responsible AI:** ChatGPT
- **Base commit:** fae158cfd3cd7077fac52cc7e7edff9751ea70c2
- **Summary:** As a troubleshooting step requested by Robert, use the same physical white swatch (#FAFAFA) in light and dark modes; no theme observer in the desktop picker. The existing fixed white-to-black slider, Difference thumb, active shade, colored ramps and Save behavior are unchanged. Light-mode visual review pending.

## 2026-12-27 — Responsive camera-free Vayn studio
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar-touch-input.mjs`, `ar-touch-controls.jsx`, `ar-desktop-preview.mjs`, `ar.module.css`, `ar-color-picker.jsx`, `ar-color-picker.module.css`, `page.js`, AR regression tests, `AGENTS.md`, `TASKS.md`.
- **Commit Reference:** Base 3c03f41; responsive studio update.
- **Summary:** Auto-launch the same fixed 3D environment on every device with shared themes, adaptive fur and animations; reserve camera/motion permissions and XR8 setup for a future explicitly enabled mode. Add captured touch walk/action buttons and front-only background head tracking, keep body taps and hardware input, fit portrait and landscape, wrap and scroll touch settings, and adapt the proven color picker without altering its neutral or chromatic color logic. Actual touch-device visual verification remains pending.

## 2026-12-27 — Gesture-first touch studio
- **Responsible AI:** ChatGPT
- **Affected Files:** `ar-harness.js`, `ar-touch-input.mjs`, `ar.module.css`, `ar-desktop-preview.mjs`, `tests/touch-studio.test.mjs`, collaboration docs.
- **Commit Reference:** Base 9732c9b.
- **Summary:** Replace touch movement pad and action buttons with classified one/two-finger gestures; reuse the smooth desktop action paths. Two-finger tap opens settings, pinch steps, swipe/hold walks, body swipe jumps/sits, hold/release falls/recovers, hold-drag looks. Keep existing body taps, flips, full appearance settings, dances, and desktop controls; add calibrated optional motion tilt/shake without camera permission. Physical-device testing remains pending.

## 2026-12-27 — Compact Vayn character-only side boundaries
- **Responsible AI:** ChatGPT
- **Affected Files:** `ar-stage-boundary.mjs`, `ar-harness.js`, `ar-desktop-preview.mjs`, `ar-walk-controller.mjs`, `ar-personality-controller.mjs`, `tests/stage-boundary.test.mjs`, collaboration docs.
- **Commit Reference:** Base 6a6d443.
- **Summary:** Keep the complete posed Vayn silhouette at least 24 CSS pixels from the left/right edges on compact screens. Limit outward stride with a closing footfall, preserve reverse movement, and keep all action/animation poses inside the rails using prepacked skin/morph support plus a full fur displacement allowance. Retain fixed full-screen environment, physical camera mode, desktop framing, and idle home; compact zoom is capped only to fit the maximum tested pose envelope. Automated decoded rig tests passed; physical-device verification pending.

## 2026-12-27 — Seated Vayn gaze
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-personality-controller.mjs`, `rebuild/app/ar/tests/desktop-keyboard.test.mjs`, collaboration docs.
- **Commit Reference:** Base 3669355.
- **Summary:** Extend the shared 20° front-only studio head aim to a settled manual seat for desktop mouse and mobile hold-drag/tilt. Preserve baked sitting/standing, manual head controls, automatic idle routines, body position, camera mode and side-boundary protection. Actual rig regression passed; device visual testing pending.

## 2026-12-27 — Square swatch selection on mobile
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-color-picker.module.css`, `rebuild/app/ar/tests/color-picker.test.mjs`, collaboration docs.
- **Commit Reference:** Base ae306a2.
- **Summary:** Attach selected and accessible focus rings to the square visual, independent of the taller touch hit area. White uses the same single square ring as every chromatic swatch; no additional inset outline. Preserve sliders, color logic, and picker layout. CSS regression passed; physical browser visual review pending.

## 2026-12-27 — Arrow/Page keyboard input and settings idle
- **Responsible AI:** ChatGPT
- **Affected Files:** `ar-desktop-input.mjs`, `ar-harness.js`, `ar-personality-controller.mjs`, keyboard/idle tests, collaboration docs.
- **Commit Reference:** Base b3bdaea.
- **Summary:** Arrow keys alias WASD, including simultaneous mixed holds and smooth release. Page Up/Down share the wheel's front-only guarded step, one pulse per press. Dedicated settings enter random idle two seconds after opening, retain five seconds between routines and normal 15 seconds after close. Blend out dances and allow finite actions/recovery to complete; editing settings does not cancel the idle. General action/dance HUD and existing mobile gestures are unchanged.

## 2026-12-27 — Full-height studio hero typography
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-desktop-preview.mjs`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base 9ac5442.
- **Summary:** Center the three-line uppercase Geist hero behind Vayn on all studio viewports, with a 16px line gap, responsive sizing and existing page gutters, and automatic black/white theme foreground. Make the studio canvas transparent over the themed DOM backdrop without changing the camera, model, contact shadows or lighting. Hero does not intercept input. Keep camera AR unaffected. All 18 local regression test files and CSS/JSX parsing passed; rendered viewport acceptance pending.

## 2026-12-27 — Edge-aligned Vayn hero
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-desktop-preview.mjs`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base 6e3f4d2.
- **Summary:** Distribute separate words on each of the three lines, left/right at a single independent 24px viewport inset (safe-area exception), using existing theme tokens. Retain previous top position and end the typography block 24px above the measured neutral launch-shadow upper bound projected by the studio camera. Keep a stable layout throughout character actions, including dark mode without visible shadows, and retain 16px row gap. Site padding, model, input and shadows are unchanged. Rendered visual review pending.

## 2026-12-27 — Oversized center hero word
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base 2eef368.
- **Summary:** Replace the first-row I’M with a single responsive center word spanning all three rows, aligned at the bottom and sized against the available center column width and height. Keep HELLO, NICE, MEET and VAYN, TO, YOU in their existing edge rows. Reuse 16px gaps between columns/rows and the independent 24px viewport insets, launch-shadow clearance, typography theme and non-interactive backdrop. Browser/physical-device visual acceptance pending.

## 2026-12-27 — Two-line Vayn hero
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-studio-hero.mjs`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base 4fa9ee4.
- **Summary:** Remove the oversized center word and three-row grid. Keep HELLO, I’M left-only; prioritize a continuous full-width VAYN NICE TO MEET YOU bottom line. Measure actual font widths on mount, font load and resize to fit the bottom with natural word spacing on ordinary viewports and justify on height-limited ones. Top line stays within 85% of content width, with a minimum 16px vertical gap. Keep launch-shadow reference, previous top, independent 24px padding and system theme; no changes to Vayn rendering or controls. Physical-device visual review pending.

## 2026-12-27 — Vayn signature and adaptive hero rows
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-harness.js`, `ar.module.css`, `ar-studio-hero.mjs`, `tests/studio-hero.test.mjs`, `rebuild/public/vayn/signature-asterisk.svg`, collaboration docs.
- **Commit Reference:** Base 8dcf5c5.
- **Summary:** Download the original Figma 64×64 signature (6302:202), using it unmodified as a cap-height mask tinted by the theme foreground in HELLO. Justify the top row's HELL-symbol-comma and I'M to opposite edges; keep the top unwrapped and switch the bottom from a single justified row to two rows on viewports ≤767px. Fit sizes using actual font widths, maintaining 16px minimum gaps, the independent 24px gutters and launch-shadow clearance. Camera, character and input code unchanged. Physical-device visual review pending.

## 2026-12-27 — Signature rendering follow-up
- **Responsible AI:** ChatGPT
- **Commit Reference:** Base 4a2dedd.
- **Summary:** Live desktop review found the signature mask blank while the original SVG was served correctly (HTTP 200, byte-for-byte match). Use that exact unmodified SVG as a cap-height image with theme-specific filter matching the #000000/#FAFAFA text tokens; retain layout and sizing.

## 2026-12-27 — Shift and device-shake gradient generation
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-desktop-input.mjs`, `ar-harness.js`, `ar-appearance.mjs`, `ar-touch-input.mjs`, keyboard/gradient/touch tests, collaboration docs.
- **Commit Reference:** Base f50ee16.
- **Summary:** Route Shift and debounced two-pulse device shakes to the same existing random gradient generator, with current appearance settings and active studio quality retained. Smoothly interpolate both shared color uniforms over 360ms, retargeting from the visible colors on rapid presses; manual picker remains immediate. Remove phone motion dance initiation and its obsolete automatic-dance state, leaving manual dance choices and motion permission/tilt intact. No Spotify integration yet. Physical device acceptance pending.

## 2026-12-27 — Difference-blended studio cursor
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-studio-cursor.mjs`, `ar-harness.js`, `ar.module.css`, `tests/desktop-pointer-target.test.mjs`, collaboration docs.
- **Commit Reference:** Base 5dc4153.
- **Summary:** Replace native cursor sprites with one pointer-transparent DOM circle, tracking raw pointer coordinates directly instead of the WebGL loop. Use Difference with the neutral white token on the open studio, solid foreground with no blending on Vayn and controls, including the future typebox selector. Scale 12px/24px/16px for environment/avatar/UI with a 160ms size-only transition. Preserve the existing posed hit sampling, all character actions, touch, and accessibility focus. All 18 regression files passed; browser/device visual acceptance pending.

## 2026-12-28 — Responsive Vayn hero hierarchy
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-studio-hero.mjs`, `ar.module.css`, `tests/studio-hero.test.mjs`, collaboration docs.
- **Commit Reference:** Base 1c9e018.
- **Summary:** Keep the measured HELL*, I'M line at least 25% larger than the lower text within the same width and height budgets. Constrain the lower type before the top to retain the hierarchy even on narrow and short screens, including the initial CSS fallback. Preserve minimum 16px row gaps, the 24px independent insets, responsive lower rows, signature and all character and cursor behavior. Physical-device review pending.

## 2026-12-28 — Navigation cursor Difference
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-studio-cursor.mjs`, `ar.module.css`, `tests/desktop-pointer-target.test.mjs`, collaboration docs.
- **Commit Reference:** Base 4d3c99f (rebased from be4cf79).
- **Summary:** Classify enabled clickable descendants of the shared main navigation on /ar before the solid UI exception. Use the neutral-white Difference-blended 16px circular cursor on logo, account, inventory and future navigation links/buttons, including nested icons and text; empty navigation space, outside CTA/settings, avatar, environment, keyboard/touch and pointer tracking remain unchanged.

## 2026-12-28 — Full-viewport center and bottom CTA
- **Responsible AI:** ChatGPT
- **Affected Files:** `rebuild/app/ar/ar-desktop-preview.mjs`, `ar-harness.js`, `ar.module.css`, `tests/studio-hero.test.mjs`, `tests/touch-studio.test.mjs`, collaboration docs.
- **Commit Reference:** Base 0f9940f.
- **Summary:** Remove the 96px mobile offset and center the unchanged camera framing and hero text block at the full viewport midpoint on all screens, preserving hierarchy, responsive wrapping, 16px gaps and 24px launch-shadow clearance where geometry permits. Replace the floating promo with a fixed full-width 64px brand-blue bottom link, left-aligned 16px copy without “AI”, exact typebox 16px arrow on the right, on-brand white ink and existing safe-area-aware 24px horizontal inset. Keep existing / destination, normal CTA cursor, hide when HUD/appearance panels are open to avoid blocking controls.

- **2026-12-29 | ChatGPT | AR hero typography:** Added the 4px responsive type scale, shared greeting/style sizing, word wrapping and hyphenation, right-aligned cap-height arrow, and preserved the previous measured bottom baseline and walk rail. 17 targeted tests pass.

- **2026-12-29 | ChatGPT | Vayn GET VAYN CTA:** Centered outline pill above studio icons, exact Figma Expand_right asset shown on hover/focus, stationary center, 40px height and 3px stroke. Existing main-site destination and control-panel guards retained; 18 regression tests passed.

- **2026-12-29 | ChatGPT | Vayn hero:** Restored plain YOU and removed the play/stop glyph, stale overlay bounds and overlap calculation. Music implementation retained for a future independent control. 22 targeted tests pass.

- **2026-12-29 | ChatGPT | GET VAYN:** Raised the CTA by 24px (48px above icon boxes), without changing the navigation or hero.

- **2026-12-29 | ChatGPT | Animated Vayn appearance:** Added user-supplied motion loop as a fourth random style, GPU atlas (120 frames, 3.6s), lazy texture load, rest-space pattern and independent two-color mapping. 21 targeted checks plus rig tests passed.
