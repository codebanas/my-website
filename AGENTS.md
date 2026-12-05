# Project preferences

- After completing and verifying changes in this repository, commit and push them to the current branch's configured upstream. The user has requested this as the default; do not ask for confirmation again unless the user explicitly changes this instruction or an action requires separate approval.
- Use the website's default font family for text implemented from Figma, even when the design specifies a different font, unless the user requests a font override.
- Use `#EADB99` for error, warning, and informational feedback. Reuse the `--color-feedback` token in the rebuild app. Keep activity labels such as `Typing...` in their original text color.
- Clear stale form feedback on edit. Validate edited fields on blur and show a field-specific error 8 px below its field.
- For important informational text, reuse the `importantText` style in `rebuild/app/command.module.css` for the key phrase. Use the project font, bold 14px text in `#6B83E1` and a background using the type box submit blue (`--command-blue`, currently `#2848C4`) at 20% opacity with 8px corners and 4px vertical / 8px horizontal padding. Keep the supporting explanation in regular text next to the highlighted phrase.
- For any CLI flow that must be finished before switching commands, set `requiresCompletion: true` on its command definition and wire its completion callback to mark the result finished. Reuse the shared `/y` and `/n` confirmation dialog and its scroll positioning above the command box.
- On screens 640px wide or narrower, hide scrollbar indicators across all pages and scrollable components, including nested scroll areas. Keep scrolling enabled and use the existing mobile breakpoint in `rebuild/app/globals.css`.
- Use `var(--text-size-32)` for the 32px typography size on current and future screens. The shared token becomes 28px at viewport widths of 640px or less.
- For future CLI results, type out all displayed text in reading order using `useTypedLength`, including slash labels, headings, instructions, field labels and placeholders, and action labels. Reveal controls when their text is complete and respect reduced motion.
- For unsuccessful outcome highlights, use `#F9868D` at full opacity for the text and `rgb(249 134 141 / 20%)` for the background. Reuse the existing highlight typography, padding, and corner radius. Use real outcome copy in the badge.
- CLI input fields should be focusable and editable as soon as their labels and placeholders finish typing. Disable them only for an explicit read-only state or while an action is submitting. Preview card fields are for test data and must never transmit or persist the values.
- In every future CLI workflow, include ASCII and other text-based artwork in the same `useTypedLength` reveal sequence as the command copy. Reveal artwork character by character in display order, reserve its layout space, and honor reduced motion.
- For every CLI workflow, recognize repeated submissions of the active command by canonical name and shortcut. Preserve the active result and show a separate typed notice beneath it, with 24px spacing.
- For copyable CLI highlights, keep copy confirmation in the existing icon and screen-reader status. Do not show a separate visible copy-success message or badge.
- Add a visible success message or badge only when the user explicitly requests it for that specific location or flow.
