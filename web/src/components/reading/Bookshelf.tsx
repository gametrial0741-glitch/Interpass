"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { activeProfile, useUserState } from "@/lib/store";
import data from "../../../../data/reading-list.json";

type Book = (typeof data.books)[number];
type Subject = (typeof data.subjects)[number];
type Mark = "want" | "read";
const SUBJ = Object.fromEntries(data.subjects.map((s) => [s.k, s])) as Record<string, Subject>;
const SRC = data.sources as Record<string, { uni: string; name: string; url: string }>;
const LEVEL = ["", "Easy start", "Good stretch", "Deep dive"];
/** Words in a profile's course or subjects that point to a reading-list subject. */
const MATCH: [string, RegExp][] = [
  ["med", /medic|doctor|dent|vet/i], ["nat", /natural|biolog|chem|physic/i], ["eng", /engineer/i],
  ["cs", /comput|software|\bai\b|data/i], ["maths", /math/i], ["econ", /econ|business|financ/i], ["law", /\blaw/i],
  ["ppe", /ppe|philos|politic/i], ["psych", /psych|neuro/i], ["eng-lit", /english|literat/i],
  ["classics", /classic|ancient/i], ["ling", /linguist|language/i],
];

/** Real cover from Open Library (looked up by title and author in the visitor's browser, cached on this device).
 *  Returns an image URL, or "" while loading or when there is no cover, so the designed cover shows instead. */
