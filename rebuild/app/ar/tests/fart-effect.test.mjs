import assert from "node:assert/strict";
import { test } from "node:test";
import { canTriggerFart, computeFartOrientation, createFartEffect, isDancing, FART_INTERVAL_SECONDS, FART_DURATION_SECONDS } from "../ar-fart-effect.mjs";

test("fart interval is 30 seconds and duration matches single GIF loop (0.96s)", () => {
  assert.equal(FART_INTERVAL_SECONDS, 30);
  assert.equal(FART_DURATION_SECONDS, 0.96);
});

test("canTriggerFart allows only standing (idle) and walking", () => {
  const base = { placed: true, settingsOpen: false, musicActive: false, knockedOut: false };
  assert.equal(canTriggerFart({ ...base, controller: { state: "idle", isPoking: false, idleAction: null } }), true);
  assert.equal(canTriggerFart({ ...base, controller: { state: "walking", isPoking: false, idleAction: null } }), true);
});

test("canTriggerFart blocks sitting, jumping, flips, dancing, idle motions, pokes, and falls", () => {
  const base = { placed: true, settingsOpen: false, musicActive: false, knockedOut: false };
  for (const state of ["seated", "standingUp", "performing", "turning", "lying", "idleGesture", "unplaced"]) {
    assert.equal(canTriggerFart({ ...base, controller: { state, isPoking: false, idleAction: null } }), false, `blocked state: ${state}`);
  }
  assert.equal(canTriggerFart({ ...base, controller: { state: "idle", isPoking: true, idleAction: null } }), false);
  assert.equal(canTriggerFart({ ...base, controller: { state: "idle", isPoking: false, idleAction: "waveOne" } }), false);
  assert.equal(canTriggerFart({ ...base, controller: { state: "idle", isPoking: false, idleAction: null, inIdleCycle: true } }), false);
  assert.equal(canTriggerFart({ ...base, musicActive: true, controller: { state: "idle", isPoking: false, idleAction: null } }), false);
  assert.equal(canTriggerFart({ ...base, knockedOut: true, controller: { state: "idle", isPoking: false, idleAction: null } }), false);
  assert.equal(canTriggerFart({ ...base, settingsOpen: true, controller: { state: "idle", isPoking: false, idleAction: null } }), false);
  assert.equal(canTriggerFart({ ...base, placed: false, controller: { state: "idle", isPoking: false, idleAction: null } }), false);
});

test("horizontal flip aligns left->right cloud away from Vayn's butt", () => {
  const camRight = { x: 1, y: 0, z: 0 };
  // Walking right: butt points left (-X) -> flip horizontally so cloud blows left
  const walkingRight = computeFartOrientation({ x: -1, y: 0, z: 0 }, camRight);
  assert.equal(walkingRight.side, true);
  assert.equal(walkingRight.flipX, true);
  // Walking left: butt points right (+X) -> unflipped so cloud blows right
  const walkingLeft = computeFartOrientation({ x: 1, y: 0, z: 0 }, camRight);
  assert.equal(walkingLeft.side, true);
  assert.equal(walkingLeft.flipX, false);
  // Facing front: butt points away (-Z) -> randomly peeks right (+1, unflipped) or left (-1, flipped)
  const facingFrontRight = computeFartOrientation({ x: 0, y: 0, z: -1 }, camRight, 1);
  assert.equal(facingFrontRight.side, false);
  assert.equal(facingFrontRight.flipX, false);
  const facingFrontLeft = computeFartOrientation({ x: 0, y: 0, z: -1 }, camRight, -1);
  assert.equal(facingFrontLeft.side, false);
  assert.equal(facingFrontLeft.flipX, true);
});

test("dancing resets the fart cooldown so he never farts right after a dance", () => {
  const effect = createFartEffect({ getElement: () => null });
  const headingObject = { getWorldQuaternion() {}, getWorldPosition() {} };
  const camera = { quaternion: {} };
  effect.update(25, { controller: { state: "idle", isPoking: false, idleAction: null }, headingObject, camera, placed: true });
  assert.equal(effect.cooldown, 25);
  assert.equal(isDancing({ controller: { state: "performing", activeName: "Dance_Shuffle" } }), true);
  effect.update(1, { controller: { state: "performing", activeName: "Dance_Shuffle", isPoking: false, idleAction: null }, headingObject, camera, placed: true });
  assert.equal(effect.cooldown, 0);
  effect.update(20, { controller: { state: "idle", isPoking: false, idleAction: null }, headingObject, camera, placed: true });
  assert.equal(effect.cooldown, 20);
  effect.update(1, { controller: { state: "idle", isPoking: false, idleAction: null }, headingObject, camera, placed: true, musicActive: true });
  assert.equal(effect.cooldown, 0);
  effect.dispose();
});
