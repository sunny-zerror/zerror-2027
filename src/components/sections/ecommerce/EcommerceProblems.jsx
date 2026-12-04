import Image from "next/image";
import { storeProblems } from "@/data/zcom";

const pad = (n) => String(n).padStart(2, "0");

/**
 * Every store has the same three problems: the heading top left, then a row for each — its
 * number, its part of the one illustration in a bracket (the parts' dotted line runs on through
 * the rows), and the problem in two lines. See-through on the page's backdrop alone.
 */
export default function EcommerceProblems() {
  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container">
        <h2 className="h5 secondary-font" data-heading-effect>
          Every store has <br />
          <span className="text-mist">the same 3 problems.</span>
        </h2>

        <ol className="mt-stack">
          {storeProblems.map((problem, index) => (
            <li key={problem.image} className="grid items-center md:grid-cols-12 md:gap-grid">
              <div className="relative md:col-span-7">
                <span aria-hidden="true" className="absolute top-1/2 left-0 -translate-y-1/2 text-label text-paper/60">
                  {pad(index + 1)}
                </span>
                {/* The bracket: a rule down each side, with short ticks at its ends */}
                <div className="relative mx-6 border-x border-paper/15 md:mx-10">
                  <span aria-hidden="true" className="absolute top-0 -left-px h-px w-2 bg-paper/15" />
                  <span aria-hidden="true" className="absolute -right-px bottom-0 h-px w-2 bg-paper/15" />
                  <span aria-hidden="true" className="absolute top-0 -right-px h-px w-2 bg-paper/15" />
                  <span aria-hidden="true" className="absolute bottom-0 -left-px h-px w-2 bg-paper/15" />
                  <Image
                    src={`/images/ecommerce/problems/${problem.image}.png`}
                    alt={problem.alt}
                    width={1520}
                    height={640}
                    sizes="(min-width: 48rem) 50vw, 90vw"
                    className="h-auto w-full"
                  />
                </div>
              </div>
              <p className="pb-stack text-body-lg md:col-span-4 md:col-start-9 md:pb-0" data-reveal>
                {problem.lines[0]}
                <br />
                {problem.lines[1]}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
