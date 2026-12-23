import { boolean, customType, index, integer, pgTable, real, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { Role } from "../lib/roles";
import type { DeviceType } from "../lib/devices";

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => "bytea" });
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at("created_at").notNull().defaultNow();

export const teams = pgTable("teams", {
  id: serial().primaryKey(),
  name: text().notNull().unique(),
  description: text().notNull().default(""),
});

export const users = pgTable("users", {
  id: serial().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text().$type<Role>().notNull(),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  phone: text().notNull().default(""),
  active: boolean().notNull().default(true),
  /** Raised to sign the person out everywhere (password change, role change, deactivation). */
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: createdAt(),
});

export const labs = pgTable("labs", {
  id: serial().primaryKey(),
  name: text().notNull().unique(),
  description: text().notNull().default(""),
});

export const rooms = pgTable("rooms", {
  id: serial().primaryKey(),
  number: text().notNull().unique(),
  name: text().notNull(),
  type: text().notNull(),
  capacity: integer().notNull(),
  labId: integer("lab_id").references(() => labs.id, { onDelete: "set null" }),
  open: boolean().notNull().default(true),
  /** When on, the lab switches lights and air conditioning by occupancy and temperature. */
  autoMode: boolean("auto_mode").notNull().default(true),
  planX: real("plan_x"),
  planY: real("plan_y"),
  planW: real("plan_w"),
  planH: real("plan_h"),
});

export const roomRequests = pgTable("room_requests", {
  id: serial().primaryKey(),
  name: text().notNull(),
  type: text().notNull(),
  capacity: integer().notNull(),
  reason: text().notNull(),
  requesterId: integer("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text().$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  createdAt: createdAt(),
});

export const bookings = pgTable("bookings", {
  id: serial().primaryKey(),
  roomId: integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  purpose: text().notNull(),
  startsAt: at("starts_at").notNull(),
  endsAt: at("ends_at").notNull(),
  status: text().$type<"pending" | "approved" | "rejected" | "cancelled">().notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [index().on(t.roomId, t.startsAt)]);

export const files = pgTable("files", {
  id: serial().primaryKey(),
  name: text().notNull(),
  mime: text().notNull(),
  size: integer().notNull(),
  data: bytea().notNull(),
  uploaderId: integer("uploader_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
const fileId = () => integer("file_id").references(() => files.id, { onDelete: "set null" });

export const projects = pgTable("projects", {
  id: serial().primaryKey(),
  title: text().notNull(),
  summary: text().notNull(),
  status: text().$type<"active" | "paused" | "completed">().notNull().default("active"),
  progress: integer().notNull().default(0),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  labId: integer("lab_id").references(() => labs.id, { onDelete: "set null" }),
  leadId: integer("lead_id").references(() => users.id, { onDelete: "set null" }),
  dueOn: at("due_on"),
  createdAt: createdAt(),
});

export const proposals = pgTable("proposals", {
  id: serial().primaryKey(),
  title: text().notNull(),
  abstract: text().notNull(),
  authorId: integer("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  status: text().$type<"submitted" | "endorsed" | "approved" | "rejected">().notNull().default("submitted"),
  note: text().notNull().default(""),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  fileId: fileId(),
  createdAt: createdAt(),
});

export const products = pgTable("products", {
  id: serial().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  status: text().$type<"prototype" | "available" | "retired">().notNull().default("prototype"),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
  fileId: fileId(),
  createdAt: createdAt(),
});

export const posts = pgTable("posts", {
  id: serial().primaryKey(),
  kind: text().$type<"news" | "publication">().notNull(),
  title: text().notNull(),
  body: text().notNull(),
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  published: boolean().notNull().default(false),
  fileId: fileId(),
  createdAt: createdAt(),
});

export const reports = pgTable("reports", {
  id: serial().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  fileId: fileId(),
  createdAt: createdAt(),
});

export const constraints = pgTable("constraints", {
  id: serial().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
  dueOn: at("due_on"),
  active: boolean().notNull().default(true),
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  fileId: fileId(),
  createdAt: createdAt(),
});

export const notifications = pgTable("notifications", {
  id: serial().primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text().notNull(),
  href: text().notNull(),
  read: boolean().notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index().on(t.userId, t.read)]);

export const messages = pgTable("messages", {
  id: serial().primaryKey(),
  name: text().notNull(),
  email: text().notNull(),
  body: text().notNull(),
  handled: boolean().notNull().default(false),
  createdAt: createdAt(),
});

/** Lets someone without device control unlock one particular room. */
export const accessGrants = pgTable("access_grants", {
  id: serial().primaryKey(),
  roomId: integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex().on(t.roomId, t.userId)]);

export const auditLog = pgTable("audit_log", {
  id: serial().primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  event: text().notNull(),
  createdAt: createdAt(),
}, (t) => [index().on(t.createdAt)]);

/** A physical board (for example an ESP32) that reports readings for one room. */
export const boards = pgTable("boards", {
  id: serial().primaryKey(),
  name: text().notNull(),
  roomId: integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  keyHash: text("key_hash").notNull().unique(),
  lastSeen: at("last_seen"),
  createdAt: createdAt(),
});

export const devices = pgTable("devices", {
  id: serial().primaryKey(),
  roomId: integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  type: text().$type<DeviceType>().notNull(),
  /** Null means the device is simulated. */
  boardId: integer("board_id").references(() => boards.id, { onDelete: "set null" }),
  value: real().notNull().default(0),
  /** Target temperature, air conditioning only. */
  setpoint: real(),
  minOk: real("min_ok"),
  maxOk: real("max_ok"),
  faultUntil: at("fault_until"),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [uniqueIndex().on(t.roomId, t.type)]);

export const readings = pgTable("readings", {
  id: serial().primaryKey(),
  deviceId: integer("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
  value: real().notNull(),
  at: at("at").notNull().defaultNow(),
}, (t) => [index().on(t.deviceId, t.at)]);

export const alerts = pgTable("alerts", {
  id: serial().primaryKey(),
  deviceId: integer("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
  message: text().notNull(),
  openedAt: at("opened_at").notNull().defaultNow(),
  resolvedAt: at("resolved_at"),
  acknowledgedBy: integer("acknowledged_by").references(() => users.id, { onDelete: "set null" }),
}, (t) => [index().on(t.deviceId, t.resolvedAt)]);
