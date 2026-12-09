"use client";

import { useMenu } from "@/components/providers/MenuProvider";
import Button from "@/components/ui/Button";

/** "Start a project": opens the header menu on its project form */
export default function PitchdeckStartProject({ tone, className }) {
  const { openMenu } = useMenu();

  return (
    <Button tone={tone} className={className} onClick={() => openMenu("project")}>
      Start a project
    </Button>
  );
}
