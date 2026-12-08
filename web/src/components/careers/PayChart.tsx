import { PAY, PAY_MAX, baht, payRows, type Career } from "@/lib/careers";

/** Pay in three countries on one baht-a-month axis shared by every career. A bar is a starter-to-experienced range; a dot is a median. */
export function PayChart({ c }: { c: Career }) {
  const rows = payRows(c);
  const ticks = [0, PAY_MAX / 2, PAY_MAX];
  const pct = (v: number) => `${(v / PAY_MAX) * 100}%`;
  return (
    <figure className="pay">
      <figcaption className="note">Before tax, converted to baht a month. Same scale on every career page.</figcaption>
      <ul className="payrows">
        {rows.map((r) => (
          <li key={r.k}>
            <div className="paylab"><b>{PAY[r.k].name}</b><span className="note">{"none" in r ? PAY[r.k].src : r.label}</span></div>
            <div className="paytrack" role="img" aria-label={"none" in r ? `${PAY[r.k].name}: no official figure` : `${PAY[r.k].name}: ${r.text}, about ${baht(r.lo)}${r.hi > r.lo ? `–${baht(r.hi)}` : ""} a month`}>
              {ticks.map((t) => <i key={t} className="paygrid" style={{ left: pct(t) }} />)}
              {"none" in r ? null : r.hi > r.lo
                ? <span className="payrange" style={{ left: pct(r.lo), width: `calc(${pct(r.hi - r.lo)})` }} title={`${baht(r.lo)}–${baht(r.hi)} a month`} />
                : <span className={`paydot${r.plus ? " plus" : ""}`} style={{ left: pct(r.lo) }} title={`${baht(r.lo)} a month${r.plus ? " or more" : ""}`} />}
            </div>
            <div className="payval">
              {"none" in r ? <span className="note">{r.text}</span> : <><b>{baht(r.lo)}{r.hi > r.lo ? `–${baht(r.hi)}` : ""}{r.plus ? "+" : ""}</b><span className="note">{r.text} · <a className="lnk" href={r.url} target="_blank" rel="noopener noreferrer">source</a></span></>}
            </div>
          </li>
        ))}
      </ul>
      <div className="payaxis" aria-hidden="true">{ticks.map((t) => <span key={t} style={{ left: pct(t) }}>{t ? baht(t) : "฿0"}</span>)}</div>
      <p className="note paykey"><span className="payrange demo" /> UK: starter to experienced <span className="paydot demo" /> USA and Australia: median (half earn more, half less)</p>
    </figure>
  );
}
