import { projectKinds } from "@/data/projectKinds";
import { emailEnquiry } from "@/lib/mail";
import { clip, isEmail } from "@/utils/validate";

/* "Start a project" (the header menu's form) → email (SMTP settings: src/lib/mail.js) */

const LIMITS = { name: 200, email: 200, company: 200, details: 5000 };

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden "website" field: answer as if it worked, send nothing
  if (body.website) return Response.json({ ok: true });

  const fields = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clip(body[key], max)]));
  const kinds = (Array.isArray(body.kinds) ? body.kinds : []).filter((kind) => projectKinds.includes(kind));

  if (!kinds.length || !fields.name || !isEmail(fields.email)) {
    return Response.json(
      { ok: false, error: "Please pick a kind of project, and add your name and a valid email." },
      { status: 400 },
    );
  }

  return emailEnquiry({
    tag: "project",
    subject: `New project enquiry from ${fields.name}`,
    replyTo: fields.email,
    rows: [
      ["Name", fields.name],
      ["Email", fields.email],
      ["Company", fields.company],
      ["Project", kinds.join(", ")],
      ["Details", fields.details],
    ],
  });
}