const CK = "ip-covers-v1";
let coverCache: Record<string, number> | null = null;
const readCache = () => { if (!coverCache) { try { coverCache = JSON.parse(localStorage.getItem(CK) || "{}"); } catch { coverCache = {}; } } return coverCache!; };
const coverUrl = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;
function useCover(b: Book, el: React.RefObject<HTMLElement | null>) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const c = readCache();
    if (b.id in c) { if (c[b.id] > 0) setUrl(coverUrl(c[b.id])); return; }
    const node = el.current; if (!node || typeof IntersectionObserver === "undefined") return;
    let done = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || done) return; done = true; io.disconnect();
      const title = b.title.split(" – ")[0].replace(/’/g, "'"), author = b.author.split(/ & | \(/)[0];
      try {
        const r = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}&limit=1&fields=cover_i`);
        const id = Number((await r.json()).docs?.[0]?.cover_i) || 0;
        const c2 = readCache(); c2[b.id] = id;
        try { localStorage.setItem(CK, JSON.stringify(c2)); } catch { /* private mode */ }
        if (id > 0) setUrl(coverUrl(id));
      } catch { /* offline or blocked: keep the designed cover */ }
    }, { rootMargin: "300px" });
    io.observe(node);
    return () => io.disconnect();
  }, [b, el]);
  return url;
}

/** Decorative pattern for a cover, one per subject. */
function Motif({ m }: { m: string }) {
  const s = { stroke: "currentColor", fill: "none", strokeWidth: 1.4 };
  const body: Record<string, React.ReactNode> = {
    pulse: <path {...s} d="M0 60h40l8-22 12 44 10-30 6 8h44" />,
    rings: <g {...s}>{[10, 22, 34, 46].map((r) => <circle key={r} cx="60" cy="60" r={r} />)}</g>,
    grid: <g {...s}>{[20, 40, 60, 80, 100].map((v) => <path key={v} d={`M${v} 10v100M10 ${v}h100`} />)}<path d="M20 100L100 20" /></g>,
    circuit: <g {...s}><path d="M10 30h30v30h40v-30h30M10 90h50v-30M80 60v40h30" />{[[40, 30], [80, 30], [60, 60], [80, 100]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="currentColor" />)}</g>,
    spiral: <path {...s} d="M60 60m0-4a4 4 0 1 1-4 4a8 8 0 0 1 8-8a12 12 0 0 1 12 12a20 20 0 0 1-20 20a32 32 0 0 1-32-32a52 52 0 0 1 52-52" />,
    bars: <g {...s}>{[[20, 70], [40, 50], [60, 60], [80, 30], [100, 40]].map(([x, h]) => <path key={x} d={`M${x} 100V${h}`} strokeWidth="8" />)}<path d="M10 100h100" /></g>,
    columns: <g {...s}><path d="M15 35L60 12l45 23zM15 104h90M20 96h80" />{[28, 48, 72, 92].map((x) => <path key={x} d={`M${x} 42v52`} strokeWidth="5" />)}</g>,
    dots: <g fill="currentColor">{Array.from({ length: 25 }, (_, i) => <circle key={i} cx={20 + (i % 5) * 20} cy={20 + Math.floor(i / 5) * 20} r={i % 6 === 0 ? 5 : 2.2} />)}</g>,
    waves: <g {...s}>{[30, 50, 70, 90].map((y) => <path key={y} d={`M5 ${y}q14-14 28 0t28 0t28 0t28 0`} />)}</g>,
    lines: <g {...s}>{[24, 36, 48, 60, 72, 84, 96].map((y, i) => <path key={y} d={`M15 ${y}h${i % 3 === 2 ? 55 : 90}`} />)}</g>,
    meander: <path {...s} d="M5 80V40h30v30H20V55h10M35 40h0v40h30V40h30v30H80V55h10M95 80h20" />,
  };
  return <svg className="bmotif" viewBox="0 0 120 120" aria-hidden="true">{body[m]}</svg>;
}

function BookCard({ b, i, mark, onMark }: { b: Book; i: number; mark?: Mark; onMark: (m?: Mark) => void }) {
  const [open, setOpen] = useState(false), [shown, setShown] = useState(false), [bad, setBad] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const cover = useCover(b, ref);
  const real = !!cover && shown && !bad;
  const sub = SUBJ[b.s], src = SRC[b.src];
  return (
    <li ref={ref} className={`book lay${i % 3}${open ? " open" : ""}${real ? " real" : ""}`} style={{ "--hue": sub.hue } as React.CSSProperties}>
      <div className="bk3d">
        <div className="bpage" id={`bp-${b.id}`}>
          <b className="btitle">{b.title}</b>
          <span className="bby">{b.author}</span>
          <span className="bh">What it’s about</span>
          <p>{b.about}</p>
          <span className="bh">Good for</span>
          <p>{b.suits}</p>
          <span className="bsrc">On the <a href={src.url} target="_blank" rel="noopener noreferrer">{src.uni} list ↗</a>{"free" in b && b.free ? <> · <a href={b.free} target="_blank" rel="noopener noreferrer">Read free ↗</a></> : null}</span>
          <button className="bclose" onClick={() => setOpen(false)} aria-label={`Close ${b.title}`}>Close</button>
        </div>
        <button className="bcover" aria-expanded={open} aria-controls={`bp-${b.id}`} onClick={() => setOpen(!open)}
          aria-label={`${b.title} by ${b.author}. Show review`}>
          <span className="bfront" aria-hidden="true">
            <span className="bsub">{sub.name}</span>
            <Motif m={sub.motif} />
            <span className="bct">{b.title}</span>
            <span className="bca">{b.author}</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- outside covers, already sized by Open Library */}
            {cover && !bad && <img className="bimg" src={cover} alt="" loading="lazy" decoding="async" onLoad={(e) => (e.currentTarget.naturalWidth > 1 ? setShown(true) : setBad(true))} onError={() => setBad(true)} />}
            <span className={`bribbon ${src.uni === "Oxford" ? "ox" : "cam"}`}>{src.uni}</span>
          </span>
          <span className="binside" aria-hidden="true"><span>{sub.name}</span><em>{LEVEL[b.level]}</em></span>
        </button>
      </div>
      <div className="bcap">
        <b>{b.title}</b>
        <span>{b.author}</span>
        <span className="blv"><i className={`lv lv${b.level}`} aria-hidden="true" />{LEVEL[b.level]}</span>
        <div className="bmark" role="group" aria-label={`My shelf: ${b.title}`}>
          <button className="chip sm" aria-pressed={mark === "want"} onClick={() => onMark(mark === "want" ? undefined : "want")}>Want to read</button>
          <button className="chip sm" aria-pressed={mark === "read"} onClick={() => onMark(mark === "read" ? undefined : "read")}>Read ✓</button>
        </div>
      </div>
    </li>
  );
}

export function Bookshelf() {
  const { state, setTool } = useUserState();
  const shelf = (state.tools.reading ?? {}) as Record<string, Mark>;
  const kid = activeProfile(state);
  const kidSubs = useMemo(() => {
    if (!kid) return [];
    const text = [kid.course, ...kid.subjects].join(" ");
    return MATCH.filter(([, re]) => re.test(text)).map(([k]) => k);
  }, [kid]);
  const [subj, setSubj] = useState<string>("all"), [uni, setUni] = useState("all"), [q, setQ] = useState(""), [mine, setMine] = useState<"" | Mark>("");
  const list = data.books.filter((b) =>
    (subj === "all" || (subj === "kid" ? kidSubs.includes(b.s) : b.s === subj)) &&
    (uni === "all" || SRC[b.src].uni === uni) &&
    (!mine || shelf[b.id] === mine) &&
    (!q.trim() || `${b.title} ${b.author} ${b.about} ${b.suits} ${SUBJ[b.s].name}`.toLowerCase().includes(q.trim().toLowerCase())));
  const mark = (id: string, m?: Mark) => { const n = { ...shelf }; if (m) n[id] = m; else delete n[id]; setTool("reading", n); };
  const count = (m: Mark) => Object.values(shelf).filter((x) => x === m).length;
  return (
    <div className="shelfwrap">
      <div className="panel shelfctl">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a title, author or topic" aria-label="Search books" />
        <div className="row" role="group" aria-label="Subject">
          <button className="chip sm" aria-pressed={subj === "all"} onClick={() => setSubj("all")}>All subjects</button>
          {kid && kidSubs.length > 0 && <button className="chip sm forkid" aria-pressed={subj === "kid"} onClick={() => setSubj("kid")}>For {kid.name}</button>}
          {data.subjects.map((s) => <button key={s.k} className="chip sm" aria-pressed={subj === s.k} onClick={() => setSubj(s.k)}><i style={{ background: s.hue }} aria-hidden="true" />{s.name}</button>)}
        </div>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="seg" role="group" aria-label="University" style={{ margin: 0 }}>
            {["all", "Oxford", "Cambridge"].map((u) => <button key={u} aria-pressed={uni === u} onClick={() => setUni(u)}>{u === "all" ? "Both" : u}</button>)}
          </div>
          <div className="row" role="group" aria-label="My shelf">
            <button className="chip sm" aria-pressed={mine === "want"} onClick={() => setMine(mine === "want" ? "" : "want")}>Want to read · {count("want")}</button>
            <button className="chip sm" aria-pressed={mine === "read"} onClick={() => setMine(mine === "read" ? "" : "read")}>Read · {count("read")}</button>
          </div>
        </div>
      </div>
      <p className="note" aria-live="polite" style={{ margin: 0 }}>{list.length} {list.length === 1 ? "book" : "books"}. Hover over a cover, or tap it, to open the book.</p>
      {list.length ? (
        <ul className="shelf">{list.map((b, i) => <BookCard key={b.id} b={b} i={i} mark={shelf[b.id]} onMark={(m) => mark(b.id, m)} />)}</ul>
      ) : <div className="empty">No books match. Try another subject or clear the search.</div>}
    </div>
  );
}
