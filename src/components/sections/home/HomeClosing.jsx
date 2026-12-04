import Image from "next/image";
import Button from "@/components/ui/Button";

/** A picture inside the sentence, the height of its line */
function Tile({ name, label }) {
  return (
    <Image
      src={`/images/home/closing/${name}.png`}
      alt={label}
      width={160}
      height={160}
      sizes="4rem"
      className="mx-1 inline-block h-lh w-auto align-top"
    />
  );
}

/** A muted word — the sentence's quiet half, between the words that carry it */
function Quiet({ children }) {
  return <span className="text-paper/55">{children}</span>;
}

/**
 * The closing call (Home chapter 06): one sentence with its four pictures inline — the sphere, the
 * pencil, the browser, the rocket — over the planet at night, and the page's one primary button.
 */
export default function HomeClosing() {
  return (
    <section
      aria-labelledby="closing-title"
      className="relative isolate flex min-h-svh items-center overflow-hidden bg-void text-paper"
    >
      <Image
        src="/images/home/closing/planet.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover object-bottom"
      />
      <div className="container flex flex-col items-center gap-stack py-section text-center">
        <h2 id="closing-title" className="text-h2 leading-tight md:text-h1" data-reveal="fade">
          <Quiet>Bring us an</Quiet> idea <Tile name="idea" label="A brick sphere" />
          <br />
          <Quiet>We</Quiet> design it <Tile name="design" label="A pencil" /> build it{" "}
          <Tile name="build" label="A browser window" />
          <br />
          <Quiet>and</Quiet> launch it, <Quiet>with</Quiet> intent. <Tile name="launch" label="A rocket" />
        </h2>
        <div data-reveal="fade">
          <Button href="/contact">Tell us about your project</Button>
        </div>
      </div>
    </section>
  );
}
