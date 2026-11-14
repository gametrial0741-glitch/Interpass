import type { Lang } from "./types";
export const LANGS: Lang[] = ["th", "en"];
export const isLang = (x: string): x is Lang => x === "th" || x === "en";

export const UI = {
  th: {
    nav: { news: "ข่าว", tools: "เครื่องมือ", parents: "ผู้ปกครอง", explore: "ค่าย·โรงเรียน·ทุน", seniors: "รุ่นพี่", me: "ของฉัน" },
    home: "หน้าแรก", allGrades: "ทุกระดับชั้น", switchLang: "EN", countdown: "นับถอยหลัง", inDays: (n: number) => (n === 0 ? "วันนี้" : `อีก ${n} วัน`),
    todayNews: "ข่าวเรียนต่อวันนี้", dateline: "ทุกข่าวมีลิงก์ต้นทาง · ภาพประกอบโดย InterPass",
    empty: 'ยังไม่มีข่าวในหมวดนี้สำหรับระดับชั้นที่เลือก ลองเลือก "หน้าแรก" หรือ "ทุกระดับชั้น"',
    picks: "เรื่องเด่นสัปดาห์นี้", picksNote: "คัดโดยทีมบรรณาธิการ", nextDeadline: "เดดไลน์ถัดไป", read: "อ่านแล้ว",
    calendar: "ปฏิทินสอบและเดดไลน์", calNote: "เวลาในวงเล็บเป็นเวลาไทย ควรเช็กกับเว็บทางการหรือครูแนะแนวอีกครั้งก่อนสมัคร",
    follow: "ติดตาม", following: "ติดตามแล้ว", followed: (n: number) => `ที่ติดตาม (${n})`, noFollow: 'ยังไม่ได้ติดตามวันไหน กด "ติดตาม" ที่รายการเพื่อเก็บไว้ที่นี่',
    passport: "พาสปอร์ตนักอ่าน", stampsOf: (n: number, full: number) => `${n}/8 ดวง${full ? ` · เต็มเล่ม ${full} ครั้ง` : ""}`,
    passFull: "เต็มหน้าแล้ว ทำต่อเพื่อเริ่มหน้าใหม่", passLeft: (n: number) => `อีก ${n} ดวงเต็มหน้า`, passStart: "อ่านข่าวหรือตอบควิซเพื่อรับแสตมป์แรก", done: "สำเร็จ",
    nquiz: "ควิซข่าวประจำสัปดาห์", nqProgress: (d: number, t: number) => `ตอบแล้ว ${d}/${t} ข้อ ตอบถูกครบได้แสตมป์`, nqScore: (s: number, t: number) => `ได้ ${s}/${t} คะแนน`, readThis: "อ่านข่าวนี้",
    byCat: "อ่านตามหมวด", allShown: "แสดงข่าวทั้งหมดของตัวกรองนี้ด้านบนแล้ว",
    ago: (n: number) => (n <= 0 ? "วันนี้" : n === 1 ? "เมื่อวาน" : n < 30 ? `${n} วันที่แล้ว` : `${Math.round(n / 30)} เดือนที่แล้ว`),
    footer: "ข่าวและเครื่องมือเรียนต่อต่างประเทศ สำหรับนักเรียนนานาชาติ ผู้ปกครอง และครู", book: "นัดปรึกษาฟรี",
  },
  en: {
    nav: { news: "News", tools: "Tools", parents: "Parents", explore: "Camps·Schools·Funding", seniors: "Seniors", me: "Me" },
    home: "Home", allGrades: "All grades", switchLang: "ไทย", countdown: "Countdown", inDays: (n: number) => (n === 0 ? "Today" : `${n} days`),
    todayNews: "Study-abroad news today", dateline: "Every story links its sources · Illustrations by InterPass",
    empty: "No stories for this filter yet. Try Home or All grades.",
    picks: "Editor’s picks this week", picksNote: "Chosen by our editors", nextDeadline: "Next deadline", read: "Read",
    calendar: "Exams and deadlines", calNote: "Times shown in brackets are Thailand time. Always double-check with the official site or your counsellor.",
    follow: "Follow", following: "Following", followed: (n: number) => `Following (${n})`, noFollow: "Nothing followed yet. Tap Follow on an item to keep it here.",
    passport: "Reader’s passport", stampsOf: (n: number, full: number) => `${n}/8 stamps${full ? ` · ${full} full page(s)` : ""}`,
    passFull: "Page full — keep going to start a new one", passLeft: (n: number) => `${n} more to fill the page`, passStart: "Read a story or answer a quiz to earn your first stamp", done: "Done",
    nquiz: "This week’s news quiz", nqProgress: (d: number, t: number) => `${d}/${t} answered · get all right for a stamp`, nqScore: (s: number, t: number) => `You scored ${s}/${t}`, readThis: "Read the story",
    byCat: "By category", allShown: "All stories for this filter are shown above.",
    ago: (n: number) => (n <= 0 ? "Today" : n === 1 ? "Yesterday" : n < 30 ? `${n} days ago` : `${Math.round(n / 30)} months ago`),
    footer: "Study-abroad news and tools for international-school students, parents and teachers", book: "Book a free consultation",
  },
} as const;

export const ARTICLE = {
  th: { pts: "สรุปสั้น", why: "เกี่ยวกับนักเรียนไทยอย่างไร", todo: "สิ่งที่ควรทำ", q: "สำหรับครู: คำถามชวนคุยในห้องเรียน", src: "ที่มา", listen: "ฟังข่าวนี้", stop: "หยุดฟัง", story: "ดูสรุป 30 วินาที", other: "Read in English", save: "บันทึกไว้อ่าน", saved: "บันทึกแล้ว", sn: "ได้แสตมป์ใหม่ 1 ดวง", so: "เคยได้แสตมป์จากข่าวนี้แล้ว", full: "อ่านข่าวเต็ม", close: "ปิด", tap: "แตะขวาเพื่อไปต่อ", back: "← กลับหน้าข่าว", noSpeech: "เบราว์เซอร์นี้ยังไม่รองรับการอ่านออกเสียง" },
  en: { pts: "Key points", why: "What it means for Thai students", todo: "What to do", q: "For teachers: discussion questions", src: "Sources", listen: "Listen", stop: "Stop", story: "30-second summary", other: "อ่านภาษาไทย", save: "Save", saved: "Saved", sn: "New stamp earned", so: "Stamp already earned", full: "Read full story", close: "Close", tap: "Tap right to continue", back: "← Back to news", noSpeech: "Speech is not supported in this browser" },
} as const;
