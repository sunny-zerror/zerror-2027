import { careerRoles, resume } from "@/data/careers";
import { emailEnquiry } from "@/lib/mail";
import { clip, isEmail } from "@/utils/validate";

/* Join us (About) → email, with the resume attached (SMTP settings: src/lib/mail.js) */

const LIMITS = { firstName: 100, lastName: 100, role: 40, portfolio: 500, email: 200, phone: 40, about: 3000 };

export async function POST(request) {
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });

  // Bots fill the hidden "website" field: answer as if it worked, send nothing
  if (form.get("website")) return Response.json({ ok: true });

  const fields = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clip(form.get(key), max)]));
  const valid =
    fields.firstName &&
    fields.lastName &&
    careerRoles.includes(fields.role) &&
    /^https?:\/\/\S+\.\S+/.test(fields.portfolio) &&
    isEmail(fields.email) &&
    fields.phone.replace(/\D/g, "").length >= 7;
  if (!valid) {
    return Response.json({ ok: false, error: "Please fill in every field marked *." }, { status: 400 });
  }

  // The resume, when there is one: a PDF or Word file, up to 5 MB
  const file = form.get("resume");
  const attachments = [];
  if (file && typeof file === "object" && file.size > 0) {
    if (!resume.types[file.type] || file.size > resume.maxSize) {
      return Response.json({ ok: false, error: "Attach a PDF or Word file up to 5 MB." }, { status: 400 });
    }
    attachments.push({
      filename: clip(file.name, 120) || "resume",
      content: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });
  }

  const name = `${fields.firstName} ${fields.lastName}`;
  return emailEnquiry({
    tag: "join",
    subject: `Application (${fields.role}) from ${name}`,
    replyTo: fields.email,
    attachments,
    rows: [
      ["Name", name],
      ["Role", fields.role],
      ["Work", fields.portfolio],
      ["Email", fields.email],
      ["Phone", fields.phone],
      ["About", fields.about],
      ["Resume", attachments.length ? attachments[0].filename : "Not attached"],
    ],
  });
}
