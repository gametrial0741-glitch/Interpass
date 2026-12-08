"use client";
import Link from "next/link";
import { MyCareers } from "@/components/careers/Careers";
import { FamilyCard } from "@/components/family/Family";
import { useEffect, useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { dailyIcs, downloadText } from "@/lib/ics";
import { activeProfile, hashPin, saveProfile, setPin, signIn, signOut, useBangkokHour, useToday, useUserState, type ChildProfile } from "@/lib/store";
import { MONTHS, upcoming } from "@/lib/timeline";
import { SITE_URL } from "@/lib/site";
import { CheckIn } from "../week/CheckIn";
import { Reminders } from "../week/Reminders";
import { dayName } from "../week/Agenda";
import reading from "../../../../data/reading-list.json";
import { Eyebrow } from "../Eyebrow";

const YEARS = ["G6 / Y7", "G7 / Y8", "G8 / Y9", "G9 / Y10", "G10 / Y11", "G11 / Y12", "G12 / Y13"];
const CURRICULA = ["IGCSE", "IB MYP", "IB Diploma", "A-Level", "AP / US", "Thai curriculum", "Other"];
const initial = (n: string) => n.trim().charAt(0).toUpperCase() || "?";

/** Who's studying today? Pick your profile (and PIN, if set) or make one. Works on this device only. */
function SignIn() {
  const { state } = useUserState();
  const [who, setWho] = useState<ChildProfile | null>(null), [pin, setPinText] = useState(""), [err, setErr] = useState("");
  const [addPick, setAdding] = useState<boolean | null>(null);
  const adding = addPick ?? !state.profiles.length; // decided after the saved profiles load
  const [f, setF] = useState({ name: "", year: "", curriculum: "", pin: "" });
  const go = async (p: ChildProfile, code = "") => {
    if (p.pin && (await hashPin(code)) !== p.pin) { setErr("That PIN doesn’t match. Try again."); setPinText(""); return; }
    signIn(p.id);
  };
  const create = async () => {
    const p: ChildProfile = { id: Date.now().toString(36), name: f.name.trim().slice(0, 30), year: f.year, curriculum: f.curriculum, entry: "", countries: [], subjects: [], course: "", pin: /^\d{4}$/.test(f.pin) ? await hashPin(f.pin) : undefined };
    saveProfile(p); signIn(p.id);
  };
  return (
    <div className="signin panel">
      {who ? (
        <form className="pinbox" onSubmit={(e) => { e.preventDefault(); void go(who, pin); }}>
          <span className="avatar big">{initial(who.name)}</span>
          <h2>Hi {who.name}</h2>
          <label>Your 4-digit PIN<input inputMode="numeric" pattern="\d{4}" maxLength={4} autoFocus value={pin} autoComplete="off"
            onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); setPinText(v); setErr(""); if (v.length === 4) void go(who, v); }} className="pin" aria-describedby="pinerr" /></label>
          <p id="pinerr" className="note" role="alert" style={{ color: err ? "var(--warn)" : undefined }}>{err || "Type your PIN to open your page."}</p>
          <div className="row">
            <button type="button" className="mini" onClick={() => { setWho(null); setErr(""); setPinText(""); }}>← Not you?</button>
            <button type="button" className="mini" onClick={() => { if (confirm(`Forgot the PIN? This removes ${who.name}’s PIN so a new one can be set. Ask a parent first.`)) { setPin(who.id, undefined); signIn(who.id); } }}>Forgot PIN?</button>
          </div>
        </form>
      ) : adding ? (
        <form className="form f2" onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) void create(); }}>
          <h2 style={{ gridColumn: "1/-1" }}>Make your student page</h2>
          <label>Nickname<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={30} required autoFocus placeholder="e.g. Mint" /></label>
          <label>Year now<select value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}><option value="">Choose…</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label>Curriculum<select value={f.curriculum} onChange={(e) => setF({ ...f, curriculum: e.target.value })}><option value="">Choose…</option>{CURRICULA.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label>PIN (optional)<input inputMode="numeric" pattern="\d{4}" maxLength={4} value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, "") })} placeholder="4 digits" autoComplete="off" /></label>
          <div className="row" style={{ gridColumn: "1/-1" }}>
            <button className="pri" disabled={!f.name.trim()}>Start</button>
            {state.profiles.length > 0 && <button type="button" className="ghost" onClick={() => setAdding(false)}>Back</button>}
          </div>
          <p className="note" style={{ gridColumn: "1/-1", margin: 0 }}>A nickname is enough. Everything stays on this device.</p>
        </form>
      ) : (
        <>
          <h2>Who’s studying today?</h2>
          <div className="whos">
            {state.profiles.map((p) => (
              <button key={p.id} className="who" onClick={() => (p.pin ? setWho(p) : void go(p))}>
                <span className="avatar">{initial(p.name)}</span><b>{p.name}</b>
                <span className="note">{[p.year, p.curriculum].filter(Boolean).join(" · ") || "Student"}{p.pin ? " · 🔒" : ""}</span>
              </button>
            ))}
            <button className="who add" onClick={() => setAdding(true)}><span className="avatar">+</span><b>New student</b><span className="note">Make a page</span></button>
          </div>
        </>
      )}
      <p className="note" style={{ margin: 0 }}>Sign-in works on this device. Accounts that sync between phone and computer are coming later.</p>
    </div>
  );
}

