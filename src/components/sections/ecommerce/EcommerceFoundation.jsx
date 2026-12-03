/**
 * A new foundation for your store: the statement top left, Zcom's line top right, and under them
 * the hero's cart landing on a round platform of the Igloo's ice bricks, its rings glowing. The
 * page's stage draws both behind (ParticleStage, data-shape="land"): the cart shrinks and turns as
 * the section scrolls in, waits in the middle while the platform comes up with it, and leaves with
 * it — so the section itself is see-through, the client logos showing under the platform.
 */
export default function EcommerceFoundation() {
  return (
    <section data-shape="land" className="relative min-h-foundation text-paper">
      <div className="container flex flex-col gap-4 pt-section md:flex-row md:items-start md:justify-between md:gap-grid">
        <h2 className="h5 secondary-font" data-heading-effect>
          A new foundation <br />
          for your store.
        </h2>
        <p className="max-w-3xs text-caption text-mist md:text-right">
          Zcom is our AI commerce platform, built by the team behind 250+ websites.
        </p>
      </div>
    </section>
  );
}
