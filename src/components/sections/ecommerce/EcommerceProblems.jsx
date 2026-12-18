import EcommerceProblemsScene from "@/components/sections/ecommerce/EcommerceProblemsScene";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/** The heading, a line each from md up; on phones one small label */
const HEADING = ["Every store has", "the same three problems."];

/**
 * Every store has the same three problems, half and half (EcommerceProblemsScene): each problem's
 * picture held on the left, the heading and the three problems read one at a time on the right —
 * on phones one held screen, a problem per scroll step. See-through on the page's backdrop:
 * data-shape="none" sends the landed cart away as the section comes in.
 */
export default function EcommerceProblems() {
  return (
    <section data-shape="none" className="relative text-paper">
      <EcommerceProblemsScene label={HEADING.join(" ")}>
        <h2 className="text-title">
          <ScrambleReveal lines={HEADING} />
        </h2>
      </EcommerceProblemsScene>
    </section>
  );
}
