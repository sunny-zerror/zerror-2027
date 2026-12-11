import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The software and tools reel (public/videos/software-and-tools/, from zerrorstudios.com/expertise/software-and-tools), rising in below the hero through the ice cut (IceCut, ExpertiseHero) */
export default function SoftwareAndToolsReel() {
  return (
    <IceCut arrive parallax>
      <Reel src="/videos/software-and-tools/reel.mp4" />
    </IceCut>
  );
}
