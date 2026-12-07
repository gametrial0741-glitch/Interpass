"use client";
import { useSyncExternalStore } from "react";

const read = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const subscribe = (f: () => void) => {
  const mo = new MutationObserver(f); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const mq = matchMedia("(prefers-color-scheme: dark)"); mq.addEventListener("change", f);
  return () => { mo.disconnect(); mq.removeEventListener("change", f); };
};

/** Light / dark switch. Remembered on this device; follows the system until first used. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "");
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button className="themebtn" onClick={() => { document.documentElement.dataset.theme = next; try { localStorage.setItem("ip-theme", next); } catch { /* private mode */ } }}
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"} title={theme ? `Switch to ${next} theme` : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{theme === "dark"
        ? <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}</svg>
      <span>{theme === "dark" ? "Dark" : theme ? "Light" : ""}</span>
    </button>
  );
}