/** Daily reminder: add a repeating event to the phone calendar, and/or a browser notice while InterPass is open. */
function DailyReminder({ today, open }: { today: string; open: number }) {
  const { state, setTool } = useUserState();
  const r = state.tools.remind ?? { time: "19:00", notify: false };
  const [msg, setMsg] = useState("");
  const perm = typeof Notification === "undefined" ? "unsupported" : Notification.permission;
  useEffect(() => {
    if (!r.notify || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const [h, m] = r.time.split(":").map(Number);
    const now = new Date(), thai = new Date(now.getTime() + 7 * 3600e3);
    const at = Date.UTC(thai.getUTCFullYear(), thai.getUTCMonth(), thai.getUTCDate(), h, m) - 7 * 3600e3;
    const wait = at - now.getTime(); if (wait < 0) return;
    const id = setTimeout(() => new Notification("InterPass: your daily check", { body: open ? `${open} things on today’s list.` : "Take a look at today’s plan.", icon: "/icon.png" }), wait);
    return () => clearTimeout(id);
  }, [r.notify, r.time, open]);
  const cal = () => downloadText(dailyIcs(r.time, "InterPass: daily check", "Open your student page to see today’s reminders, tasks and what’s coming up.", `${SITE_URL}/my`, today), "interpass-daily-reminder.ics")
    ? setMsg("Calendar file saved. Open it to add the daily reminder.") : setMsg("Your browser blocked the download.");
  return (
    <div className="panel mwcard">
      <div className="mwch"><h3>Daily reminder</h3><span className="note">Thai time</span></div>
      <label className="row" style={{ gap: 10 }}>Remind me at<input type="time" value={r.time} onChange={(e) => e.target.value && setTool("remind", { ...r, time: e.target.value })} /></label>
      <button className="pri" onClick={cal}>Add to my phone calendar</button>
      <p className="note" style={{ margin: 0 }}>Best option: your calendar reminds you every day, even when InterPass is closed.</p>
      {perm !== "unsupported" && (
        <label className="cbx">
          <input type="checkbox" checked={r.notify && perm === "granted"} disabled={perm === "denied"}
            onChange={async (e) => { if (e.target.checked && Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") { setMsg("Notifications are blocked in this browser."); return; } setTool("remind", { ...r, notify: e.target.checked }); }} />
          Also notify me in this browser <span className="note">(while InterPass is open)</span>
        </label>
      )}
      {msg && <p className="note" role="status" style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}

export function StudentHome({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday), hour = useBangkokHour();
  const { state, setTool } = useUserState();
  const t = state.tools, kid = activeProfile(state);
  const [pinOpen, setPinOpen] = useState(false), [newPin, setNewPin] = useState("");
  if (!state.signedIn || !kid || kid.id !== state.signedIn) return <SignIn />;

  const tasks = t.tasks ?? [];
  const todays = tasks.filter((x) => x.date === today);
  const carried = tasks.filter((x) => !x.done && x.date < today);
  const marks = upcoming(t.timeline, today, 2);
  const due = (t.apps ?? []).filter((a) => a.due >= today && daysBetween(today, a.due) <= 21).sort((a, b) => a.due.localeCompare(b.due));
  const answered = t.daily?.[today] != null;
  const wantId = Object.entries(t.reading ?? {}).find(([, v]) => v === "want")?.[0];
  const book = reading.books.find((b) => b.id === wantId);
  const open = todays.filter((x) => !x.done).length + (t.reminders ?? []).length + (answered ? 0 : 1);
  const greet = hour < 0 ? "Hello" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const tick = (id: string) => setTool("tasks", tasks.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));

  return (
    <div className="student">
      <div className="shero">
        <span className="avatar big">{initial(kid.name)}</span>
        <div>
          <Eyebrow trail="My page" today={today} /><h2>{greet}, <em>{kid.name}</em></h2>
          <p>{dayName(today)}, {fmtDate(today)} · {open ? `${open} things on today’s list` : "Today’s list is clear. Nice work!"}</p>
        </div>
        <div className="row" style={{ marginLeft: "auto" }}>
          {state.profiles.length > 1 && <button className="ghost" onClick={() => signOut()}>Switch student</button>}
          <button className="ghost" onClick={() => signOut()}>Sign out</button>
        </div>
      </div>

      <div className="sgrid">
        <div className="panel mwcard stoday">
          <div className="mwch"><h3>Today’s reminders</h3><span className="note">{fmtDate(today)}</span></div>
          <h4>Tasks today</h4>
          {todays.length ? todays.map((x) => (
            <div className={`task${x.done ? " done" : ""}`} key={x.id} style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
              <button className="tick" aria-pressed={x.done} aria-label={`${x.done ? "Untick" : "Tick"} ${x.title}`} onClick={() => tick(x.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg></button>
              <span className="ttitle">{x.title}</span><span className="note">{x.time ?? ""}</span>
            </div>
          )) : <p className="note" style={{ margin: 0 }}>No tasks for today. <Link href="/tools/my-week">Plan your day →</Link></p>}
          {carried.length > 0 && <p className="snote warn"><b>{carried.length} unfinished</b> from earlier days. <Link href="/tools/my-week">Move them to today →</Link></p>}

          <h4>On your timeline</h4>
          {t.timeline ? (marks.length ? <ul className="slist">{marks.map((e) => <li key={e.id}><span className="mo">{MONTHS[e.m]}</span>{e.title}</li>)}</ul>
            : <p className="note" style={{ margin: 0 }}>Nothing this month or next. <Link href="/tools/timeline">See the whole plan →</Link></p>)
            : <p className="note" style={{ margin: 0 }}>No timeline yet. <Link href="/tools/timeline">Make your plan to university →</Link></p>}

          {due.length > 0 && <><h4>Deadlines soon</h4><ul className="slist">{due.map((a) => <li key={a.id}><span className="mo">{daysBetween(today, a.due)}d</span>{a.name}</li>)}</ul></>}

          <h4>Every day</h4>
          <ul className="slist">
            <li className={answered ? "ok" : ""}><span className="mo">{answered ? "✓" : "•"}</span><Link href="/tools/daily-question">{answered ? "Question of the day answered" : "Answer today’s question"}</Link></li>
            <li><span className="mo">📖</span>{book ? <Link href="/reading">Keep reading: {book.title}</Link> : <Link href="/reading">Pick a book from the reading list</Link>}</li>
          </ul>
        </div>
        <div className="sside">
          <FamilyCard serverToday={serverToday} />
          <Reminders />
          <DailyReminder today={today} open={open} />
          <CheckIn day={today} today={today} />
          <MyCareers />
        </div>
      </div>

      <div className="squick" role="navigation" aria-label="Shortcuts">
        {[["/tools/my-week", "My week"], ["/tools/timeline", "Timeline"], ["/reading", "Reading list"], ["/careers", "Careers"], ["/tools/applications", "Applications"], ["/tools/revision", "Revision"], ["/profile", "Profile"]].map(([h, l]) => <Link key={h} href={h}>{l} →</Link>)}
      </div>

      <details className="panel">
        <summary><b>Sign-in PIN</b> <span className="note">· {kid.pin ? "on" : "off"}</span></summary>
        {pinOpen || !kid.pin ? (
          <div className="row">
            <input inputMode="numeric" maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} placeholder="New 4-digit PIN" aria-label="New PIN" autoComplete="off" style={{ maxWidth: 180 }} />
            <button className="ghost" disabled={newPin.length !== 4} onClick={async () => { setPin(kid.id, await hashPin(newPin)); setNewPin(""); setPinOpen(false); }}>Save PIN</button>
          </div>
        ) : (
          <div className="row"><button className="ghost" onClick={() => setPinOpen(true)}>Change PIN</button><button className="mini danger" onClick={() => setPin(kid.id, undefined)}>Remove PIN</button></div>
        )}
        <p className="note" style={{ margin: 0 }}>The PIN stops brothers and sisters opening each other’s page on a shared device. It is not a password for the internet.</p>
      </details>
    </div>
  );
}
