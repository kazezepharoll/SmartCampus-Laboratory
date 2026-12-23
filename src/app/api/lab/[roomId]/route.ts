import type { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { roomHistory } from "@/lib/queries";

export async function GET(request: NextRequest, { params }: { params: Promise<{ roomId: string }> }) {
  if (!(await currentUser())) return Response.json({ error: "Sign in first." }, { status: 401 });
  const roomId = Number((await params).roomId);
  const hours = Number(request.nextUrl.searchParams.get("hours") ?? 24);
  if (!Number.isInteger(roomId) || ![1, 6, 24, 168].includes(hours)) return Response.json({ error: "Unknown room or time range." }, { status: 400 });
  return Response.json(await roomHistory(roomId, hours), { headers: { "Cache-Control": "no-store" } });
}
