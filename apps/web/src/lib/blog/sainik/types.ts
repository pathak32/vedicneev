/** One language version of a Sainik School 2027 series post. */
export interface SainikPostVersion {
  title: string;
  excerpt: string;
  /** Markdown body. */
  content: string;
}

/** One queued post: the English original and its Hindi twin share `slug`. */
export interface SainikQueueItem {
  /** Publishing order, 1 to 122. */
  order: number;
  /** English slug. The Hindi twin is stored as `${slug}-hi` and served at /hi/blog/${slug}. */
  slug: string;
  en: SainikPostVersion;
  hi: SainikPostVersion;
  /**
   * Earliest India day (YYYY-MM-DD) this post may go live, for posts that only
   * make sense after an event (the answer key after the 31 January paper).
   * The autopilot leaves it waiting until then and publishes later posts meanwhile.
   */
  publishFrom?: string;
}

export type SainikLang = "en" | "hi";
