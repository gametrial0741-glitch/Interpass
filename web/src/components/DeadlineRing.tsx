/** Countdown ring: fills up as the deadline gets closer (over `span` days); red and pulsing in the last 7 days. */
export function DeadlineRing({ days, span = 90, size = 52 }: { days: number; span?: number; size?: number }) {
  const r = 21, c = 2 * Math.PI * r;
  const filled = days < 0 ? 1 : 1 - Math.min(days, span) / span;
  const urgent = days >= 0 && days <= 7;
  const label = days < 0 ? "Deadline passed" : days === 0 ? "Deadline today" : `${days} ${days === 1 ? "day" : "days"} left`;
  return (
    <span className={`dring${urgent ? " urgent" : ""}${days < 0 ? " past" : ""}`} style={{ width: size, height: size }} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 50 50" aria-hidden="true">
        <circle className="rbg" cx="25" cy="25" r={r} />
        <circle className="rfg" cx="25" cy="25" r={r} style={{ strokeDasharray: c, "--c": c, "--off": c * (1 - filled) } as React.CSSProperties} />
      </svg>
      <b aria-hidden="true">{days < 0 ? "—" : days}</b>
    </span>
  );
}
