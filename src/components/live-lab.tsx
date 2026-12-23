"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { acknowledgeAlert, setAutoMode, setSetpoint, switchDevice } from "@/actions/rooms";
import { deviceInfo, fmtReading, isSensor, type DeviceType } from "@/lib/devices";
import type { LabRoom, LabSnapshot } from "@/lib/queries";
import { fmtTime } from "@/lib/site";
import { FloorPlan } from "./floor-plan";
import { ActionButton, ActionForm, Field } from "./form";
import { Empty, Row, Rows, Sheet, Table, Tag } from "./ui";

const value = (room: LabRoom, type: DeviceType) => room.devices.find((d) => d.type === type)?.value ?? 0;

/** Starts from the server's data and refreshes it every five seconds while the tab is visible. */
function useLab(initial: LabSnapshot) {
  const router = useRouter();
  const [polled, setPolled] = useState<LabSnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/lab");
        if (response.status === 401) { router.push("/login"); return; }
        if (!response.ok) throw new Error();
        setPolled(await response.json());
        setFailed(false);
      } catch { setFailed(true); }
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  // After an action the server sends newer data than the last poll, so the later one wins.
  return { lab: polled && polled.at > initial.at ? polled : initial, failed };
}

const Freshness = ({ at, failed }: { at: string; failed: boolean }) => (
  <p className={`text-sm ${failed ? "font-semibold text-alarm" : "text-soft"}`} suppressHydrationWarning>{failed ? `Connection lost. Showing readings from ${fmtTime(at)}.` : `Updated ${fmtTime(at)}. Refreshes every 5 seconds.`}</p>
);

function AlertRows({ rooms, control }: { rooms: LabRoom[]; control: boolean }) {
  return (
    <Rows>
      {rooms.flatMap((r) => r.alerts.map((a) => (
        <Row key={a.id}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <TriangleAlert size={20} className="shrink-0 text-alarm" aria-hidden />
            <p className="min-w-0 flex-1 basis-60"><Link href={`/lab/${r.id}`} className="link">{r.name}</Link>: {a.message}. <span className="text-soft">Since {fmtTime(a.openedAt)}.</span></p>
            {a.acknowledged ? <Tag>Acknowledged</Tag> : control ? <ActionButton action={acknowledgeAlert} values={{ alertId: a.id }} label="Acknowledge" /> : null}
          </div>
        </Row>
      )))}
    </Rows>
  );
}

export function LabOverview({ initial, control, planOnly = false }: { initial: LabSnapshot; control: boolean; planOnly?: boolean }) {
  const { lab, failed } = useLab(initial);
  const alerting = lab.rooms.filter((r) => r.alerts.length);
  if (!lab.rooms.length) return <Empty>No rooms yet. An administrator can add the first one under Rooms.</Empty>;
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <FloorPlan width={lab.width} height={lab.height} rooms={lab.rooms.map((r) => ({ id: r.id, number: r.number, name: r.name, box: r.box, closed: !r.open, lit: value(r, "light") === 1, locked: value(r, "lock") === 1, temperature: value(r, "temperature"), people: value(r, "occupancy"), alert: r.alerts.length > 0 }))} />
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1"><p className="text-sm text-soft">Yellow rooms have their lights on. An open door is unlocked.</p><Freshness at={lab.at} failed={failed} /></div>
      </div>
      {alerting.length > 0 && <section><h2 className="mb-3 text-lg">Open alerts</h2><AlertRows rooms={alerting} control={control} /></section>}
      {!planOnly && (
        <section>
          <h2 className="mb-3 text-lg">All readings</h2>
          <Table head={["Room", "Temperature", "Humidity", "CO₂", "Power", "People", "Source"]}>
            {lab.rooms.map((r) => (
              <tr key={r.id}>
                <td><Link className="link" href={`/lab/${r.id}`}>{r.name}</Link> <span className="text-soft">{r.number}</span></td>
                {(["temperature", "humidity", "co2", "power", "occupancy"] as const).map((type) => {
                  const d = r.devices.find((x) => x.type === type);
                  const bad = r.alerts.some((a) => a.type === type);
                  return <td key={type} className={`tabular-nums ${bad ? "font-bold text-alarm" : ""}`}>{!d ? "No sensor" : d.offline ? "Offline" : fmtReading(type, d.value)}</td>;
                })}
                <td>{r.devices.some((d) => !d.simulated) ? "Board" : "Simulated"}</td>
              </tr>
            ))}
          </Table>
        </section>
      )}
    </div>
  );
}

const states: Record<string, [string, string, string, string]> = {
  // [state when 0, state when 1, button when 0, button when 1]
  light: ["Off", "On", "Turn on", "Turn off"],
  ac: ["Off", "Cooling", "Turn on", "Turn off"],
  lock: ["Unlocked", "Locked", "Lock", "Unlock"],
};

export function RoomLive({ initial, roomId, control }: { initial: LabSnapshot; roomId: number; control: boolean }) {
  const { lab, failed } = useLab(initial);
  const room = lab.rooms.find((r) => r.id === roomId);
  if (!room) return <Empty>This room was removed.</Empty>;
  const ac = room.devices.find((d) => d.type === "ac");
  return (
    <div className="grid gap-6">
      {room.alerts.length > 0 && <AlertRows rooms={[room]} control={control} />}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Sheet className="grid content-start">
          <dl className="grid grid-cols-2 sm:grid-cols-3">
            {room.devices.filter((d) => isSensor(d.type)).map((d) => {
              const bad = room.alerts.some((a) => a.type === d.type);
              return (
                <div key={d.id} className="border-b border-line p-4">
                  <dt className="text-sm text-soft">{deviceInfo[d.type].label}</dt>
                  <dd className={`mt-1 text-2xl font-semibold tabular-nums ${bad ? "text-alarm" : ""}`}>{d.offline ? "Offline" : fmtReading(d.type, d.value)}</dd>
                  <dd className="mt-1 text-sm text-soft">{d.simulated ? "Simulated" : "From board"}</dd>
                </div>
              );
            })}
          </dl>
          <div className="px-4 py-3"><Freshness at={lab.at} failed={failed} /></div>
        </Sheet>
        <Sheet className="divide-y divide-line">
          {room.devices.filter((d) => !isSensor(d.type)).map((d) => {
            const allowed = control || (d.type === "lock" && room.mayUnlock);
            const [off, on, turnOn, turnOff] = states[d.type];
            return (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div><p className="font-semibold">{deviceInfo[d.type].label}</p><p className="text-sm text-soft">{d.value ? on : off}</p></div>
                {allowed && <ActionButton key={d.value} action={switchDevice} values={{ deviceId: d.id, value: d.value ? 0 : 1 }} label={d.value ? turnOff : turnOn} />}
              </div>
            );
          })}
          <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div className="min-w-0 flex-1 basis-48"><p className="font-semibold">Automatic control</p><p className="text-sm text-soft">{room.autoMode ? "On. Lights follow people and cooling follows temperature. Using a switch turns this off." : "Off. Lights and cooling stay as you set them."}</p></div>
            {control && <ActionButton action={setAutoMode} values={{ roomId: room.id, on: String(!room.autoMode) }} label={room.autoMode ? "Turn off" : "Turn on"} />}
          </div>
          {control && ac && (
            <div className="p-4"><ActionForm action={setSetpoint} submit="Set target" keep><input type="hidden" name="deviceId" value={ac.id} /><Field label="Cooling target (°C)" name="setpoint" type="number" min={16} max={30} step={0.5} defaultValue={ac.setpoint ?? 24} required /></ActionForm></div>
          )}
        </Sheet>
      </div>
    </div>
  );
}
