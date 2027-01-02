import test from "node:test";
import assert from "node:assert/strict";
import { AnimationClip, AnimationMixer, Group, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from "three";
import { createScenePlayer, createTurnPoseClip } from "./ar-scene-list.mjs";

test("scene turns blend and hold when idle only keys root translation", () => {
  const model = new Group();
  const root = new Group();
  root.name = "Root";
  model.add(root);
  const idle = new AnimationClip("Idle_Soft", 1, [
    new VectorKeyframeTrack("Root.position", [0, 1], [0, 0, 0, 0, 0, 0]),
  ]);
  const mixer = new AnimationMixer(model);
  const front = mixer.clipAction(createTurnPoseClip(idle, "Turn_Front", 0));
  const back = mixer.clipAction(createTurnPoseClip(idle, "Turn_Back", Math.PI));
  const forward = () => new Vector3(0, 0, 1).applyQuaternion(root.quaternion).z;
  front.play();
  mixer.update(0);
  for (const [from, to, expected] of [[front, back, -1], [back, front, 1]]) {
    to.reset().fadeIn(0.35).play();
    from.fadeOut(0.35);
    mixer.update(0.175);
    assert.ok(Math.abs(forward()) < 1e-5);
    mixer.update(0.2);
    assert.ok(Math.abs(forward() - expected) < 1e-5);
    mixer.update(3.5);
    assert.ok(Math.abs(forward() - expected) < 1e-5);
  }
  assert.equal(idle.tracks.length, 1);
});

test("an existing rotation track is reused without changing the source clip", () => {
  const idle = new AnimationClip("Idle", 1, [
    new QuaternionKeyframeTrack("Root.quaternion", [0], [0, 0, 0, 1]),
  ]);
  const back = createTurnPoseClip(idle, "Turn_Back", Math.PI);
  assert.equal(back.tracks.length, 1);
  assert.equal(back.tracks[0].values[1], 1);
  assert.deepEqual([...idle.tracks[0].values], [0, 0, 0, 1]);
});

test("turns take steps, hold their heading and honor the latest swipe", () => {
  const root = new Group();
  root.name = "Root";
  const mixer = new AnimationMixer(root);
  const clips = new Map();
  for (const [name, direction] of [["Turn_Left_Step", -1], ["Turn_Right_Step", 1]]) {
    const half = Math.SQRT1_2;
    clips.set(name, new AnimationClip(name, 1, [
      new QuaternionKeyframeTrack("Root.quaternion", [0, 1], [0, 0, 0, 1, 0, direction * half, 0, half]),
    ]));
  }
  clips.set("Idle_Soft", new AnimationClip("Idle_Soft", 1, []));
  clips.set("Dance", new AnimationClip("Dance", 1, []));
  const player = createScenePlayer(mixer, clips);
  const run = frames => {
    for (let i = 0; i < frames; i++) player.update(1 / 60);
  };
  const facing = (x, z) => {
    const dir = new Vector3(0, 0, 1).applyQuaternion(root.quaternion);
    assert.ok(dir.distanceTo(new Vector3(x, 0, z)) < 1e-5);
  };
  player.select("Turn_Back");
  run(41);
  facing(1, 0);
  run(300);
  facing(0, -1);
  player.select("Turn_Front");
  run(10);
  player.select("Turn_Back");
  run(120);
  facing(0, -1);
  player.select("Turn_Front");
  run(120);
  facing(0, 1);
  player.select("Turn_Left_Step");
  run(70);
  facing(-1, 0);
  player.select("Turn_Right_Step");
  run(120);
  facing(1, 0);
  player.select("Turn_Back");
  run(6);
  player.select("Dance");
  run(120);
  facing(0, 1);
  assert.equal(mixer.stats.actions.inUse, 1);
});
