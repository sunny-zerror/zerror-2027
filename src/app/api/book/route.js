import { createBooking } from "@/lib/booking";
import { clip, isEmail } from "@/utils/validate";

/* The contact page's "Schedule a call", its last step → a booking on the studio's Cal.com event (src/lib/booking.js) */

const LIMITS = { start: 40, timeZone: 80, name: 200, email: 200, brand: 200, topic: 2000 };

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden "website" field: answer as if it worked, book nothing
  if (body.website) return Response.json({ ok: true, booking: { uid: "", meetingUrl: "" } });

  const fields = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clip(body[key], max)]));

  if (!fields.start || !fields.name || !fields.brand || !isEmail(fields.email)) {
    return Response.json(
      { ok: false, error: "Please pick a time, and add your name, brand and a valid email." },
      { status: 400 },
    );
  }

  const result = await createBooking(fields);
  return Response.json(result.body, { status: result.status });
}
