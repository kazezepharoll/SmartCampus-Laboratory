import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { addBoard, removeBoard, setLimits, testFault } from "@/actions/rooms";
import { ActionButton, ActionForm, Field } from "@/components/form";
import { photoFor } from "@/components/photo";
import { RoomHistory } from "@/components/history";
import { RoomLive } from "@/components/live-lab";
import { Expand, Page, Row, Rows, Section } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { deviceInfo, isSensor, SENSORS } from "@/lib/devices";
import { labSnapshot, roomHistory } from "@/lib/queries";
import { can } from "@/lib/roles";
import { fmtDateTime } from "@/lib/site";

export const metadata: Metadata = { title: "Room" };

export default async function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const user = await requireUser("lab.view");
  const roomId = Number((await params).roomId);
  const lab = await labSnapshot(user);
  const room = lab.rooms.find((r) => r.id === roomId);
  if (!room) notFound();
  const manage = can(user.role, "devices.manage");
  const db = await getDb();
  const [history, boards] = await Promise.all([roomHistory(roomId, 24), manage ? db.select().from(t.boards).where(eq(t.boards.roomId, roomId)) : []]);
  return (
    <Page photo={photoFor(`${room.name} ${room.type}`, room.id)} title={room.name} back={{ href: "/lab", label: "Live lab" }} intro={`${room.number}, ${room.type.toLowerCase()} for ${room.capacity} people${room.open ? "" : ". Closed for booking"}.`}>
      <RoomLive initial={lab} roomId={roomId} control={can(user.role, "devices.control")} />
      <Section title="History"><RoomHistory roomId={roomId} initial={history} limits={Object.fromEntries(room.devices.map((d) => [d.type, d.maxOk]))} /></Section>
      {manage && (
        <>
          <Section title="Alert limits">
            <Rows>
              {room.devices.filter((d) => isSensor(d.type) && d.type !== "occupancy").map((d) => (
                <Row key={d.id}>
                  <ActionForm action={setLimits} submit="Save limits" keep className="sm:grid-cols-[9rem_1fr_1fr_auto] sm:items-end">
                    <input type="hidden" name="deviceId" value={d.id} />
                    <p className="font-semibold sm:pb-2">{deviceInfo[d.type].label} ({deviceInfo[d.type].unit})</p>
                    <Field label="Lowest" name="minOk" type="number" step="any" defaultValue={d.minOk ?? ""} />
                    <Field label="Highest" name="maxOk" type="number" step="any" defaultValue={d.maxOk ?? ""} />
                  </ActionForm>
                </Row>
              ))}
            </Rows>
          </Section>
          <Section title="Test the alerts">
            <p className="mb-3 max-w-[68ch] text-soft">Pushes a simulated sensor past its limit for three minutes, so you can check that alerts and notifications reach people.</p>
            <div className="flex flex-wrap gap-3">
              <ActionButton action={testFault} values={{ roomId, type: "temperature" }} label="Test overheating" />
              <ActionButton action={testFault} values={{ roomId, type: "co2" }} label="Test poor air" />
            </div>
          </Section>
          <Section title="Hardware boards">
            <div className="grid gap-4">
              {boards.length > 0 && <Rows>{boards.map((b) => <Row key={b.id}><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{b.name}</p><p className="text-[15px] text-soft">{b.lastSeen ? `Last heard from ${fmtDateTime(b.lastSeen)}` : "Hasn't connected yet"}</p></div><ActionButton action={removeBoard} values={{ boardId: b.id }} label="Remove" className="btn-danger" confirm="Its key will stop working." /></div></Row>)}</Rows>}
              <Expand label="Register a board">
                <ActionForm action={addBoard} submit="Register board">
                  <input type="hidden" name="roomId" value={roomId} />
                  <Field label="Name" name="name" placeholder="ESP32 by the window" maxLength={60} required />
                  <fieldset><legend className="mb-1.5 text-[15px] font-medium">Sensors it reports</legend><div className="flex flex-wrap gap-x-5 gap-y-1">{SENSORS.map((s) => <label key={s} className="flex min-h-9 items-center gap-2"><input type="checkbox" name="sensors" value={s} className="size-5 accent-[var(--action)]" />{deviceInfo[s].label}</label>)}</div></fieldset>
                  <p className="text-[15px] text-soft">These sensors stop being simulated as soon as you register the board.</p>
                </ActionForm>
              </Expand>
            </div>
          </Section>
        </>
      )}
    </Page>
  );
}
