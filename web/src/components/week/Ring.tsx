/** Small progress ring with a label in the middle (week strip, cards). */
export function Ring({ value, size = 40, label, title }: { value: number; size?: number; label: React.ReactNode; title?: string }) {
  const r = 20, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  return (
    <span className={`pring${v >= 1 ? " full" : ""}`} style={{ width: size, height: size }} title={title}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="rbg" cx="24" cy="24" r={r} />
        {v > 0 && <circle className="rfg" cx="24" cy="24" r={r} style={{ strokeDasharray: c, "--c": c, "--off": c * (1 - v) } as React.CSSProperties} />}
      </svg>
      <b>{label}</b>
    </span>
  );
}
