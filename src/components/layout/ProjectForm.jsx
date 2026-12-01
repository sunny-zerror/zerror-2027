"use client";

import { useState } from "react";
import NavLink from "@/components/ui/NavLink";
import PixelButton from "@/components/ui/PixelButton";
import { navigation, siteConfig } from "@/config/site";
import { projectKinds } from "@/data/projectKinds";
import { cn } from "@/utils/cn";
import { isEmail } from "@/utils/validate";

const FIELD =
  "w-full border-b border-paper/20 bg-transparent py-1.5 text-body text-paper outline-none transition-colors duration-300 placeholder:text-paper/30 focus:border-paper aria-invalid:border-paper";

const CHECKS = {
  kinds: "Pick at least one, or “Not sure yet”.",
  name: "We’ll need your name.",
  email: "That email doesn’t look quite right.",
};

/** A field's label, input and — when it needs another look — what's wrong */
function Field({ name, label, error, textarea = false, ...props }) {
  const Input = textarea ? "textarea" : "input";
  return (
    <label className="flex flex-col text-paper/80">
      {label}
      <Input
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `project-${name}-error` : undefined}
        className={cn(FIELD, textarea && "resize-none")}
        {...props}
      />
      {error && (
        <span id={`project-${name}-error`} className="mt-1 text-caption text-paper">
          {error}
        </span>
      )}
    </label>
  );
}

/**
 * "Start a project", inside the header menu: what kind, who's asking, the details. Posts to
 * src/app/api/project/route.js, which emails it. `onCancel` goes back to the menu, `onDone` closes it.
 */
export default function ProjectForm({ onCancel, onDone }) {
  const [kinds, setKinds] = useState([]);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [failure, setFailure] = useState("");
  const privacy = navigation.legal.find((link) => link.href.includes("privacy"));

  function toggleKind(kind) {
    setKinds((current) => (current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind]));
    setErrors((current) => ({ ...current, kinds: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;

    const data = Object.fromEntries(new FormData(event.currentTarget));
    const found = {
      kinds: !kinds.length && CHECKS.kinds,
      name: !data.name.trim() && CHECKS.name,
      email: !isEmail(data.email) && CHECKS.email,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    if (navigator.onLine === false) {
      setFailure("You seem to be offline. Check your connection and try again.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, kinds }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error);
      setStatus("sent");
    } catch (error) {
      const email = siteConfig.contact.email;
      setFailure(
        `${error.message || "That didn’t go through."} Try again in a moment${email ? `, or write to us at ${email}` : ""}.`,
      );
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-4 p-6">
        <p className="text-body-lg">Thank you. It’s with us.</p>
        <p className="text-paper/80">We read every message ourselves and will be in touch soon.</p>
        <PixelButton variant="outline" onClick={onDone} className="mt-2">
          Close
        </PixelButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-paper/80">What kind of project?</legend>
        <div className="flex flex-wrap gap-1">
          {projectKinds.map((kind) => {
            const picked = kinds.includes(kind);
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={picked}
                onClick={() => toggleKind(kind)}
                className={cn(
                  "rounded border px-3 py-1.5 text-caption transition-colors duration-200",
                  picked ? "border-paper bg-paper text-ink" : "border-paper/20 hover:bg-paper/10",
                )}
              >
                {kind}
              </button>
            );
          })}
        </div>
        {errors.kinds && <span className="text-caption">{errors.kinds}</span>}
      </fieldset>

      <Field
        name="name"
        label="What’s your name?"
        placeholder="Jane Doe"
        autoComplete="name"
        maxLength={200}
        error={errors.name}
      />
      <Field
        name="email"
        type="email"
        label="Your email"
        placeholder="you@company.com"
        autoComplete="email"
        maxLength={200}
        error={errors.email}
      />
      <Field
        name="company"
        label={
          <span>
            What is your company’s name? <span className="text-paper/40">(optional)</span>
          </span>
        }
        placeholder="Acme Inc."
        autoComplete="organization"
        maxLength={200}
      />
      <Field
        name="details"
        label="What should we know?"
        placeholder="Goals, timeline, budget — whatever you’ve got"
        textarea
        rows={6}
        maxLength={5000}
      />

      {/* Honeypot: hidden from people, filled in by bots — the API quietly drops those */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === "error" && (
        <p role="alert" className="text-caption">
          {failure}
        </p>
      )}

      <div className="mt-2 flex gap-3 *:flex-1">
        <PixelButton onClick={onCancel}>Cancel</PixelButton>
        <PixelButton type="submit" disabled={status === "sending"} aria-busy={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send"}
        </PixelButton>
      </div>

      {privacy && (
        <p className="text-caption text-paper/50">
          By sending this, you agree to our{" "}
          <NavLink href={privacy.href} onClick={onDone} className="underline underline-offset-2 hover:text-paper">
            {privacy.label}
          </NavLink>
          .
        </p>
      )}
    </form>
  );
}
