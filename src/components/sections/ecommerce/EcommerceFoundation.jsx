/**
 * How the cart lands (particle-volume.js LAND, as ParticleStage's `landing`): in the same room as
 * Home's What we do (its LANDING) — the IGLOO clone's footer floor (`platform`) at its own size
 * (`podium` 1), its forcefield and ring of light (`room`), seen face level (`tilt` 0) through the
 * clone's lens (`fov` 30°), the floor under the cart's middle as the clone has it
 */
export const FOUNDATION_LANDING = { fov: 30, tilt: 0, podium: 1, platform: "floor", room: true };

/**
 * A new foundation for your store: the statement top left, Zcom's line top right, and under them
 * the hero's cart landing in Home's What we do room — the IGLOO clone's floor, forcefield and ring
 * of light (FOUNDATION_LANDING). The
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
