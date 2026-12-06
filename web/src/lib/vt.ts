"use client";
// Page-to-page morph using the View Transitions API (Chrome, Edge, Safari 18+). Other browsers just navigate.
import { reducedMotion } from "./store";

let done: (() => void) | null = null;
type VTDoc = Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };

export function navigateWithTransition(push: (href: string) => void, href: string) {
  const d = document as VTDoc;
  if (!d.startViewTransition || reducedMotion()) return push(href);
  d.startViewTransition(() => new Promise<void>((res) => { done = res; push(href); setTimeout(res, 1500); }));
}
/** Called by the new page once it has rendered, so the browser can animate to it. */
export function signalViewReady() { done?.(); done = null; }
