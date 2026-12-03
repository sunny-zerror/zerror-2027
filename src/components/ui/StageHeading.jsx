/**
 * An expertise hero's heading, in the middle of the screen over its particle backdrop
 * (ParticleStage): two lines, the second muted. ParticleStage plays it before anything else — its
 * lines rise in, hold, then rise away — and only then lets the particles gather into the page's
 * shape. The page's `name` leads it for screen readers and search.
 */
export default function StageHeading({ name, lines: [first, second] }) {
  return (
    <h1
      data-stage-intro
      className="h1 pointer-events-none absolute inset-0 center flex-col px-gutter text-center leading-tight text-paper"
    >
      <span className="sr-only">{name}: </span>
      <span data-line className="block">
        {first}
      </span>
      <span data-line className="block text-mist">
        {second}
      </span>
    </h1>
  );
}
