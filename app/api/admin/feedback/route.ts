import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminFrom } from "@/lib/adminAuth";
import { logActivity } from "@/lib/activity";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

/** Customer feedback (latest 500) + the Google review link shown to happy (4–5 star) customers.
 *  PATCH { bid, published } picks which reviews appear on the main website (public list: /api/reviews). */
export async function GET(req: Request) {
  if (!(await adminFrom(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const s = await db.collection("feedback").orderBy("at", "desc").limit(500).get();
  const site = (await db.doc("config/site").get()).data();
  return NextResponse.json({ items: s.docs.map((d) => d.data()), reviewUrl: site?.reviewUrl || "" });
}

export async function PUT(req: Request) {
  const who = await adminFrom(req);
  if (!who) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = String((await req.json().catch(() => ({})))?.reviewUrl || "").trim().slice(0, 500);
  if (url && !/^https:\/\/[^\s]+$/.test(url)) return NextResponse.json({ error: "Link https:// se shuru hona chahiye." }, { status: 400 });
  await db.doc("config/site").set({ reviewUrl: url, updatedAt: Date.now() }, { merge: true });
  await logActivity(who, "Google review link badla", url || "(hataya)");
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const who = await adminFrom(req);
  if (!who) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const bid = String(b?.bid || ""), published = b?.published === true;
  if (!/^[A-Za-z0-9]{8,20}$/.test(bid)) return NextResponse.json({ error: "Feedback nahi mila." }, { status: 400 });
  const ref = db.doc(`feedback/${bid}`), f = (await ref.get()).data();
  if (!f) return NextResponse.json({ error: "Feedback nahi mila." }, { status: 404 });
  if (published && !String(f.comment || "").trim()) return NextResponse.json({ error: "Bina comment wala feedback website par nahi dikh sakta." }, { status: 400 });
  await ref.set({ published, publishedAt: published ? Date.now() : null, publishedBy: published ? who : null }, { merge: true });
  await logActivity(who, published ? "Review website par dikhaya" : "Review website se hataya", `${f.name || "Customer"} · ${f.rating}★`);
  return NextResponse.json({ ok: true, published });
}
