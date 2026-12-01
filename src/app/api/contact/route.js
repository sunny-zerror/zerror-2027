import { emailEnquiry } from "@/lib/mail";
import { clip, isEmail } from "@/utils/validate";

/* Contact form → email (SMTP settings: src/lib/mail.js) */

const LIMITS = { name: 200, email: 200, phone: 40, message: 5000 };

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden "company" field: answer as if it worked, send nothing
  if (body.company) return Response.json({ ok: true });

  const fields = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clip(body[key], max)]));

  if (!fields.name || !isEmail(fields.email) || !fields.message) {
    return Response.json({ ok: false, error: "Please add your name, a valid email and a message." }, { status: 400 });
  }

  return emailEnquiry({
    tag: "contact",
    subject: `New enquiry from ${fields.name}`,
    replyTo: fields.email,
    rows: [
      ["Name", fields.name],
      ["Email", fields.email],
      ["Phone", fields.phone],
      ["Message", fields.message],
    ],
  });
}
