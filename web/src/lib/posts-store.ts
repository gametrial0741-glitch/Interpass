// Where posts and images live. Server-only.
//  • Supabase mode (SUPABASE_URL + SUPABASE_SECRET_KEY set): posts table and post-images bucket.
//    An empty table is filled from the bundled data/posts.json on the first save.
//  • Drive mode (DRIVE_POSTS_FILE_ID etc. set): posts.json and images are in Google Drive.
//  • Repo mode (default): ../data/posts.json and ../data/uploads/ on disk. Good for local
//    editing; on a read-only host (Vercel) saving needs Drive mode.
import "server-only";
import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import repoPosts from "../../../data/posts.json";
import * as drive from "./gdrive";
import * as sb from "./supabase";
import type { Post } from "./types";

const DATA = path.join(process.cwd(), "..", "data");
const POSTS_FILE = path.join(DATA, "posts.json");
export const UPLOAD_DIR = path.join(DATA, "uploads");

export type StorageMode = "supabase" | "drive" | "repo";
export const storageMode = (): StorageMode => (sb.supabaseConfigured() ? "supabase" : drive.driveConfigured() ? "drive" : "repo");

export async function loadAllPosts(): Promise<Post[]> {
  if (storageMode() === "supabase") return (await sb.readPosts()) ?? (repoPosts as Post[]);
  if (storageMode() === "drive") return JSON.parse(await drive.readText(process.env.DRIVE_POSTS_FILE_ID!));
  try {
    return JSON.parse(await fs.readFile(POSTS_FILE, "utf8"));
  } catch {
    return repoPosts as Post[]; // bundled copy when ../data isn't on disk (e.g. serverless)
  }
}

/** Writes the changed posts (Supabase) or the whole file (Drive/repo). */
async function saveAllPosts(posts: Post[], changed: Post[]): Promise<void> {
  if (storageMode() === "supabase") {
    // First save into an empty table: copy every post across, not just the edited one.
    return sb.upsertPosts((await sb.readPosts()) === null ? posts : changed);
  }
  const text = JSON.stringify(posts, null, 1) + "\n";
  if (storageMode() === "drive") return drive.writeText(process.env.DRIVE_POSTS_FILE_ID!, text);
  await fs.writeFile(POSTS_FILE, text, "utf8");
}

/** URL-safe slug from a headline (first ~7 words, like the existing ones). */
export function slugify(title: string): string {
  return title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
    .split(" ").slice(0, 7).join("-").slice(0, 70) || "story";
}

/** Adds a new post with the next id and a unique slug. Returns the saved post. */
export async function createPost(draft: Omit<Post, "id" | "slug">, title: string): Promise<Post> {
  const all = await loadAllPosts();
  const base = slugify(title);
  let slug = base;
  for (let n = 2; all.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
  const post = { ...draft, id: Math.max(0, ...all.map((p) => p.id)) + 1, slug } as Post;
  all.push(post);
  await saveAllPosts(all, [post]);
  return post;
}

/** Re-reads the latest file, replaces one post by id, writes it back. */
export async function savePost(post: Post): Promise<void> {
  const all = await loadAllPosts();
  const i = all.findIndex((p) => p.id === post.id);
  if (i < 0) throw new Error(`Post ${post.id} not found`);
  if (all.some((p) => p.slug === post.slug && p.id !== post.id)) throw new Error(`Another story already uses the URL /news/${post.slug}`);
  all[i] = post;
  await saveAllPosts(all, [post]);
}

export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** Stores an image and returns the site path it is served from. */
export async function putImage(file: File, slug: string): Promise<string> {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Use a JPG, PNG, WebP, AVIF or GIF image.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image is larger than 8 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const name = `${slug.slice(0, 60)}-${randomBytes(4).toString("hex")}.${ext}`;
  if (storageMode() === "supabase") {
    await sb.uploadImage(name, file.type, await file.arrayBuffer());
    return `/api/img/${name}`;
  }
  if (storageMode() === "drive") {
    const id = await drive.createFile(process.env.DRIVE_IMAGES_FOLDER_ID!, name, file.type, bytes);
    return `/api/img/${id}`;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), bytes);
  return `/api/img/${name}`;
}

/** A Drive link pasted by the editor → site path. The file must be in the images folder (checked when served). */
export function imageFromDriveLink(link: string): string | null {
  const id = drive.driveIdFrom(link);
  return id ? `/api/img/${id}` : null;
}
