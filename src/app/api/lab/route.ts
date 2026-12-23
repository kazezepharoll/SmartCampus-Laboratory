import { currentUser } from "@/lib/auth";
import { labSnapshot } from "@/lib/queries";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  return Response.json(await labSnapshot(user), { headers: { "Cache-Control": "no-store" } });
}
