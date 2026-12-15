import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The websites reel (public/videos/websites/, from zerrorstudios.com/expertise/websites), scrolling in right below the hero as Home's Clients does below What we do: trailing a little under the IGLOO clone's slanted crack, then in place (IceCut clone, ExpertiseHero) */
export default function WebsitesReel() {
  return (
    <IceCut arrive clone>
      <Reel src="/videos/websites/reel.mp4" />
    </IceCut>
  );
}
