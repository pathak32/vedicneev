import { REGIONAL_LANGUAGES, type RegionalLang } from "./languages";

/**
 * hreflang map for one article across its published versions. Only versions
 * that are published are listed, so it never points at a page that 404s.
 * Paths are relative (metadata) unless a base URL is passed (sitemap).
 */
export function articleLanguages(
  englishSlug: string,
  versions: { english: boolean; hindi: boolean; regional: RegionalLang[] },
  base = ""
): Record<string, string> {
  const languages: Record<string, string> = {};
  if (versions.english) languages.en = `${base}/blog/${englishSlug}`;
  if (versions.hindi) languages.hi = `${base}/hi/blog/${englishSlug}`;
  for (const code of versions.regional) languages[code] = `${base}/${code}/blog/${englishSlug}`;
  return languages;
}

/** Links to the article's other published versions, labelled in each language's own script. */
export function otherVersionLinks(
  englishSlug: string,
  current: "en" | "hi" | RegionalLang,
  versions: { english: boolean; hindi: boolean; regional: RegionalLang[] }
): { href: string; label: string }[] {
  const links: { href: string; label: string }[] = [];
  if (versions.english && current !== "en") links.push({ href: `/blog/${englishSlug}`, label: "English" });
  if (versions.hindi && current !== "hi") links.push({ href: `/hi/blog/${englishSlug}`, label: "हिंदी" });
  for (const code of versions.regional) {
    if (code !== current) links.push({ href: `/${code}/blog/${englishSlug}`, label: REGIONAL_LANGUAGES[code].name });
  }
  return links;
}
