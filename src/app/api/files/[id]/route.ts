import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { currentUser } from "@/lib/auth";
import { canReadFile } from "@/lib/queries";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 || !(await canReadFile(id, await currentUser()))) return new Response("File not found", { status: 404 });
  const [file] = await (await getDb()).select().from(t.files).where(eq(t.files.id, id));
  if (!file) return new Response("File not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      // Always a download, so an uploaded file can never run as a page on this site.
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
