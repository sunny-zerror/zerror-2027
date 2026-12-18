import ExpertiseHero from "@/components/ui/ExpertiseHero";

/**
 * The gear in Home's What we do room, the client logos at its foot (ExpertiseHero): the question
 * clients quietly ask, and our answer (the website copy, 2026-12-18)
 */
export default function SoftwareAndToolsHero() {
  return (
    <ExpertiseHero
      name="Custom software and technology consulting"
      title={["Does your software fit the way", "you work?"]}
      intro="Or does your team work around it? We build the kind that fits."
    />
  );
}
