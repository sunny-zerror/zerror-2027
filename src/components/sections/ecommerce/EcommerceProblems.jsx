import EcommerceProblemsScene from "@/components/sections/ecommerce/EcommerceProblemsScene";

/**
 * Every store has the same three problems, told on one screen that holds while they play out
 * (EcommerceProblemsScene): the heading stays top left, the page's particle shape stands in the
 * middle of the left side — turning into each problem's 3D model — and the problem it shows is
 * written on the right. See-through on the page's backdrop: data-shape="none" sends the landed cart
 * away as the section comes in, and the scene takes the shape over from there.
 */
export default function EcommerceProblems() {
  return (
    <section data-shape="none" className="relative text-paper">
      <EcommerceProblemsScene>
        <h2 className="h5 secondary-font" data-heading-effect>
          Every store has <br />
          <span className="text-mist">the same 3 problems.</span>
        </h2>
      </EcommerceProblemsScene>
    </section>
  );
}
