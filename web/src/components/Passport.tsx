"use client";
import { UI } from "@/lib/i18n";
import { useUserState } from "@/lib/store";
import type { Lang } from "@/lib/types";

export function Passport({ stamps, lang }: { stamps: { label: string; color: string }[]; lang: Lang }) {
  const { state } = useUserState(), t = UI[lang];
  const total = state.stamps.length;
  const n = total % 8 || (total ? 8 : 0), full = total ? Math.floor((total - 1) / 8) : 0;
  return (
    <div className="pass" aria-live="polite">
      <div className="passhead"><h3>{t.passport}</h3><span>{t.stampsOf(n, full)}</span></div>
      <div className="slots">
        {stamps.map((s, i) => i < n
          ? <div key={i} className="slot on" style={{ "--c": s.color, "--r": `${((i * 37) % 17) - 8}deg` } as React.CSSProperties}>{s.label}<small>{t.done}</small></div>
          : <div key={i} className="slot">{i + 1}</div>)}
      </div>
      <div className="passfoot">
        <span>{n === 8 ? t.passFull : total ? t.passLeft(8 - n) : t.passStart}</span>
        <div className="meter"><i style={{ width: `${(n / 8) * 100}%` }} /></div>
      </div>
    </div>
  );
}
