"use client";
import { useEffect, useState } from "react";
import { TIER_INFO } from "@/lib/slots";
import { type Api, fmtSlot, fmtTime } from "./ui";

const Stars = ({ n }: { n: number }) => <span className="wpa-stars" aria-label={`${n} star`}>{"★".repeat(n)}<span>{"★".repeat(5 - n)}</span></span>;

/** Ratings customers gave from the "kaisi lagi reading?" mail, plus the Google review link for happy customers. */
export default function Feedback({ api, onNote }: { api: Api; onNote: (m: string) => void }) {
  const [d, setD] = useState<any>(null), [url, setUrl] = useState(""), [only, setOnly] = useState(0), [busy, setBusy] = useState("");
  const load = () => api("/api/admin/feedback").then((j) => { setD(j); setUrl(j.reviewUrl || ""); });
  useEffect(() => { load(); }, []);
  if (!d) return <p>Load ho raha hai…</p>;
  const items: any[] = d.items || [], avg = items.length ? items.reduce((s, f) => s + f.rating, 0) / items.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => [n, items.filter((f) => f.rating === n).length] as const);
  const list = only === -1 ? items.filter((f) => f.published) : only ? items.filter((f) => f.rating === only) : items;
  const liveCount = items.filter((f) => f.published).length;
  const publish = async (f: any, on: boolean) => {
    setBusy(f.bid);
    const j = await api("/api/admin/feedback", "PATCH", { bid: f.bid, published: on });
    setBusy("");
    if (j.ok) { setD({ ...d, items: items.map((x) => (x.bid === f.bid ? { ...x, published: on } : x)) }); onNote(on ? "Review website par dikhega ✓ (5 minute mein update)" : "Review website se hata diya ✓ (5 minute mein update)"); }
    else onNote(j.error || "Update nahi hua");
  };
  const save = async () => { const j = await api("/api/admin/feedback", "PUT", { reviewUrl: url }); onNote(j.ok ? "Review link save ho gaya ✓" : j.error || "Save nahi hua"); };
  return (<>
    <div className="wpa-cols">
      <div className="wpa-postbox"><h2>⭐ Rating</h2><div className="inside">
        <p style={{ fontSize: 28, margin: "12px 0 4px", color: "#1d2327" }}>{items.length ? avg.toFixed(1) : "—"} <small className="wpa-muted" style={{ fontSize: 14 }}>/ 5 · {items.length} feedback</small></p>
        {dist.map(([n, c]) => <div key={n} className="wpa-hbar" style={{ margin: "6px 0" }}><div className="lbl"><a onClick={() => setOnly(only === n ? 0 : n)}>{n} ★{only === n ? " (filter on)" : ""}</a><span>{c}</span></div>
          <div className="track"><div className="fill" style={{ width: `${items.length ? (c / items.length) * 100 : 0}%`, background: "#dba617" }} /></div></div>)}
      </div></div>
      <div className="wpa-postbox"><h2>🌐 Website par reviews</h2><div className="inside">
        <p style={{ fontSize: 28, margin: "12px 0 4px", color: "#1d2327" }}>{liveCount} <small className="wpa-muted" style={{ fontSize: 14 }}>review website par live</small></p>
        <p>Neeche table mein <b>&quot;Website par dikhayein&quot;</b> dabane par wahi review main website (thedivinetarotonline.com) ke &quot;Voices of the Illuminated&quot; section mein dikhega. Sirf wahi reviews dikhte hain jo aap chunte hain.</p>
        <p className="description">Website par sirf pehla naam + surname ka pehla akshar (jaise &quot;Priya S.&quot;), stars aur comment dikhta hai — email kabhi nahi. Publish se pehle comment padh lein (phone number ya personal baat na ho). Badlav 5 minute mein website par aata hai.</p>
        <p><a onClick={() => setOnly(only === -1 ? 0 : -1)}>{only === -1 ? "Sab feedback dikhayein" : "Sirf live reviews dikhayein"}</a></p>
      </div></div>
      <div className="wpa-postbox"><h2>Google review link</h2><div className="inside">
        <p>Jo customer 4 ya 5 star dete hain, unhe thank-you page par &quot;Google par review dein&quot; button dikhta hai. Google Business Profile ka &quot;Get more reviews&quot; link yahan daalein.</p>
        <p><input className="wide" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://g.page/r/…/review" /></p>
        <p><button className="wpa-btn primary" onClick={save}>Save</button> {!url && <span className="wpa-muted">Khaali = button nahi dikhega</span>}</p>
        <p className="description">Reading ke ~1 din baad customer ko feedback mail apne aap jaata hai (No-show aur Refunded walon ko nahi).</p>
      </div></div>
    </div>
    <table className="wpa-table">
      <thead><tr><th style={{ width: 110 }}>Rating</th><th>Customer</th><th>Comment</th><th style={{ width: 180 }}>Reading</th><th style={{ width: 190 }}>Website</th></tr></thead>
      <tbody>
        {!list.length && <tr><td colSpan={5}>{only === -1 ? "Abhi koi review website par live nahi hai." : "Abhi koi feedback nahi."}</td></tr>}
        {list.map((f) => <tr key={f.bid}><td><Stars n={f.rating} /></td>
          <td><b>{f.name || "—"}</b><div className="wpa-muted">{f.email}</div></td>
          <td style={{ whiteSpace: "pre-wrap" }}>{f.comment || <span className="wpa-muted">—</span>}<div className="wpa-muted" style={{ fontSize: 12 }}>{fmtTime(f.updatedAt || f.at)}</div></td>
          <td>{fmtSlot(f.slot)}<div className="wpa-muted">{TIER_INFO[f.tier as keyof typeof TIER_INFO]?.name}</div></td>
          <td>{!String(f.comment || "").trim() ? <span className="wpa-muted">Comment nahi hai</span>
            : f.published ? <><b style={{ color: "#00a32a" }}>✓ Website par live</b><div><button className="wpa-btn" disabled={busy === f.bid} onClick={() => publish(f, false)}>Website se hatayein</button></div></>
            : <button className="wpa-btn primary" disabled={busy === f.bid} onClick={() => publish(f, true)}>{busy === f.bid ? "…" : "Website par dikhayein"}</button>}</td></tr>)}
      </tbody>
    </table>
  </>);
}
