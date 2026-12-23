import { test } from "node:test";
import assert from "node:assert/strict";
import { breach, stepRoom, type RoomContext, type RoomState } from "../src/lib/simulation";
import { layoutPlan } from "../src/lib/rooms";
import type { DeviceType } from "../src/lib/devices";

const start: RoomState = { temperature: 27, humidity: 50, co2: 450, power: 0, occupancy: 0, light: 0, ac: 0, lock: 1 };
const context = (over: Partial<RoomContext> = {}): RoomContext => ({ hour: 14, weekday: 2, capacity: 20, booked: false, setpoint: 22, autoMode: false, baseLoad: 90, faults: new Set<DeviceType>(), ...over });
const steady = () => 0.5; // no noise
const after = (state: RoomState, ctx: RoomContext, minutes: number) => { let s = state; for (let i = 0; i < minutes; i++) s = stepRoom(s, ctx, 1, steady); return s; };

test("cooling brings a room to its target", () => {
  assert.ok(Math.abs(after({ ...start, ac: 1 }, context(), 90).temperature - 22) < 0.3);
});

test("a cooling fault overheats the room past the default limit", () => {
  assert.ok(after({ ...start, ac: 1 }, context({ faults: new Set<DeviceType>(["temperature"]) }), 30).temperature > 30);
});

test("an overheating test passes the limit within two minutes, even on a cool night", () => {
  // Two minutes of real time is 24 steps.
  assert.ok(after({ ...start, temperature: 18 }, context({ hour: 3, faults: new Set<DeviceType>(["temperature"]) }), 24).temperature > 30);
});

test("automatic mode turns everything off in an empty room at night", () => {
  const s = after({ ...start, light: 1, ac: 1 }, context({ hour: 23, autoMode: true }), 5);
  assert.deepEqual([s.light, s.ac], [0, 0]);
});

test("manual mode leaves switches alone", () => {
  assert.equal(after({ ...start, light: 1 }, context({ hour: 23 }), 5).light, 1);
});

test("alerts have a margin before they clear", () => {
  const range = { min: null, max: 30 };
  assert.equal(breach(30.5, range, false), "high");
  assert.equal(breach(29.8, range, false), null);
  assert.equal(breach(29.8, range, true), "high");
  assert.equal(breach(28, range, true), null);
});

test("rooms without a position are placed below the plan without overlap", () => {
  const none = { planX: null, planY: null, planW: null, planH: null };
  const { placed, height } = layoutPlan([{ planX: 0, planY: 0, planW: 40, planH: 28 }, none, none, none, none]);
  assert.equal(new Set(placed.map((r) => `${r.box.x},${r.box.y}`)).size, 5);
  assert.ok(placed.every((r) => r.box.y + r.box.h <= height));
});
