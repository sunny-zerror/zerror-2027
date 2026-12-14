import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The websites reel (public/videos/websites/, from zerrorstudios.com/expertise/websites), scrolling in at the page's pace below the hero, its top cut by the crack the hero leaves along (IceCut, ExpertiseHero) */
export default function WebsitesReel() {
  return (
    <IceCut arrive space={false}>
      <Reel src="/videos/websites/reel.mp4" />
    </IceCut>
  );
}
