import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tierInfo } from "@/lib/slots";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

/** Show only the first name and the initial of the last name on the public site. */
function shortName(full: string) {
  const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  const first = parts[0].slice(0, 30);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
}

/**
 * Public list of reviews that an admin chose to publish (Admin → Feedback → "Website par dikhayein").
 * Read server-side by the main website (thedivinetarotonline.com) for its testimonials section.
 * Never returns email, booking ID or slot.
 */
export async function GET() {
  try {
    const s = await db.collection("feedback").where("published", "==", true).limit(60).get();
    const reviews = s.docs
      .map((d) => d.data())
      .filter((f) => String(f.comment || "").trim())
      .sort((a, b) => (b.publishedAt || b.at || 0) - (a.publishedAt || a.at || 0))
      .slice(0, 30)
      .map((f) => ({
        name: shortName(f.name),
        rating: Math.min(5, Math.max(1, Math.round(Number(f.rating) || 5))),
        comment: String(f.comment).trim().slice(0, 500),
        reading: tierInfo(f.tier).name,
        at: f.at || null,
      }));
    return NextResponse.json({ reviews }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("[reviews] failed", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
