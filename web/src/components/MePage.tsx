"use client";
import Link from "next/link";
import { fmtDate } from "@/lib/dates";
import { useUserState } from "@/lib/store";
import type { CalEvent, Lang } from "@/lib/types";

export function MePage({ lang, events, posts }: { lang: Lang; events: CalEvent[]; posts: { id: number; slug: string; t: string }[] }) {
  const { state } = useUserState();
  const th = lang === "th";
  const fl = state.follows.map((id) => events.find((e) => e.id === id)).filter((e) => !!e);
  const sv = state.saved.map((id) => posts.find((p) => p.id === id)).filter((p) => !!p);
  return (
    <div className="grid">
      <div className="card">
        <h3>{th ? "โปรไฟล์" : "Profile"}</h3>
        <p>{th ? "การเข้าสู่ระบบด้วย LINE / Google / อีเมล กำลังจะมา ตอนนี้ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น" : "LINE / Google / email sign-in is coming. For now your data stays in this browser only."}</p>
      </div>
      <div className="card"><h3>{th ? "สะสมแล้ว" : "Collected"}</h3><span className="big">{state.stamps.length}</span><p>{th ? "แสตมป์" : "stamps"}</p></div>
      <div className="card">
        <h3>{th ? "เดดไลน์ที่ติดตาม" : "Followed deadlines"}</h3>
        {fl.length ? <p>{fl.map((e) => { const [d, m] = fmtDate(e.date, lang); return <span key={e.id}>{d} {m}: {e.title}<br /></span>; })}</p>
          : <p>{th ? 'ยังไม่มี กด "ติดตาม" ในปฏิทิน' : "None yet — tap Follow in the calendar"}</p>}
      </div>
      <div className="card">
        <h3>{th ? "ข่าวที่บันทึก" : "Saved stories"}</h3>
        {sv.length ? sv.map((p) => <Link key={p.id} className="mini" style={{ textAlign: "left", display: "block", padding: "10px 0" }} href={`/${lang}/news/${p.slug}`}>{p.t}</Link>)
          : <p>{th ? 'ยังไม่มี กด "บันทึกไว้อ่าน" ในข่าว' : "None yet — tap Save on a story"}</p>}
      </div>
    </div>
  );
}
