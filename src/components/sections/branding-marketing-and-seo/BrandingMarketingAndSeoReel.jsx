import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The branding reel (public/videos/branding-marketing-and-seo/, from zerrorstudios.com/expertise/branding-marketing-and-seo), scrolling in at the page's pace below the hero, its top cut by the crack the hero leaves along (IceCut, ExpertiseHero) */
export default function BrandingMarketingAndSeoReel() {
  return (
    <IceCut arrive space={false}>
      <Reel src="/videos/branding-marketing-and-seo/reel.mp4" />
    </IceCut>
  );
}
