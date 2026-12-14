import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The eCommerce reel (public/videos/ecommerce/, from zerrorstudios.com/expertise/ecommerce), scrolling in at the page's pace below the hero, its top cut by the crack the hero leaves along (IceCut, ExpertiseHero) */
export default function EcommerceReel() {
  return (
    <IceCut arrive space={false}>
      <Reel src="/videos/ecommerce/reel.mp4" />
    </IceCut>
  );
}
