"use client";

import { RiArrowDownSLine, RiAttachment2, RiCloseLine } from "@remixicon/react";
import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import NavLink from "@/components/ui/NavLink";
import PixelIcon from "@/components/ui/PixelIcon";
import { navigation, siteConfig } from "@/config/site";
import { careerRoles, resume } from "@/data/careers";
import { cn } from "@/utils/cn";
import { isEmail } from "@/utils/validate";

const FIELD =
  "w-full border-b border-ink/20 bg-transparent py-1.5 text-body outline-none transition-colors duration-300 focus:border-brand aria-invalid:border-brand";

/** What to fix, per field (the design's lines where it has them) */
const CHECKS = {
  firstName: (data) => !data.firstName.trim() && "Add your first name.",
  lastName: (data) => !data.lastName.trim() && "Add your last name.",
  role: (data) => !careerRoles.includes(data.role) && "Pick the role you’re applying for.",
  portfolio: (data) => !/^https?:\/\/\S+\.\S+/.test(data.portfolio.trim()) && "Add a link to your work.",
  email: (data) => !isEmail(data.email) && "Enter an email we can reply to.",
  phone: (data) => data.phone.replace(/\D/g, "").length < 7 && "Add a number we can call.",
  resume: (data) =>
    data.resume?.size > 0 &&
    (!resume.types[data.resume.type] || data.resume.size > resume.maxSize) &&
    "Attach a PDF or Word file up to 5 MB.",
};

function Field({ name, label, error, required, children, className }) {
  return (
    <label className={cn("flex flex-col gap-1 text-caption text-ink/70", className)}>
      <span>
        {label}
        {required && " *"}
      </span>
      {children}
      {error && (
        <span id={`join-${name}-error`} className="flex items-center gap-1.5 text-caption text-brand">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          {error}
        </span>
      )}
    </label>
  );
}

const describe = (name, errors) => ({
  "aria-invalid": errors[name] ? true : undefined,
  "aria-describedby": errors[name] ? `join-${name}-error` : undefined,
});

/**
 * Join us: "Send us your portfolio" opens the application (About's dialog in the design) — name,
 * role, a link to the work, how to reach them, a few words and a resume — and posts it to
 * src/app/api/join/route.js, which emails it with the resume attached. The page behind holds
 * still while it's open (Lenis); Escape or the cross closes it.
 */
