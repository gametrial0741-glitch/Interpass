"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect } from "react";
import { navigateWithTransition, signalViewReady } from "@/lib/vt";

/** A Link that morphs matching view-transition-name elements into the next page. */
export function TLink({ href, className, style, children }: { href: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link href={href} className={className} style={style} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      navigateWithTransition((h) => router.push(h), href);
    }}>{children}</Link>
  );
}
/** Put on pages that are transition targets. */
export function ViewReady() {
  useLayoutEffect(() => { signalViewReady(); }, []);
  return null;
}
