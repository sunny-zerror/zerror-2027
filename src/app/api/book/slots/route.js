import { getSlots } from "@/lib/booking";

/* The contact page's "Schedule a call" calendar: a month's open times (src/lib/booking.js) — ?timeZone=&month=&fresh= */

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const { status, body } = await getSlots({
    month: searchParams.get("month") || undefined,
    timeZone: searchParams.get("timeZone") || undefined,
    fresh: searchParams.has("fresh"),
  });
  return Response.json(body, { status });
}
