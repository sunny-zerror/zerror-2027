import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The eCommerce reel (public/videos/ecommerce/, from zerrorstudios.com/expertise/ecommerce), rising in below the hero through the ice cut (IceCut, ExpertiseHero) */
export default function EcommerceReel() {
  return (
    <IceCut arrive parallax>
      <Reel src="/videos/ecommerce/reel.mp4" />
    </IceCut>
  );
}
