import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The eCommerce reel (public/videos/ecommerce/, from zerrorstudios.com/expertise/ecommerce), scrolling in right below the hero as Home's Clients does below What we do: trailing a little under the IGLOO clone's slanted crack, then in place (IceCut clone, ExpertiseHero) */
export default function EcommerceReel() {
  return (
    <IceCut arrive clone>
      <Reel src="/videos/ecommerce/reel.mp4" />
    </IceCut>
  );
}
