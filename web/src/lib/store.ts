"use client";
// Per-user state (stamps, follows, saved posts, quiz answers).
// MVP-0: localStorage. Next step: Supabase tables Stamp/Follow/Saved keyed by userId (brief §5),
// with this hook as the only call site to change.
import { useCallback, useSyncExternalStore } from "react";

export interface UserState {
  stamps: string[];          // Stamp.source, e.g. "post:3", "newsquiz:2026-w46" — unique per user
  follows: number[];         // event ids
  saved: number[];           // post ids
  newsQuiz: Record<string, (number | null)[]>;
}
const KEY = "ip-state-v1";
const EMPTY: UserState = { stamps: [], follows: [], saved: [], newsQuiz: {} };
let cache: UserState | null = null;
const subs = new Set<() => void>();

function load(): UserState {
  if (cache) return cache;
  try { cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { cache = EMPTY; }
  return cache!;
}
function save(next: UserState) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
  window.addEventListener("storage", onStorage);
  return () => { subs.delete(f); window.removeEventListener("storage", onStorage); };
};

const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

export function useUserState() {
  const state = useSyncExternalStore(subscribe, load, () => EMPTY);
  /** Returns true if this is a new stamp. */
  const addStamp = useCallback((source: string) => {
    const s = load();
    if (s.stamps.includes(source)) return false;
    save({ ...s, stamps: [...s.stamps, source] });
    return true;
  }, []);
  const toggleFollow = useCallback((id: number) => { const s = load(); save({ ...s, follows: toggle(s.follows, id) }); }, []);
  const toggleSaved = useCallback((id: number) => { const s = load(); save({ ...s, saved: toggle(s.saved, id) }); }, []);
  const answerQuiz = useCallback((quizId: string, i: number, j: number) => {
    const s = load(); const a = [...(s.newsQuiz[quizId] ?? [])]; a[i] = j;
    save({ ...s, newsQuiz: { ...s.newsQuiz, [quizId]: a } });
    return a;
  }, []);
  return { state, addStamp, toggleFollow, toggleSaved, answerQuiz };
}

/** Today in Asia/Bangkok, recomputed on the client so SSG/ISR pages never show stale countdowns. */
export function useToday(serverToday: string) {
  return useSyncExternalStore(
    () => () => {},
    () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()),
    () => serverToday,
  );
}
