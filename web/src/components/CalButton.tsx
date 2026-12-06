"use client";
import { useState } from "react";
import { downloadIcs, type CalItem } from "@/lib/ics";

/** "Add to my calendar" button that saves an .ics file with reminders 7 days and 1 day before. */
export function CalButton({ items, name, label = "Add to my calendar", className = "ghost" }: { items: CalItem[]; name: string; label?: string; className?: string }) {
  const [msg, setMsg] = useState("");
  if (!items.length) return null;
  return (
    <span className="calbtn">
      <button className={className} onClick={() => setMsg(downloadIcs(items, name) ? `Saved ${items.length} date${items.length > 1 ? "s" : ""}. Open the file to add them, with reminders 7 days and 1 day before.` : "Your browser blocked the download.")}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5" /></svg>
        {label}
      </button>
      {msg && <span className="note" role="status">{msg}</span>}
    </span>
  );
}
