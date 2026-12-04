import { cn } from "@/utils/cn";

/**
 * A section's small label: the brand square and a caption, upright (as FeatureList's and Other
 * services'). `as` sets the element — a heading when the label is the section's only title.
 */
export default function Eyebrow({ as: Tag = "p", className, children, ...props }) {
  return (
    <Tag className={cn("flex items-center gap-3 text-caption text-mist", className)} {...props}>
      <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
      {children}
    </Tag>
  );
}
