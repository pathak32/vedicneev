/** One language version of a Sainik School 2027 series post. */
export interface SainikPostVersion {
  title: string;
  excerpt: string;
  /** Markdown body. */
  content: string;
}

/** One queued post: the English original and its Hindi twin share `slug`. */
export interface SainikQueueItem {
  /** Publishing order, 1 to 114. */
  order: number;
  /** English slug. The Hindi twin is stored as `${slug}-hi` and served at /hi/blog/${slug}. */
  slug: string;
  en: SainikPostVersion;
  hi: SainikPostVersion;
}

export type SainikLang = "en" | "hi";
