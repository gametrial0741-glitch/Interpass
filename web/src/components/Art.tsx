import { artSvg } from "@/lib/art";
import type { Post } from "@/lib/types";

type P = Pick<Post, "id" | "k" | "c"> & Partial<Pick<Post, "img" | "imgAlt">>;

/** Real photo when the story has one (brief §4), otherwise our own SVG illustration (generated in lib/art.ts, never from user input). */
export function Art({ post, uid = "", className = "ph" }: { post: P; uid?: string; className?: string }) {
  if (post.img) {
    return (
      <div className={className}>
        {/* eslint-disable-next-line @next/next/no-img-element -- photos may come from a CMS / press kit host */}
        <img src={post.img} alt={post.imgAlt ?? ""} loading="lazy" />
      </div>
    );
  }
  return <div className={className} dangerouslySetInnerHTML={{ __html: artSvg(post, uid) }} />;
}
