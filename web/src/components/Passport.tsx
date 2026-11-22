"use client";
import { useEffect, useRef, useState } from "react";
import { fmtParts } from "@/lib/dates";
import { burst, reducedMotion, takeFreshStamp, useToday, useUserState } from "@/lib/store";

export function Passport({ stamps, serverToday }: { stamps: { label: string; color: string }[]; serverToday: string }) {
  const { state } = useUserState();
  const today = useToday(serverToday);
  const card = useRef<HTMLDivElement>(null);
  const [fresh, setFresh] = useState(false);
  const [entry, setEntry] = useState(false);
  const total = state.stamps.length;
  const n = total % 8 || (total ? 8 : 0), full = total ? Math.floor((total - 1) / 8) : 0;

  // Stamp-drop + card thud when a stamp was just earned; confetti when the page fills (brief §14).
  useEffect(() => {
    if (!takeFreshStamp()) return;
    setFresh(true);
    const el = card.current;
    if (el && !reducedMotion()) {
      el.classList.remove("thud"); void el.offsetWidth; el.classList.add("thud");
      if (n === 8) setTimeout(() => burst(el, 36), 450);
    }
  }, [total, n]);

  // "INTERPASS + date" entry stamp, once per browser session.
  useEffect(() => {
    try { if (!sessionStorage.getItem("ip-entry")) { sessionStorage.setItem("ip-entry", "1"); setEntry(true); } } catch {}
  }, []);

  const [d, m] = fmtParts(today);
  return (
    <div className="pass" ref={card} aria-live="polite">
      <div className={`entry${entry ? " go" : ""}`} aria-hidden="true">INTERPASS<br />{d} {m}<br />ENTERED</div>
      <div className="passhead"><h3>Reader passport</h3><span>{n}/8 stamps{full ? ` · ${full} full ${full === 1 ? "book" : "books"}` : ""}</span></div>
      <div className="slots">
        {stamps.map((s, i) => i < n
          ? <div key={i} className={`slot on${fresh && i === n - 1 ? " new" : ""}`} style={{ "--c": s.color, "--r": `${((i * 37) % 17) - 8}deg` } as React.CSSProperties}>{s.label}<small>Done</small></div>
          : <div key={i} className="slot">{i + 1}</div>)}
      </div>
      <div className="passfoot">
        <span>{n === 8 ? "Page full: you earned the “Full Passport” badge. Keep going to start a new page"
          : total ? `${8 - n} more to fill the page` : "Read a story or answer a quiz to earn your first stamp · 8 stamps earns the “Full Passport” badge"}</span>
        <div className="meter"><i style={{ width: `${(n / 8) * 100}%` }} /></div>
      </div>
    </div>
  );
}
