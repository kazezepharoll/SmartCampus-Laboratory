import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import type { DB } from "./index";
import * as t from "./schema";
import { ACTUATORS, SENSORS, deviceInfo, type DeviceType } from "../lib/devices";
import { stepRoom, type RoomState } from "../lib/simulation";
import { baseLoadFor } from "../lib/rooms";
import { campusClock } from "../lib/site";
import type { Role } from "../lib/roles";

export const DEV_DEMO_PASSWORD = "campus-demo";

/** Fills an empty database. Existing data is never touched. */
export async function seedIfEmpty(db: DB) {
  const [{ n }] = await db.select({ n: count() }).from(t.users);
  if (n > 0) return;
  const production = process.env.NODE_ENV === "production";
  const { ADMIN_EMAIL, ADMIN_PASSWORD, SEED_DEMO, DEMO_PASSWORD } = process.env;

  if (!production || SEED_DEMO === "true") {
    const password = DEMO_PASSWORD || (production ? "" : DEV_DEMO_PASSWORD);
    if (!password) throw new Error("SEED_DEMO=true needs a DEMO_PASSWORD in production.");
    await seedDemo(db, password);
  }
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
    await db.insert(t.users).values({ name: "Administrator", email: ADMIN_EMAIL.toLowerCase(), role: "administrator", passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) }).onConflictDoNothing();
  } else if (production && SEED_DEMO !== "true") {
    console.warn("The database has no users. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.");
  }
}

export async function addDevices(db: DB, roomId: number, state?: Partial<RoomState>) {
  const start: RoomState = { temperature: 25, humidity: 52, co2: 430, power: 60, occupancy: 0, light: 0, ac: 0, lock: 1, ...state };
  return db.insert(t.devices).values(
    [...SENSORS, ...ACTUATORS].map((type: DeviceType) => ({
      roomId, type, value: start[type], setpoint: type === "ac" ? 24 : null, minOk: deviceInfo[type].ok[0], maxOk: deviceInfo[type].ok[1],
    })),
  ).returning();
}

