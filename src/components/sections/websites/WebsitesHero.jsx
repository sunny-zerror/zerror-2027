import ExpertiseHero from "@/components/ui/ExpertiseHero";

/** The browser in Home's What we do room, the client logos at its foot (ExpertiseHero) — the lines from zerrorstudios.com/expertise/websites */
export default function WebsitesHero() {
  return (
    <ExpertiseHero
      name="Websites"
      title={["Moves like a story.", "Loads like nothing."]}
      intro="You get about three seconds before someone decides you're worth their time. We make them count."
    />
  );
}
