"use client";

import { RiCheckLine } from "@remixicon/react";
import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import NavLink from "@/components/ui/NavLink";
import { navigation, siteConfig } from "@/config/site";
import { budgets, sources } from "@/data/contactBrief";
import { projectKinds } from "@/data/projectKinds";
import { cn } from "@/utils/cn";
import { isEmail } from "@/utils/validate";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

const FIELD =
  "w-full border-b border-paper/25 bg-transparent py-2 text-body text-paper outline-none transition-colors duration-300 placeholder:text-paper/30 focus:border-paper aria-invalid:border-glint";

const STEPS = 3;

/** A choice as a pill — ticked in the brand blue once picked */
function Chip({ picked, onClick, children, ...props }) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={picked}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption transition-colors duration-200",
        picked ? "bg-brand text-paper" : "text-paper/85 ring-1 ring-paper/25 ring-inset hover:ring-paper/60",
      )}
    >
      {picked && <RiCheckLine aria-hidden="true" className="size-3.5" />}
      {children}
    </button>
  );
}

function Field({ name, label, error, textarea = false, ...props }) {
  const Input = textarea ? "textarea" : "input";
  return (
    <label className="flex flex-col gap-1 text-caption text-paper/70">
      {label}
      <Input
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `brief-${name}-error` : undefined}
        className={cn(FIELD, textarea && "resize-none")}
        {...props}
      />
      {error && (
        <span id={`brief-${name}-error`} className="text-caption text-glint">
          {error}
        </span>
      )}
    </label>
  );
}

/**
 * The contact page's "Start a project" (ContactPaths), three steps: who you are; what you need
 * and a little about it; a rough budget and how you found us. Each step's checked before the next;
 * the last sends it to src/app/api/contact/route.js, which emails it. Then a note saying what
 * happens next, and the way to the work.
 */
