import { budgets, sources } from "@/data/contactBrief";
import { projectKinds } from "@/data/projectKinds";
import { emailEnquiry } from "@/lib/mail";
import { clip, isEmail } from "@/utils/validate";

/* The contact page's brief → email (SMTP settings: src/lib/mail.js) */

const LIMITS = { name: 200, brand: 200, email: 200, phone: 40, about: 5000 };

/** A choice only if it's one of the form's own */
const oneOf = (value, list) => (list.includes(value) ? value : "");

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden "company" field: answer as if it worked, send nothing
  if (body.company) return Response.json({ ok: true });

  const fields = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clip(body[key], max)]));
  const needs = (Array.isArray(body.needs) ? body.needs : []).filter((need) => projectKinds.includes(need));

  if (!fields.name || !fields.brand || !isEmail(fields.email) || !needs.length) {
    return Response.json(
      { ok: false, error: "Please add your name, brand, a valid email and what you need." },
      { status: 400 },
    );
  }

  return emailEnquiry({
    tag: "contact",
    subject: `New brief from ${fields.name} (${fields.brand})`,
    replyTo: fields.email,
    rows: [
      ["Name", fields.name],
      ["Brand or company", fields.brand],
      ["Email", fields.email],
      ["Phone", fields.phone],
      ["Needs", needs.join(", ")],
      ["About it", fields.about],
      ["Budget", oneOf(body.budget, budgets)],
      ["Found us through", oneOf(body.source, sources)],
    ],
  });
}