export default function JoinForm() {
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [failure, setFailure] = useState("");
  const [firstName, setFirstName] = useState("");
  const [fileName, setFileName] = useState("");
  const privacy = navigation.legal.find((link) => link.href.includes("privacy"));
  const email = siteConfig.contact.email;

  // Opens on the first field (as the design does), not on the cross
  const open = () => {
    dialogRef.current.showModal();
    formRef.current?.elements.firstName?.focus();
    window.lenis?.stop();
  };

  const close = () => dialogRef.current.close();

  // Closed by the cross, Escape or "Back to the page": the page scrolls again, a sent form starts afresh
  const onClose = () => {
    window.lenis?.start();
    if (status === "sent") {
      formRef.current?.reset();
      setFileName("");
      setStatus("idle");
    }
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(form);
    const found = Object.fromEntries(Object.entries(CHECKS).map(([key, check]) => [key, check(data) || undefined]));
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setStatus("sending");
    try {
      const response = await fetch("/api/join", { method: "POST", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error);
      setFirstName(data.firstName.trim());
      setStatus("sent");
    } catch (error) {
      setFailure(
        `${error.message || "That didn’t go through."} Try again in a moment${email ? `, or write to us at ${email}` : ""}.`,
      );
      setStatus("error");
    }
  }

  return (
    <>
      <Button onClick={open}>Send us your portfolio</Button>

      <dialog
        ref={dialogRef}
        onClose={onClose}
        aria-labelledby="join-title-dialog"
        data-lenis-prevent
        className={cn(
          "m-auto w-full max-w-demo-wide overflow-y-auto overscroll-contain rounded-lg bg-paper p-6 text-left text-ink shadow-2xl backdrop:bg-void/70 backdrop:backdrop-blur-sm md:p-10",
          // Fades in as it opens and out as it closes, its backdrop with it (display and overlay
          // held till the fade-out ends); with reduced motion it simply appears and goes
          "opacity-0 transition-[opacity,display,overlay] transition-discrete duration-500 ease-in-out open:opacity-100 starting:open:opacity-0",
          "backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-500 backdrop:ease-in-out open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
          "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
        )}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-4 right-4 center size-9 rounded-full transition-colors hover:bg-ink/5"
        >
          <RiCloseLine className="size-5" />
        </button>

        {status === "sent" ? (
          <div role="status" className="flex flex-col items-center gap-4 py-6 text-center">
            <span aria-hidden="true" className="center size-14 rounded-xl bg-surface text-brand">
              <PixelIcon className="size-6" />
            </span>
            <h2 id="join-title-dialog" className="text-title">
              Application sent.
            </h2>
            <p className="text-body text-muted md:max-w-sm">
              Thanks{firstName ? `, ${firstName}` : ""}. We read every application. If there is a fit, we write back
              with next steps.
            </p>
            <Button onClick={close} tone="dark" className="mt-2">
              Back to the page
            </Button>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-3 md:gap-10">
            <div className="flex flex-col justify-between gap-6">
              <h2 id="join-title-dialog" className="text-title">
                Become a <br className="max-md:hidden" />
                Zerrorian
              </h2>
              <p className="text-caption text-muted max-md:hidden">
                {privacy && (
                  <>
                    By sending this, you agree to our{" "}
                    <NavLink href={privacy.href} className="underline underline-offset-2">
                      {privacy.label}
                    </NavLink>
                    .
                    <br />
                  </>
                )}
                {email && (
                  <>
                    Prefer email?{" "}
                    <a href={`mailto:${email}`} className="underline underline-offset-2">
                      {email}
                    </a>
                  </>
                )}
              </p>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-6 md:col-span-2 md:grid-cols-2">
              <Field name="firstName" label="First name" required error={errors.firstName}>
                <input
                  name="firstName"
                  autoComplete="given-name"
                  maxLength={100}
                  className={FIELD}
                  {...describe("firstName", errors)}
                />
              </Field>
              <Field name="lastName" label="Last name" required error={errors.lastName}>
                <input
                  name="lastName"
                  autoComplete="family-name"
                  maxLength={100}
                  className={FIELD}
                  {...describe("lastName", errors)}
                />
              </Field>
              <Field name="role" label="Role" required error={errors.role}>
                {/* No native padding or arrow, so its text and line sit with the other fields */}
                <span className="relative">
                  <select
                    name="role"
                    defaultValue=""
                    className={cn(FIELD, "cursor-pointer appearance-none pr-6")}
                    {...describe("role", errors)}
                  >
                    <option value="" disabled>
                      Choose one
                    </option>
                    {careerRoles.map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                  <RiArrowDownSLine
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2"
                  />
                </span>
              </Field>
              <Field name="portfolio" label="Portfolio, GitHub or LinkedIn" required error={errors.portfolio}>
                <input
                  name="portfolio"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  maxLength={500}
                  className={cn(FIELD, "placeholder:text-ink/30")}
                  {...describe("portfolio", errors)}
                />
              </Field>
              <Field name="email" label="Email" required error={errors.email}>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={200}
                  className={FIELD}
                  {...describe("email", errors)}
                />
              </Field>
              <Field name="phone" label="Phone number" required error={errors.phone}>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  className={FIELD}
                  {...describe("phone", errors)}
                />
              </Field>
              <Field name="about" label="Tell us a little bit about yourself" className="md:col-span-2">
                <textarea name="about" rows={3} maxLength={3000} className={cn(FIELD, "resize-none")} />
              </Field>

              <div className="md:col-span-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-ink/20 py-2.5 text-caption transition-colors hover:border-ink/40 has-focus-visible:outline-2 has-focus-visible:outline-brand">
                  <RiAttachment2 aria-hidden="true" className="size-4" />
                  <span>{fileName || "Attach resume"}</span>
                  <input
                    name="resume"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
                    className="sr-only"
                    {...describe("resume", errors)}
                  />
                </label>
                {errors.resume && (
                  <span id="join-resume-error" className="mt-1 flex items-center gap-1.5 text-caption text-brand">
                    <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
                    {errors.resume}
                  </span>
                )}
              </div>

              {/* Hidden from people, filled in by bots — the API quietly drops those */}
              <div aria-hidden="true" className="hidden">
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              {status === "error" && (
                <p role="alert" className="text-caption text-error md:col-span-2">
                  {failure}
                </p>
              )}

              <div className="flex flex-col gap-4 md:col-span-2">
                <Button type="submit" tone="dark" disabled={status === "sending"} className="self-start">
                  {status === "sending" ? "Sending…" : "Send"}
                </Button>
                <p className="text-caption text-muted md:hidden">
                  {privacy && (
                    <>
                      By sending this, you agree to our{" "}
                      <NavLink href={privacy.href} className="underline underline-offset-2">
                        {privacy.label}
                      </NavLink>
                      .{" "}
                    </>
                  )}
                  {email && (
                    <>
                      Prefer email?{" "}
                      <a href={`mailto:${email}`} className="underline underline-offset-2">
                        {email}
                      </a>
                    </>
                  )}
                </p>
              </div>
            </form>
          </div>
        )}
      </dialog>
    </>
  );
}
