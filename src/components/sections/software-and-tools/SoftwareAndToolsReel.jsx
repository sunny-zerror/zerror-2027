import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The software and tools reel (public/videos/software-and-tools/, from zerrorstudios.com/expertise/software-and-tools), scrolling in at the page's pace below the hero, its top cut by the crack the hero leaves along (IceCut, ExpertiseHero) */
export default function SoftwareAndToolsReel() {
  return (
    <IceCut arrive space={false}>
      <Reel src="/videos/software-and-tools/reel.mp4" />
    </IceCut>
  );
}
