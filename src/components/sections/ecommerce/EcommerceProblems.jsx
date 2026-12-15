import EcommerceProblemsScene from "@/components/sections/ecommerce/EcommerceProblemsScene";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * Every store has the same three problems, half and half (EcommerceProblemsScene): each problem's
 * picture held on the left, the heading and the three problems read one at a time on the right.
 * See-through on the page's backdrop: data-shape="none" sends the landed cart away as the section
 * comes in.
 */
export default function EcommerceProblems() {
  return (
    <section data-shape="none" className="relative text-paper">
      <EcommerceProblemsScene>
        <h2 className="h3 secondary-font">
          <ScrambleReveal lines={["Every store has", "the same 3 problems."]} />
        </h2>
      </EcommerceProblemsScene>
    </section>
  );
}
