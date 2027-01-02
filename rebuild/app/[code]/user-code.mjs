// Placeholder 6-character uppercase code for the signed-in studio route.
// Replace with server-generated per-user codes once auth/Stripe are connected.
export const PREVIEW_USER_CODE = "A7K9M2";

export const USER_CODE_PATTERN = /^[A-Z0-9]{6}$/;

export function isValidUserCode(code) {
  return typeof code === "string" && USER_CODE_PATTERN.test(code);
}
