"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, adminToken, isAdminCookie, same } from "@/lib/admin-auth";
import { POSTS_TAG } from "@/lib/content";
import { todayBangkok } from "@/lib/dates";
import { createPost, imageFromDriveLink, loadAllPosts, putImage, savePost } from "@/lib/posts-store";
import type { Category, Country, Grade, Post } from "@/lib/types";

export type FormState = { ok?: boolean; msg?: string };

async function requireAdmin() {
  if (!(await isAdminCookie((await cookies()).get(ADMIN_COOKIE)?.value))) redirect("/admin/login");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return { msg: "Admin is switched off: set ADMIN_PASSWORD on the server." };
  await new Promise((r) => setTimeout(r, 400)); // slows down password guessing
  if (!same(String(fd.get("password") ?? ""), pw)) return { msg: "Wrong password." };
  (await cookies()).set(ADMIN_COOKIE, (await adminToken())!, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const lines = (fd: FormData, k: string) => str(fd, k).split("\n").map((s) => s.trim()).filter(Boolean);
const paras = (fd: FormData, k: string) => str(fd, k).split(/\n\s*\n/).map((s) => s.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
const STATUSES = ["draft", "review", "published"] as const;

export async function savePostAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  try {
    const id = Number(fd.get("id"));
    const old = (await loadAllPosts()).find((p) => p.id === id);
    if (!old) return { msg: `Post ${id} not found.` };

    const status = str(fd, "status") as Post["status"];
    if (!STATUSES.includes(status)) return { msg: "Pick a status." };
    const d = str(fd, "d"), checked = str(fd, "checked");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { msg: "Date must be YYYY-MM-DD." };
    if (checked && !/^\d{4}-\d{2}-\d{2}$/.test(checked)) return { msg: "Fact-checked date must be YYYY-MM-DD." };

    const src = lines(fd, "src").map((l) => {
      const [name, ...rest] = l.split("|");
      return { name: name.trim(), url: rest.join("|").trim() };
    });
    if (src.some((s) => s.url && !/^https:\/\//.test(s.url))) return { msg: "Source links must start with https://" };
    if (status === "published" && !src.some((s) => s.url)) return { msg: "A published story needs at least one source link (brief §13)." };

    const en = {
      t: str(fd, "t"), s: str(fd, "s"), pts: lines(fd, "pts"), body: paras(fd, "body"),
      why: str(fd, "why"), todo: lines(fd, "todo"), q: lines(fd, "q"),
    };
    if (!en.t) return { msg: "Headline is required." };
    if (status !== "draft" && (!en.s || en.body.length === 0)) return { msg: "Summary and body are required before review or publishing." };

    // URL can change only while the story has never left draft, so shared links never break.
    let slug = old.slug;
    if (old.status === "draft" && fd.has("slug")) {
      slug = str(fd, "slug");
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return { msg: "URL may use only a–z, 0–9 and single hyphens." };
    }

    // Image: keep / upload / Drive link / remove. Validate before uploading so a failed save leaves no orphan file.
    let img = old.img;
    const mode = str(fd, "imgMode");
    const imgAlt = str(fd, "imgAlt"), imgCredit = str(fd, "imgCredit"), imgLicense = str(fd, "imgLicense");
    const willHaveImg = mode === "upload" || mode === "drive" || (mode !== "remove" && Boolean(old.img));
    if (willHaveImg && (!imgAlt || !imgCredit || !imgLicense)) return { msg: "A photo needs alt text, a credit and a licence before it can be saved." };
    const g = fd.getAll("g").map(String) as Grade[];
    if (g.length === 0) return { msg: "Pick at least one year group." };
    if (mode === "remove") img = undefined;
    if (mode === "upload") {
      const file = fd.get("imgFile");
      if (!(file instanceof File) || file.size === 0) return { msg: "Choose an image file to upload." };
      img = await putImage(file, old.slug);
    }
    if (mode === "drive") {
      const p = imageFromDriveLink(str(fd, "imgDrive"));
      if (!p) return { msg: "That doesn’t look like a Google Drive file link." };
      img = p;
    }

    const post: Post = {
      ...old, slug, status, d, c: str(fd, "c") as Category, k: str(fd, "k") as Country,
      g, src, en,
    };
    if (fd.get("f")) post.f = 1; else delete post.f;
    if (checked) post.checked = checked; else delete post.checked;
    if (img) Object.assign(post, { img, imgAlt, imgCredit, imgLicense });
    else { delete post.img; delete post.imgAlt; delete post.imgCredit; delete post.imgLicense; }

    await savePost(post);
    revalidateTag(POSTS_TAG);
    revalidatePath("/", "layout");
    return { ok: true, msg: status === "published" ? "Saved. The live site updates within a few seconds." : `Saved as ${status}. It is not on the live site.` };
  } catch (e) {
    return { msg: e instanceof Error ? e.message : "Save failed." };
  }
}

const EMPTY = { s: "", pts: [], body: [], why: "", todo: [], q: [] };

export async function createPostAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = str(fd, "t");
  const g = fd.getAll("g").map(String) as Grade[];
  if (!t) return { msg: "Write a headline." };
  if (g.length === 0) return { msg: "Pick at least one year group." };
  let id: number;
  try {
    const post = await createPost({
      status: "draft", c: str(fd, "c") as Category, k: str(fd, "k") as Country, g, d: todayBangkok(), src: [],
      en: { t, ...EMPTY }, th: { t: "", ...EMPTY },
    }, t);
    id = post.id;
  } catch (e) {
    return { msg: e instanceof Error ? e.message : "Couldn’t create the post." };
  }
  redirect(`/admin/posts/${id}`);
}
