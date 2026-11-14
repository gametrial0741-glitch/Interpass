import type { GlossaryEntry } from "./types";
export type Seg = string | { term: string };

/**
 * Underline glossary terms: only the first occurrence of each term across all paragraphs,
 * longest term first, and only on word boundaries (no Latin letter on either side). Brief §3.1.
 */
export function glossify(paras: string[], gloss: GlossaryEntry[]): Seg[][] {
  const used = new Set<string>();
  const keys = gloss.map((g) => g.term).sort((a, b) => b.length - a.length);
  const isLatin = (c: string | undefined) => !!c && /[A-Za-z]/.test(c);
  return paras.map((text) => {
    const hits: { i: number; term: string }[] = [];
    const taken = (i: number, len: number) => hits.some((h) => i < h.i + h.term.length && h.i < i + len);
    for (const k of keys) {
      if (used.has(k)) continue;
      for (let f = text.indexOf(k); f >= 0; f = text.indexOf(k, f + 1)) {
        if (!isLatin(text[f - 1]) && !isLatin(text[f + k.length]) && !taken(f, k.length)) {
          hits.push({ i: f, term: k });
          used.add(k);
          break;
        }
      }
    }
    hits.sort((a, b) => a.i - b.i);
    const out: Seg[] = [];
    let pos = 0;
    for (const h of hits) {
      if (h.i > pos) out.push(text.slice(pos, h.i));
      out.push({ term: h.term });
      pos = h.i + h.term.length;
    }
    if (pos < text.length) out.push(text.slice(pos));
    return out;
  });
}
