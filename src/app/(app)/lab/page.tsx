import type { Metadata } from "next";
import { LabOverview } from "@/components/live-lab";
import { Page } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { labSnapshot } from "@/lib/queries";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Live lab" };
export default async function Lab() {
  const user = await requireUser("lab.view");
  return <Page photo="bench" title="Live lab" intro="Select a room to see its history and controls."><LabOverview initial={await labSnapshot(user)} control={can(user.role, "devices.control")} /></Page>;
}
