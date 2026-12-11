import ExpertiseHero from "@/components/ui/ExpertiseHero";

/** The gear in Home's What we do room, the client logos at its foot (ExpertiseHero) — the lines from zerrorstudios.com/expertise/software-and-tools */
export default function SoftwareAndToolsHero() {
  return (
    <ExpertiseHero
      name="Software and tools"
      title={["Built around", "how you work."]}
      intro="Off-the-shelf tools are fine, until your business stops being off-the-shelf."
    />
  );
}
