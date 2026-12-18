import { siteConfig } from "@/config/site";

const LINK = "underline underline-offset-4 decoration-1 hover:text-paper";

/** A part of the policy: its heading and what it says */
function Part({ title, children }) {
  return (
    <section className="flex flex-col gap-4 border-t border-paper/10 pt-6">
      <h2 className="text-subtitle text-paper">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5">{children}</ul>;
}

/**
 * The privacy policy, word for word from zerrorstudios.com/privacy (the Zerror-2026 site's page,
 * last updated 19 October 2026), with the host changed from AWS to Vercel on 18 December 2026.
 * "A partnership firm" stays until the LLP is registered: then its registered name goes there.
 * The forms link here.
 */
export default function PrivacyPolicy() {
  const email = siteConfig.contact.email;
  const mail = (
    <a href={`mailto:${email}`} className={LINK}>
      {email}
    </a>
  );

  return (
    <article className="bg-void pt-page pb-section text-paper">
      <div className="container flex max-w-3xl flex-col gap-stack">
        <header className="flex flex-col gap-4">
          <h1 data-heading-effect>Privacy policy</h1>
          <p className="text-caption text-mist">Last updated: 18 December 2026</p>
        </header>

        <div className="flex flex-col gap-10 text-body text-mist">
          <p>
            This policy explains what personal information Zerror Studios collects through zerrorstudios.com, why, and
            what you can ask us to do with it. Zerror Studios is a partnership firm in India. It is written with
            India&apos;s Digital Personal Data Protection Act, 2023 in mind.
          </p>

          <Part title="What we collect">
            <List>
              <li>
                <strong className="font-semibold text-paper">What you tell us.</strong> When you use the contact page
                (to start a project or schedule a call) or the careers form, we collect your name, brand or company,
                email, phone number if you give it, what you need, your rough budget if you share it, and anything you
                write or attach, such as a resume or portfolio.
              </li>
              <li>
                <strong className="font-semibold text-paper">How you use the site.</strong> We use Google Analytics 4 to
                understand how the site is used: pages visited, time on the site, device and browser type, and the
                general area you are browsing from. It uses cookies, explained below.
              </li>
            </List>
            <p>We do not collect payment details on this website.</p>
          </Part>

          <Part title="Why we use it">
            <List>
              <li>To reply to you and talk about your project.</li>
              <li>To consider you for a role, if you applied through the careers form.</li>
              <li>To understand which pages are useful and improve the site.</li>
            </List>
            <p>
              We do not sell your information, and we do not use it for anything unrelated to the reason you gave it.
            </p>
          </Part>

          <Part title="Who we share it with">
            <p>
              Only the services that help us run the site and reply to you: our hosting provider (Vercel), our email
              provider (Google Workspace) and our analytics provider (Google Analytics). They handle your information on
              our behalf. We may also share it if the law requires us to.
            </p>
          </Part>

          <Part title="How long we keep it">
            <p>
              Project enquiries are kept while we are in conversation and for up to two years after, in case you come
              back to us. Careers applications are kept for one year. After that we delete them. If you become a client,
              your details move to our client records and the terms of your agreement apply.
            </p>
          </Part>

          <Part title="Cookies">
            <p>
              We use cookies the site needs to work, and analytics cookies that tell us how the site is used. You can
              block or delete cookies in your browser settings, and the site will still work.
            </p>
          </Part>

          <Part title="Your rights">
            <p>You can ask us to:</p>
            <List>
              <li>tell you what personal information we hold about you,</li>
              <li>correct it or bring it up to date,</li>
              <li>delete it, or</li>
              <li>stop using it, where you gave consent and want to withdraw it.</li>
            </List>
            <p>Write to {mail} with &quot;Privacy&quot; in the subject line. We will reply within 30 days.</p>
          </Part>

          <Part title="Children">
            <p>This website is meant for businesses. We do not knowingly collect information from anyone under 18.</p>
          </Part>

          <Part title="Changes">
            <p>If we change this policy, we will update the date at the top of this page.</p>
          </Part>

          <Part title="Contact and grievances">
            <p>For any question or complaint about your personal information, contact our grievance officer:</p>
            <p>
              Rohit Tiwari, Founder
              <br />
              Email: {mail}
              <br />
              Phone:{" "}
              <a href="tel:+917738802437" className={LINK}>
                +91 77388 02437
              </a>
            </p>
          </Part>
        </div>
      </div>
    </article>
  );
}
