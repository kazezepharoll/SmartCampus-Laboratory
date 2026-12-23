import type { DeviceType } from "./devices";

/** Lock: 1 = locked. Light and ac: 1 = on. */
export type RoomState = Record<DeviceType, number>;
export type RoomContext = {
  hour: number;
  weekday: number;
  capacity: number;
  booked: boolean;
  setpoint: number;
  autoMode: boolean;
  /** Server rooms keep cooling all the time and carry a constant load. */
  baseLoad: number;
  faults: Set<DeviceType>;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toward = (v: number, target: number, rate: number, minutes: number) => target + (v - target) * Math.exp(-rate * minutes);

export const outdoorTemperature = (hour: number) => 23 + 6 * Math.sin(((hour - 9) / 24) * 2 * Math.PI);

export function expectedPeople(ctx: Pick<RoomContext, "hour" | "weekday" | "capacity" | "booked">) {
  if (ctx.booked) return Math.round(ctx.capacity * 0.7);
  const open = ctx.weekday >= 1 && ctx.weekday <= 5 && ctx.hour >= 8 && ctx.hour < 18;
  return open ? Math.round(ctx.capacity * 0.2) : 0;
}

/** Automatic mode: lights follow people, cooling follows temperature. */
export function autoControl(s: RoomState, ctx: RoomContext): Pick<RoomState, "light" | "ac"> {
  const light = s.occupancy > 0 ? 1 : 0;
  const needsCooling = s.occupancy > 0 || ctx.baseLoad > 1000;
  const ac = !needsCooling ? 0 : s.temperature > ctx.setpoint + 1 ? 1 : s.temperature < ctx.setpoint - 0.5 ? 0 : s.ac;
  return { light, ac };
}

/** Moves one room forward. Actuators feed back into the sensors, so controls have visible effects. */
export function stepRoom(prev: RoomState, ctx: RoomContext, minutes: number, rand: () => number = Math.random): RoomState {
  const s = { ...prev };
  const noise = (size: number) => (rand() - 0.5) * 2 * size;

  const people = expectedPeople(ctx);
  if (rand() < 0.35 * minutes) s.occupancy += Math.sign(people - s.occupancy) * Math.ceil(rand() * 3);
  s.occupancy = clamp(Math.round(s.occupancy), 0, ctx.capacity);
  if (people === 0 && s.occupancy <= 2) s.occupancy = 0;

  if (ctx.autoMode) Object.assign(s, autoControl(s, ctx));

  const passive = outdoorTemperature(ctx.hour) + 1 + s.occupancy * 0.12 + ctx.baseLoad / 600;
  const cooling = s.ac === 1 && !ctx.faults.has("temperature");
  const target = ctx.faults.has("temperature") ? Math.max(passive + 14, 45) : cooling ? ctx.setpoint : passive;
  s.temperature = clamp(toward(s.temperature, target, cooling ? 0.09 : 0.05, minutes) + noise(0.12), 5, 60);

  s.humidity = clamp(toward(s.humidity, cooling ? 45 : 58, 0.04, minutes) + noise(0.5), 5, 98);
  const co2Target = 420 + s.occupancy * 24 + (ctx.faults.has("co2") ? 1500 : 0);
  s.co2 = Math.max(400, toward(s.co2, co2Target, 0.08, minutes) + noise(6));
  s.power = Math.max(0, ctx.baseLoad + s.light * 240 + (s.ac === 1 ? 1500 : 0) + s.occupancy * 85 + noise(15));
  return s;
}

export type Range = { min: number | null; max: number | null };
/** A small margin stops an alert from flickering when a value sits on the limit. */
export function breach(value: number, { min, max }: Range, alreadyOpen: boolean): "low" | "high" | null {
  const slack = alreadyOpen ? 0.03 : 0;
  if (max !== null && value > max * (1 - slack)) return "high";
  if (min !== null && value < min * (1 + slack)) return "low";
  return null;
}
