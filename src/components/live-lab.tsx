"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DoorClosed, DoorOpen, Droplets, Lightbulb, Snowflake, Sparkles, Thermometer, TriangleAlert, Users, Wind, Zap } from "lucide-react";
import { acknowledgeAlert, setAutoMode, setSetpoint, switchDevice } from "@/actions/rooms";
import { deviceInfo, fmtReading, type DeviceType } from "@/lib/devices";
import type { LabRoom, LabSnapshot } from "@/lib/queries";
import { fmtTime } from "@/lib/site";
import { FloorPlan } from "./floor-plan";
import { ActionButton, ActionForm, Field } from "./form";
import { Empty, Section, Sheet, Table, Tag, Tile } from "./ui";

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
    <ul className="grid gap-3">
      {rooms.flatMap((r) => r.alerts.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl bg-danger px-5 py-4">
          <TriangleAlert size={22} className="shrink-0 text-alarm" aria-hidden />
          <p className="min-w-0 flex-1 basis-60"><Link href={`/lab/${r.id}`} className="font-semibold underline underline-offset-3">{r.name}</Link>: {a.message}. Since {fmtTime(a.openedAt)}.</p>
          {a.acknowledged ? <Tag>Acknowledged</Tag> : control ? <ActionButton action={acknowledgeAlert} values={{ alertId: a.id }} label="Acknowledge" className="btn-quiet !bg-panel" /> : null}
        </li>
      )))}
    </ul>
  );
}

/** The whole lab in four numbers. */
function Summary({ rooms }: { rooms: LabRoom[] }) {
  const live = (type: DeviceType) => rooms.flatMap((r) => r.devices.filter((d) => d.type === type && !d.offline).map((d) => ({ room: r, value: d.value })));
  const temps = live("temperature"), air = live("co2"), power = live("power"), people = live("occupancy");
  const worst = air.reduce<(typeof air)[number] | null>((m, x) => (!m || x.value > m.value ? x : m), null);
  const total = (list: { value: number }[]) => list.reduce((n, x) => n + x.value, 0);
  const hottest = rooms.find((r) => r.alerts.some((a) => a.type === "temperature")), stale = rooms.some((r) => r.alerts.some((a) => a.type === "co2"));
  const lit = rooms.filter((r) => value(r, "light") === 1).length;
  const watts = total(power);
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Tile tint={hottest ? "alarm" : "warm"} icon={<Thermometer size={22} />} label="Temperature" value={temps.length ? `${(total(temps) / temps.length).toFixed(1)}°` : "None"} note={hottest ? `Average. ${hottest.name} is at ${value(hottest, "temperature").toFixed(1)}°` : "Average of all rooms"} />
      <Tile tint={stale ? "alarm" : "air"} icon={<Wind size={22} />} label="CO₂" value={worst ? `${Math.round(worst.value)}` : "None"} note={worst ? `ppm at most, in ${worst.room.name}` : "No sensors"} />
      <Tile tint="power" icon={<Zap size={22} />} label="Power" value={watts >= 1000 ? `${(watts / 1000).toFixed(1)} kW` : `${Math.round(watts)} W`} note={lit === 0 ? "All lights off" : `Lights on in ${lit} ${lit === 1 ? "room" : "rooms"}`} />
      <Tile tint="people" icon={<Users size={22} />} label="People" value={String(Math.round(total(people)))} note={`In ${people.filter((x) => x.value > 0).length} of ${rooms.length} rooms`} />
    </div>
  );
}

export function LabOverview({ initial, control, planOnly = false }: { initial: LabSnapshot; control: boolean; planOnly?: boolean }) {
  const { lab, failed } = useLab(initial);
  const alerting = lab.rooms.filter((r) => r.alerts.length);
  if (!lab.rooms.length) return <Empty>No rooms yet. An administrator can add the first one under Rooms.</Empty>;
  return (
    <div className="grid gap-8">
      <Summary rooms={lab.rooms} />
      {alerting.length > 0 && <section aria-label="Open alerts"><AlertRows rooms={alerting} control={control} /></section>}
      <div className="grid gap-3">
        <FloorPlan width={lab.width} height={lab.height} rooms={lab.rooms.map((r) => ({ id: r.id, number: r.number, name: r.name, box: r.box, closed: !r.open, lit: value(r, "light") === 1, locked: value(r, "lock") === 1, temperature: value(r, "temperature"), people: value(r, "occupancy"), alert: r.alerts.length > 0 }))} />
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-2"><p className="text-sm text-soft">Rooms glow when their lights are on.<span className="hidden sm:inline"> An open door is unlocked.</span></p><Freshness at={lab.at} failed={failed} /></div>
      </div>
      {!planOnly && (
        <Section title="All readings">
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
        </Section>
      )}
    </div>
  );
}

