export const SENSORS = ["temperature", "humidity", "co2", "power", "occupancy"] as const;
export const ACTUATORS = ["light", "ac", "lock"] as const;
export type Sensor = (typeof SENSORS)[number];
export type Actuator = (typeof ACTUATORS)[number];
export type DeviceType = Sensor | Actuator;

export const deviceInfo: Record<DeviceType, { label: string; unit: string; digits: number; range: [number, number]; ok: [number | null, number | null] }> = {
  temperature: { label: "Temperature", unit: "°C", digits: 1, range: [-20, 80], ok: [16, 30] },
  humidity: { label: "Humidity", unit: "%", digits: 0, range: [0, 100], ok: [25, 75] },
  co2: { label: "CO₂", unit: "ppm", digits: 0, range: [0, 10000], ok: [null, 1200] },
  power: { label: "Power", unit: "W", digits: 0, range: [0, 50000], ok: [null, 8000] },
  occupancy: { label: "People", unit: "", digits: 0, range: [0, 1000], ok: [null, null] },
  light: { label: "Lights", unit: "", digits: 0, range: [0, 1], ok: [null, null] },
  ac: { label: "Air conditioning", unit: "", digits: 0, range: [0, 1], ok: [null, null] },
  lock: { label: "Door", unit: "", digits: 0, range: [0, 1], ok: [null, null] },
};
export const isSensor = (t: DeviceType): t is Sensor => (SENSORS as readonly string[]).includes(t);
export const fmtReading = (t: DeviceType, v: number) => `${v.toFixed(deviceInfo[t].digits)}${deviceInfo[t].unit ? (deviceInfo[t].unit === "ppm" || deviceInfo[t].unit === "W" ? " " : "") + deviceInfo[t].unit : ""}`;

/** A board that has said nothing for this long counts as offline. */
export const OFFLINE_AFTER_MS = 2 * 60_000;
