import IceCut from "@/components/ui/IceCut";
import Reel from "@/components/ui/Reel";

/** The branding reel (public/videos/branding-marketing-and-seo/, from zerrorstudios.com/expertise/branding-marketing-and-seo), rising in below the hero through the ice cut (IceCut, ExpertiseHero) */
export default function BrandingMarketingAndSeoReel() {
  return (
    <IceCut arrive parallax>
      <Reel src="/videos/branding-marketing-and-seo/reel.mp4" />
    </IceCut>
  );
}
