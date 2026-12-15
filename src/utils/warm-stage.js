let warmed = false;

/**
 * Gets the expertise pages' stage ready before the visitor is on one (the menu, as What we do is
 * pointed at or folded open): the WebGL engine's code downloaded, the room's files fetched and the
 * worker that bakes the shapes started — so the hero is there the moment the page is. Once a visit.
 */
export function warmStage() {
  if (warmed) return;
  warmed = true;
  import("@/lib/webgl/particle-volume")
    .then(({ warmParticleVolume }) => warmParticleVolume())
    .catch(() => {
      warmed = false;
    });
}