const tints = { temperature: "warm", humidity: "people", co2: "air", power: "power", occupancy: "people" } as const;
const icons = { temperature: Thermometer, humidity: Droplets, co2: Wind, power: Zap, occupancy: Users };

function Control({ icon, title, state, children }: { icon: React.ReactNode; title: string; state: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-4">
      <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-well">{icon}</span>
      <div className="min-w-0 flex-1"><p className="font-semibold">{title}</p><p className="text-[15px] text-soft">{state}</p></div>
      {children}
    </div>
  );
}

export function RoomLive({ initial, roomId, control }: { initial: LabSnapshot; roomId: number; control: boolean }) {
  const { lab, failed } = useLab(initial);
  const room = lab.rooms.find((r) => r.id === roomId);
  if (!room) return <Empty>This room was removed.</Empty>;
  const get = (type: DeviceType) => room.devices.find((d) => d.type === type);
  const light = get("light"), ac = get("ac"), lock = get("lock");
  return (
    <div className="grid gap-6">
      {room.alerts.length > 0 && <AlertRows rooms={[room]} control={control} />}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {(["temperature", "co2", "humidity", "power", "occupancy"] as const).map((type) => {
              const d = get(type);
              if (!d) return null;
              const Icon = icons[type];
              return <div key={d.id} className="grid last:col-span-2"><Tile tint={room.alerts.some((a) => a.type === type) ? "alarm" : tints[type]} icon={<Icon size={22} />} label={deviceInfo[type].label} value={d.offline ? "Offline" : fmtReading(type, d.value)} note={d.offline ? "The board has stopped reporting" : d.simulated ? "Simulated" : "From the board"} /></div>;
            })}
          </div>
          <div className="px-2"><Freshness at={lab.at} failed={failed} /></div>
        </div>
        <Sheet className="px-6 py-3">
          <h2 className="pt-3 text-xl">Controls</h2>
          <div className="divide-y divide-line">
            {light && <Control icon={<Lightbulb size={22} />} title="Lights" state={light.value ? "On" : "Off"}>{control && <ActionButton action={switchDevice} values={{ deviceId: light.id, value: light.value ? 0 : 1 }} label="Lights" switchOn={light.value === 1} />}</Control>}
            {ac && <Control icon={<Snowflake size={22} />} title="Air conditioning" state={ac.value ? `Cooling to ${ac.setpoint}°C` : "Off"}>{control && <ActionButton action={switchDevice} values={{ deviceId: ac.id, value: ac.value ? 0 : 1 }} label="Air conditioning" switchOn={ac.value === 1} />}</Control>}
            <Control icon={<Sparkles size={22} />} title="Automatic" state={room.autoMode ? "Follows people and temperature until you use a switch" : "Off. Everything stays as you set it"}>{control && <ActionButton action={setAutoMode} values={{ roomId: room.id, on: String(!room.autoMode) }} label="Automatic control" switchOn={room.autoMode} />}</Control>
            {lock && <Control icon={lock.value ? <DoorClosed size={22} /> : <DoorOpen size={22} />} title="Door" state={lock.value ? "Locked" : "Unlocked"}>{room.mayUnlock && <ActionButton action={switchDevice} values={{ deviceId: lock.id, value: lock.value ? 0 : 1 }} label={lock.value ? "Unlock" : "Lock"} />}</Control>}
            {control && ac && <div className="py-5"><ActionForm action={setSetpoint} submit="Set" keep className="grid-cols-[1fr_auto] items-end"><input type="hidden" name="deviceId" value={ac.id} /><Field label="Cooling target (°C)" name="setpoint" type="number" min={16} max={30} step={0.5} defaultValue={ac.setpoint ?? 24} required /></ActionForm></div>}
          </div>
        </Sheet>
      </div>
    </div>
  );
}
