import Image, { type StaticImageData } from "next/image";
import bench from "@/assets/bench.jpg";
import chemistry from "@/assets/chemistry.jpg";
import pipette from "@/assets/pipette.jpg";
import computers from "@/assets/computers.jpg";
import microscope from "@/assets/microscope.jpg";
import network from "@/assets/network.jpg";
import scientists from "@/assets/scientists.jpg";
import towers from "@/assets/towers.jpg";

export const photos = { bench, chemistry, computers, microscope, network, pipette, scientists, towers };
export type PhotoName = keyof typeof photos;

const byTopic: [RegExp, PhotoName][] = [[/network|iot|server/i, "network"], [/comput|software/i, "computers"], [/electronic|workshop|robot/i, "microscope"], [/research|studio/i, "scientists"], [/seminar|office/i, "chemistry"], [/bio|scien|chem/i, "pipette"]];
const spare: PhotoName[] = ["bench", "pipette", "chemistry"];
/** Picks a fitting picture from a lab's or room's name, so new ones get a picture too. */
export const photoFor = (name: string, id = 0): PhotoName => byTopic.find(([topic]) => topic.test(name))?.[1] ?? spare[id % spare.length];

/** A photo under the navy tint used across the site. */
export function PhotoBand({ photo, className = "", children, priority = false, tint = "from-[#04091e]/80 via-[#0a1040]/70 to-[#04091e]/80" }: { photo: PhotoName; className?: string; children: React.ReactNode; priority?: boolean; tint?: string }) {
  const image: StaticImageData = photos[photo];
  return (
    <div className={`on-navy relative isolate overflow-hidden bg-navy text-white ${className}`}>
      <Image src={image} alt="" fill priority={priority} placeholder="blur" sizes="100vw" className="-z-20 object-cover" />
      <div className={`absolute inset-0 -z-10 bg-gradient-to-b ${tint}`} />
      {children}
    </div>
  );
}
