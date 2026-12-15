import test from "node:test";
import assert from "node:assert/strict";
import { clamp, formatWorldTime, MissionProgress, safeParseSave } from "../src/core.js";

test("clamp bounds values", () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-2, 0, 3), 0);
  assert.equal(clamp(2, 0, 3), 2);
});

test("world clock formats and wraps hours", () => {
  assert.equal(formatWorldTime(8), "08:00");
  assert.equal(formatWorldTime(25.5), "01:30");
  assert.equal(formatWorldTime(-1), "23:00");
});

test("mission requires valid definition", () => {
  assert.throws(() => new MissionProgress(null), TypeError);
  assert.throws(() => new MissionProgress({ id: "x", objectives: [] }), TypeError);
});

test("mission cannot complete before start or with unknown IDs", () => {
  const m = new MissionProgress({ id: "a", objectives: [{ id: "one" }] });
  assert.equal(m.complete("one"), false);
  m.start();
  assert.equal(m.complete("unknown"), false);
  assert.equal(m.complete("one"), true);
  assert.equal(m.complete("one"), false);
  assert.equal(m.isComplete, true);
});

test("mission serialization restores only known objectives", () => {
  const def = { id: "a", objectives: [{ id: "one" }, { id: "two" }] };
  const m = new MissionProgress(def);
  m.start();
  m.complete("one");
  const restored = new MissionProgress(def);
  assert.equal(restored.restore({ missionId: "a", started: true, completed: ["one", "fake"] }), true);
  assert.equal(restored.count, 1);
  assert.equal(restored.isObjectiveComplete("one"), true);
});

test("save parser rejects invalid, oversized and wrong-schema data", () => {
  assert.equal(safeParseSave("{"), null);
  assert.equal(safeParseSave("x".repeat(100001)), null);
  assert.equal(safeParseSave(JSON.stringify({ schemaVersion: 9, playerPosition: [0,0,0] })), null);
  assert.equal(safeParseSave(JSON.stringify({ schemaVersion: 1, playerPosition: [0,0,"bad"] })), null);
});

test("save parser accepts valid save", () => {
  const data = safeParseSave(JSON.stringify({ schemaVersion: 1, playerPosition: [1,2,3] }));
  assert.deepEqual(data.playerPosition, [1,2,3]);
});
