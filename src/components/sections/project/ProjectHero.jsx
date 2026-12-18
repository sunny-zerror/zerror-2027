import Image from "next/image";
import ProjectReel from "@/components/sections/project/ProjectReel";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * A project's opening (the Disrptve page, option B): its reel full-bleed — or its still, when it has
 * no reel — under a shade rising from the bottom; its name and line low on the left, and the reel's
 * Pause / Play low on the right. Come to from the Work page, the ice cut draws its still and its
 * shade as they stand here (src/lib/webgl/page-cut.js) and waits for the still (data-cut-picture) —
 * a change to either is one to make there too.
 */
export default function ProjectHero({ project }) {
  return (
    <section className="relative isolate flex h-screen w-full items-end overflow-hidden bg-void text-paper">
      <Image
        src={project.image}
        alt={project.imageAlt}
        fill
        priority
        sizes="100vw"
        data-cut-picture
        className="-z-30 object-cover"
      />
      {project.reel && <ProjectReel src={project.reel} />}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-linear-to-t from-void via-void/50 to-transparent"
      />

      <div className="container pb-section">
        <h1 className="max-w-4xl">
          <ScrambleReveal lines={[project.title]} />
        </h1>
        <p className="mt-4 max-w-md text-body-lg text-paper/80">
          <ScrambleReveal lines={[project.tagline]} sound={false} />
        </p>
      </div>
    </section>
  );
}
