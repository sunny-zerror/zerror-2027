import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import SocialLinks from "@/components/ui/SocialLinks";
import { siteConfig } from "@/config/site";
import { deckContact } from "@/data/pitchDeck";

/** The site's address as people type it: no protocol, no www */
const siteHost = siteConfig.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** A link that fades under the pointer */
const LINK = "block w-fit transition-opacity duration-300 hover:opacity-30";

/**
 * The deck's last slide: its line across the top; at the foot two ruled-off pairs, a mono caption on
 * the left of each — the studio's address, phone, email and site, then its social links by name.
 * Every detail is siteConfig's; an empty one is left out.
 */
export default function PitchdeckContact() {
  const { id, title } = deckContact;
  const { contact, address, mapUrl } = siteConfig;
  const place = [address.street, [address.postalCode, address.city].filter(Boolean).join(" "), address.state].filter(
    Boolean,
  );

  return (
    <PitchdeckSlide id={id}>
      <h2 id={`${id}-title`} className="primary-font text-deck-title">
        {title}
      </h2>

      <div className="mt-auto grid gap-x-deck-gap gap-y-4 pt-deck-pad text-deck-body md:grid-cols-2 md:gap-y-deck-pad">
        <p className="font-mono text-deck-label uppercase">Contact us</p>
        <address className="not-italic">
          {mapUrl ? (
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
              {place.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </a>
          ) : (
            place.map((line) => <p key={line}>{line}</p>)
          )}
          <div className="mt-deck-gap">
            {contact.phone && (
              <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className={LINK}>
                {contact.phone}
              </a>
            )}
            {contact.email && (
              <a href={`mailto:${contact.email}`} className={LINK}>
                {contact.email}
              </a>
            )}
            <a href={siteConfig.url} className={LINK}>
              {siteHost}
            </a>
          </div>
        </address>

        <p className="mt-4 font-mono text-deck-label uppercase md:mt-0">Follow us</p>
        <SocialLinks text className="gap-x-5 gap-y-1" />
      </div>
    </PitchdeckSlide>
  );
}
