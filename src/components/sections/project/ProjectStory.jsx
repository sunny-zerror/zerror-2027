import Button from "@/components/ui/Button";

/** A row of the white part: its small label (■) on the left, over `aside`, and the words on the right */
function Row({ title, aside, children }) {
  return (
    <section className="container grid gap-stack md:grid-cols-2 md:gap-grid">
      <div>
        <h2 className="flex items-center gap-3 secondary-font text-caption" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          {title}
        </h2>
        {aside && (
          <div className="mt-stack md:max-w-sm" data-reveal="fade">
            {aside}
          </div>
        )}
      </div>
      <div className="md:max-w-xl" data-reveal="fade">
        {children}
      </div>
    </section>
  );
}

/**
 * A project's story (option B), on white: About the client — the facts and tags on the left, who
 * they are and a link to their site on the right — then the Scope of work, then The outcome, set
 * large. Its words are the project's own (src/data/projects.js).
 */
export default function ProjectStory({ project }) {
  const facts = [
    ["Industry", project.industry],
    ["Services", project.services.join(", ")],
    ["Year", project.year],
    project.credit && ["Credits", project.credit],
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-section bg-paper py-section text-ink">
      <Row
        title="About the client"
        aside={
          <>
            <dl className="border-t border-line">
              {facts.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-grid border-b border-line py-3">
                  <dt className="text-label text-muted">{label}</dt>
                  <dd className="text-right text-caption">{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-6 flex flex-wrap gap-1.5">
              {project.keywords.map((keyword) => (
                <li key={keyword} className="rounded-sm bg-ink px-2 py-1 text-label text-paper">
                  {keyword}
                </li>
              ))}
            </ul>
          </>
        }
      >
        <p className="text-body-lg">{project.about}</p>
        <p className="mt-4 text-body text-muted">{project.whatTheyDo}</p>
        {project.liveLink && (
          <Button href={project.liveLink} tone="dark" className="mt-stack">
            Visit the live site
          </Button>
        )}
      </Row>

      <Row title="Scope of work">
        <ul className="border-t border-line">
          {project.whatWeDid.map((item) => (
            <li key={item} className="flex gap-4 border-b border-line py-4 text-body">
              <span aria-hidden="true" className="text-muted">
                —
              </span>
              {item}
            </li>
          ))}
        </ul>
      </Row>

      <Row title="The outcome">
        <p className="h4">{project.impact}</p>
      </Row>
    </div>
  );
}
