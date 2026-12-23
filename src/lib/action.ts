import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getDb, schema as t, type DB } from "@/db";
import { currentUser, type CurrentUser } from "./auth";
import { can, type Capability } from "./roles";
import { site } from "./site";

export type Result = { ok?: string; error?: string; secret?: string };

/** Throw this inside an action to show the message to the person. */
export class Problem extends Error {}

/** Every signed-in action passes through here: session, permission, input checks, then the work. */
export async function run<S extends z.ZodType>(cap: Capability | null, schema: S, form: FormData, work: (ctx: { db: DB; user: CurrentUser; input: z.infer<S> }) => Promise<Result | string>): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: "Your session has ended. Sign in again." };
  if (cap && !can(user.role, cap)) return { error: "Your role doesn't allow this." };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const result = await work({ db: await getDb(), user, input: parsed.data });
    revalidatePath("/", "layout");
    return typeof result === "string" ? { ok: result } : result;
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { error: error.message };
    console.error("Action failed", error);
    return { error: "That didn't save because of a server problem. Try again." };
  }
}

const label = (name: string) => `Enter ${name}.`;
export const text = (name: string, max = 160) => z.string({ error: label(name) }).trim().min(1, label(name)).max(max, `Keep ${name} under ${max} characters.`);
export const id = z.coerce.number({ error: "Something is missing. Reload the page and try again." }).int().positive();
export const optionalId = z.union([z.literal("").transform(() => null), id]).nullish().transform((v) => v ?? null);
export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
export const password = z.string({ error: "Enter a password." }).min(10, "Use at least 10 characters for the password.").max(72, "Use at most 72 characters for the password.");
export const optionalDate = z.string().optional().transform((v, ctx) => {
  if (!v) return null;
  const date = new Date(`${v}T12:00:00${site.utcOffset}`);
  if (Number.isNaN(date.getTime())) { ctx.addIssue("Enter a valid date."); return z.NEVER; }
  return date;
});
export const localDateTime = z.string({ error: "Choose a date and time." }).transform((v, ctx) => {
  const date = new Date(`${v}:00${site.utcOffset}`);
  if (Number.isNaN(date.getTime())) { ctx.addIssue("Choose a date and time."); return z.NEVER; }
  return date;
});

const TYPES: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", txt: "text/plain", csv: "text/csv", zip: "application/zip",
};
export const attachment = z.any().optional();

export async function saveFile(db: DB, upload: unknown, uploaderId: number): Promise<number | null> {
  if (!(upload instanceof File) || upload.size === 0) return null;
  if (upload.size > 4 * 1024 * 1024) throw new Problem("Attach a file smaller than 4 MB.");
  const name = upload.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(-120);
  const mime = TYPES[name.split(".").pop()!.toLowerCase()];
  if (!mime) throw new Problem("Attach a PDF, Office file, image, text, CSV or ZIP file.");
  const [file] = await db.insert(t.files).values({ name, mime, size: upload.size, data: new Uint8Array(await upload.arrayBuffer()), uploaderId }).returning({ id: t.files.id });
  return file.id;
}
