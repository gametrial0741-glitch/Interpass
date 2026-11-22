"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Fade-up on scroll for cards and panels (brief §14). Content stays visible without IntersectionObserver. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    const scan = () => document.querySelectorAll<HTMLElement>("main .story,main .card,main .panel,main .widget,main .hub").forEach((el) => {
      if (el.dataset.rv) return;
      el.dataset.rv = "1";
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight) return; // already on screen: never hide it
      el.style.setProperty("--d", `${(Array.prototype.indexOf.call(el.parentElement?.children ?? [], el) % 4) * 60}ms`);
      el.classList.add("rv");
      io.observe(el);
    });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