export default function ContactForm({ lead }) {
  const formRef = useRef(null);
  const [step, setStep] = useState(1);
  const [values, setValues] = useState({ name: "", brand: "", email: "", phone: "", about: "" });
  const [needs, setNeeds] = useState([]);
  const [budget, setBudget] = useState("");
  const [source, setSource] = useState("");
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [failure, setFailure] = useState("");
  const privacy = navigation.legal.find((link) => link.href.includes("privacy"));
  const email = siteConfig.contact.email;

  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const toggleNeed = (need) => {
    setNeeds((current) => (current.includes(need) ? current.filter((item) => item !== need) : [...current, need]));
    setErrors((current) => ({ ...current, needs: undefined }));
  };

  /** What's missing on a step, if anything */
  function check(at) {
    if (at === 1) {
      return {
        name: !values.name.trim() && "We’ll need your name.",
        brand: !values.brand.trim() && "Which brand or company is this for?",
        email: !isEmail(values.email) && "Enter an email we can reply to.",
      };
    }
    if (at === 2) return { needs: !needs.length && "Pick at least one, or “Not sure yet”." };
    return {};
  }

  // A step's first field, for keyboards and screen readers, once it shows
  const focusStep = () =>
    requestAnimationFrame(() => formRef.current?.querySelector("[data-step-first]")?.focus({ preventScroll: true }));

  function next() {
    const found = check(step);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setStep((current) => current + 1);
    focusStep();
  }

  function back() {
    setErrors({});
    setStep((current) => current - 1);
    focusStep();
  }

  async function send(event) {
    event.preventDefault();
    if (step < STEPS) return next();
    if (status === "sending") return;
    if (navigator.onLine === false) {
      setFailure("You seem to be offline. Check your connection and try again.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const honeypot = new FormData(formRef.current).get("company");
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, needs, budget, source, company: honeypot }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error);
      setStatus("sent");
    } catch (error) {
      setFailure(
        `${error.message || "That didn’t go through."} Try again in a moment${email ? `, or write to us at ${email}` : ""}.`,
      );
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-title">
          <ScrambleReveal lines={["Thank you. It’s with us."]} />
        </h2>
        <p className="max-w-md text-body text-mist">
          We read every message ourselves and will be in touch soon. Until then, have a look at our work.
        </p>
        <Button href="/work" className="mt-2">
          See our work
        </Button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={send} noValidate className="flex grow flex-col">
      {/* Back to the question (ContactPaths), then where you are: the step, and three bars */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {lead}
        <div className="flex items-center gap-3">
          <p className="text-label text-paper/60" aria-live="polite">
            Step {step} of {STEPS}
          </p>
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: STEPS }, (_, index) => (
              <span
                key={index}
                className={cn("h-0.5 w-6 transition-colors duration-300", index < step ? "bg-brand" : "bg-paper/25")}
              />
            ))}
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        {step === 1 && (
          <fieldset className="flex flex-col gap-6">
            <legend className="h6 mb-6">Who are you?</legend>
            <Field
              data-step-first
              name="name"
              label="Name *"
              autoComplete="name"
              maxLength={200}
              value={values.name}
              onChange={change}
              error={errors.name}
            />
            <Field
              name="brand"
              label="Brand or company *"
              autoComplete="organization"
              maxLength={200}
              value={values.brand}
              onChange={change}
              error={errors.brand}
            />
            <Field
              name="email"
              label="Email *"
              type="email"
              autoComplete="email"
              maxLength={200}
              value={values.email}
              onChange={change}
              error={errors.email}
            />
            <Field
              name="phone"
              label="Phone"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              value={values.phone}
              onChange={change}
            />
          </fieldset>
        )}

        {step === 2 && (
          <>
            <fieldset aria-describedby={errors.needs ? "brief-needs-error" : undefined}>
              <legend className="h6">What do you need? *</legend>
              <p className="mt-1 text-caption text-paper/60">Pick one or more.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {projectKinds.map((kind, index) => (
                  <Chip
                    key={kind}
                    data-step-first={index === 0 ? "" : undefined}
                    picked={needs.includes(kind)}
                    onClick={() => toggleNeed(kind)}
                  >
                    {kind}
                  </Chip>
                ))}
              </div>
              {errors.needs && (
                <p id="brief-needs-error" className="mt-2 text-caption text-glint">
                  {errors.needs}
                </p>
              )}
            </fieldset>
            <Field
              name="about"
              label="Tell us a little about it"
              textarea
              rows={3}
              maxLength={5000}
              value={values.about}
              onChange={change}
            />
          </>
        )}

        {step === 3 && (
          <>
            <fieldset>
              <legend className="h6">Rough budget?</legend>
              <div className="mt-4 flex flex-wrap gap-2">
                {budgets.map((item, index) => (
                  <Chip
                    key={item}
                    data-step-first={index === 0 ? "" : undefined}
                    picked={budget === item}
                    onClick={() => setBudget(budget === item ? "" : item)}
                  >
                    {item}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="h6">How did you find us?</legend>
              <div className="mt-4 flex flex-wrap gap-2">
                {sources.map((item) => (
                  <Chip key={item} picked={source === item} onClick={() => setSource(source === item ? "" : item)}>
                    {item}
                  </Chip>
                ))}
              </div>
            </fieldset>
          </>
        )}
      </div>

      {/* Hidden from people, filled in by bots — the API quietly drops those */}
      <div aria-hidden="true" className="hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === "error" && (
        <p role="alert" className="mt-6 text-caption text-glint">
          {failure}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-end gap-x-6 gap-y-3 pt-stack">
        {step === STEPS && privacy && (
          <p className="mr-auto text-caption text-paper/60">
            By sending this, you agree to our{" "}
            <NavLink href={privacy.href} className="underline underline-offset-2 hover:text-paper">
              {privacy.label}
            </NavLink>
            .
          </p>
        )}
        {step > 1 && (
          <button type="button" onClick={back} className="text-cta text-paper/70 transition-colors hover:text-paper">
            Previous
          </button>
        )}
        <Button type="submit" disabled={status === "sending"}>
          {step < STEPS ? "Next" : status === "sending" ? "Sending…" : "Send"}
        </Button>
      </div>
    </form>
  );
}
