import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The websites reel (public/videos/websites/, from zerrorstudios.com/expertise/websites), rising in below the hero through the ice cut (IceCut, ExpertiseHero) */
export default function WebsitesReel() {
  return (
    <IceCut arrive parallax>
      <Reel src="/videos/websites/reel.mp4" />
    </IceCut>
  );
}
