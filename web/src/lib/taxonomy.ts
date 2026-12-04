// Fixed labels and colours (safe to import from client components).
import taxonomy from "../../../data/taxonomy.json";
import type { Category, Country, Grade } from "./types";

export const CTRY = taxonomy.countries as Record<Country, string>;
export const CATS = taxonomy.categories as Record<Category, { label: string; color: string }>;
export const GRADES = taxonomy.grades as Record<Grade, string>;
export const EVENT_FILTERS = taxonomy.eventFilters as Record<string, string>;
export const STAMPS = taxonomy.stamps as { label: string; color: string }[];
export const COUNTRY_KEYS: Country[] = (Object.keys(CTRY) as Country[]).filter((k) => k !== "glo");