async function seedDemo(db: DB, password: string) {
  const hash = await bcrypt.hash(password, 10);
  const day = 86400_000;
  const now = Date.now();
  const on = (days: number) => new Date(now + days * day);

  const [iot, software, energy] = await db.insert(t.teams).values([
    { name: "Connected Systems", description: "Sensors, networks and embedded devices for campus buildings." },
    { name: "Software and Security", description: "Secure software engineering and applied security research." },
    { name: "Energy and Environment", description: "Power monitoring, solar and indoor air quality." },
  ]).returning();

  const person = (name: string, email: string, role: Role, teamId: number | null = null) => ({ name, email: `${email}@demo.smartcampus.example`, role, teamId, passwordHash: hash });
  const people = await db.insert(t.users).values([
    person("Demo Administrator", "admin", "administrator"),
    person("Demo Director", "director", "director"),
    person("Demo Vice Rector", "vicerector", "vice_rector"),
    person("Demo Team Manager", "manager", "team_manager", iot.id),
    person("Demo Resource Manager", "resources", "resource_manager"),
    person("Demo Researcher", "researcher", "researcher", iot.id),
    person("Demo Ministerial Agent", "ministry", "ministerial_agent"),
    person("Demo Security Lead", "security", "team_manager", software.id),
    person("Demo Student Researcher", "student", "researcher", energy.id),
  ]).returning();
  const by = Object.fromEntries(people.map((p) => [p.email.split("@")[0], p.id]));

  const [net, comp, elec, res] = await db.insert(t.labs).values([
    { name: "Networking and IoT", description: "Build and test connected devices, from a single sensor to a building network." },
    { name: "Computing", description: "Workstations for programming, data analysis and taught practicals." },
    { name: "Electronics", description: "Benches, soldering stations and test equipment for hardware projects." },
    { name: "Research", description: "Quiet space for project teams, supervision and seminars." },
  ]).returning();

  const rooms = await db.insert(t.rooms).values([
    { number: "L101", name: "IoT Lab", type: "Laboratory", capacity: 24, labId: net.id, planX: 0, planY: 0, planW: 44, planH: 28 },
    { number: "L102", name: "Computer Lab", type: "Laboratory", capacity: 40, labId: comp.id, planX: 44, planY: 0, planW: 42, planH: 28 },
    { number: "L103", name: "Server Room", type: "Server room", capacity: 4, labId: net.id, planX: 86, planY: 0, planW: 34, planH: 28 },
    { number: "L104", name: "Electronics Workshop", type: "Workshop", capacity: 16, labId: elec.id, planX: 0, planY: 38, planW: 40, planH: 28 },
    { number: "L105", name: "Research Studio", type: "Office", capacity: 12, labId: res.id, planX: 40, planY: 38, planW: 38, planH: 28 },
    { number: "L106", name: "Seminar Room", type: "Seminar room", capacity: 30, labId: res.id, planX: 78, planY: 38, planW: 42, planH: 28 },
  ]).returning();

  // Twenty-four hours of history, produced by the same model that runs live.
  const stepMin = 10;
  for (const room of rooms) {
    let state: RoomState = { temperature: 25, humidity: 52, co2: 430, power: 60, occupancy: 0, light: 0, ac: 0, lock: 1 };
    const history: { at: Date; state: RoomState }[] = [];
    for (let m = 24 * 60; m > 0; m -= stepMin) {
      const at = new Date(now - m * 60_000);
      for (let i = 0; i < stepMin; i++) {
        state = stepRoom(state, { ...campusClock(at), capacity: room.capacity, booked: false, setpoint: 24, autoMode: true, baseLoad: baseLoadFor(room.type), faults: new Set() }, 1);
      }
      history.push({ at, state });
    }
    const devices = await addDevices(db, room.id, { ...state, lock: 1 });
    if (room.type === "Server room") {
      await db.insert(t.accessGrants).values({ roomId: room.id, userId: by.security });
    }
    const rows = devices.filter((d) => (SENSORS as readonly string[]).includes(d.type)).flatMap((d) => history.map((h) => ({ deviceId: d.id, value: h.state[d.type], at: h.at })));
    await db.insert(t.readings).values(rows);
  }

  const [air, energyProject] = await db.insert(t.projects).values([
    { title: "Classroom air quality monitor", summary: "Low-cost CO₂ sensing to show when a teaching room needs fresh air.", teamId: iot.id, labId: net.id, leadId: by.researcher, progress: 45, dueOn: on(90) },
    { title: "Lab energy baseline", summary: "Measure how much power each room draws when nobody is there, then cut it.", teamId: energy.id, labId: elec.id, leadId: by.student, progress: 20, dueOn: on(150) },
    { title: "Secure firmware updates", summary: "Signed over-the-air updates for the boards installed in the labs.", teamId: software.id, labId: comp.id, leadId: by.security, progress: 70, dueOn: on(45) },
  ]).returning();

  await db.insert(t.proposals).values([
    { title: "Door sensors for after-hours safety", abstract: "Detect doors left unlocked at night and tell the duty manager within a minute.", authorId: by.researcher, teamId: iot.id },
    { title: "Solar backup for the server room", abstract: "Size a battery and panel system that carries the server room through a four-hour outage.", authorId: by.researcher, teamId: iot.id, status: "endorsed", note: "Good fit with the energy work. Ready for the director." },
  ]);
  await db.insert(t.products).values([
    { name: "Air quality node v1", description: "Wall-mounted CO₂, temperature and humidity sensor.", status: "prototype", projectId: air.id, ownerId: by.researcher },
    { name: "Plug-load meter", description: "Clip-on current sensor for a single workbench.", status: "available", projectId: energyProject.id, ownerId: by.student },
  ]);
  await db.insert(t.posts).values([
    { kind: "news", title: "The lab is online", body: "Every room now reports its temperature, air quality and power use. Sign in to see the live plan and book a room.", authorId: by.director, published: true },
    { kind: "publication", title: "Measuring empty-room energy use", body: "Method note from the Energy and Environment team on separating standby load from occupied load.", authorId: by.vicerector, published: false },
  ]);
  await db.insert(t.reports).values({ title: "Air quality monitor: month one", body: "Two nodes installed. Readings agree with the reference meter to within 40 ppm. Next step is a longer battery test.", authorId: by.researcher, teamId: iot.id, projectId: air.id });
  await db.insert(t.constraints).values({ title: "Quarterly equipment inventory", body: "Each lab must submit an up-to-date equipment list every quarter.", authorId: by.ministry, dueOn: on(30) });

  const tomorrow = new Date(now + day);
  tomorrow.setUTCHours(8, 0, 0, 0);
  await db.insert(t.bookings).values([
    { roomId: rooms[0].id, userId: by.researcher, purpose: "Sensor calibration", startsAt: tomorrow, endsAt: new Date(tomorrow.getTime() + 2 * 3600_000), status: "approved" },
    { roomId: rooms[5].id, userId: by.student, purpose: "Project presentation", startsAt: new Date(tomorrow.getTime() + 3 * 3600_000), endsAt: new Date(tomorrow.getTime() + 5 * 3600_000) },
  ]);
}
