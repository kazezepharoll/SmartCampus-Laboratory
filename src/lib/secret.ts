import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

export function sessionSecret(): Uint8Array {
  const value = process.env.SESSION_SECRET;
  if (value) {
    if (value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
    return new TextEncoder().encode(value);
  }
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production.");
  const file = path.join(process.cwd(), ".data", "session-secret");
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, randomBytes(48).toString("base64"), { mode: 0o600 });
  }
  return new TextEncoder().encode(fs.readFileSync(file, "utf8"));
}
