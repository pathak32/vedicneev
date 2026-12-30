import type { RegionalLang } from "./languages";

/** One regional version of a priority Sainik School 2027 post. */
export interface RegionalQueueItem {
  /** Order of the English original in SAINIK_QUEUE. */
  order: number;
  /** English slug; the row is stored as `${slug}-lang-${lang}`. */
  slug: string;
  lang: RegionalLang;
  title: string;
  excerpt: string;
  category: string;
  /** Markdown body. */
  content: string;
}
