import nodemailer from "nodemailer";
import { siteConfig } from "@/config/site";

/*
 * Form → email, for the API routes (contact, project). Settings come from .env.local (or the
 * host's env vars) and stay on the server: never prefix them with NEXT_PUBLIC_, which would
 * ship them to every visitor's browser.
 */

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Emails `rows` ([label, value] pairs — empty ones are left out) to the studio, with replies
 * going to the sender, and answers the form: { ok: true }, or { ok: false, error } with a status.
 * `attachments` (nodemailer's: { filename, content, contentType }) go with it — a resume, say.
 * `tag` prefixes server log lines.
 */
export async function emailEnquiry({ subject, replyTo, rows, attachments = [], tag }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO } = process.env;
  const to = CONTACT_TO || siteConfig.contact.email;

  if (!SMTP_USER || !SMTP_PASS || !to) {
    console.error(`[${tag}] Set SMTP_USER, SMTP_PASS and CONTACT_TO (see .env.example).`);
    return Response.json({ ok: false, error: "The form isn't connected yet." }, { status: 503 });
  }

  const port = Number(SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  const filled = rows.filter(([, value]) => value);

  try {
    await transporter.sendMail({
      from: { name: `${siteConfig.name} website`, address: SMTP_USER },
      to,
      replyTo,
      subject: subject.replace(/[\r\n]+/g, " "),
      attachments,
      text: filled.map(([label, value]) => `${label}: ${value}`).join("\n\n"),
      html: `<table cellpadding="10" style="border-collapse:collapse;font-family:Arial,sans-serif">${filled
        .map(
          ([label, value]) =>
            `<tr><td style="border:1px solid #ddd"><strong>${label}</strong></td><td style="border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
        )
        .join("")}</table>`,
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error(`[${tag}]`, error);
    return Response.json({ ok: false, error: "Your message couldn't be sent just now." }, { status: 500 });
  }
}
