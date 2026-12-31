/**
 * Regenerates src/lib/blog/sainik/queue.ts from the reviewed Markdown of the
 * Sainik School 2027 New Year series: a folder with en/NNN-<slug>.md and
 * hi/NNN-<slug>.md (same file names), each with title/slug/category/excerpt
 * frontmatter. Run after editing a post:
 *   npx tsx apps/web/scripts/build-sainik-blog-queue.mts <folder>
 * Then run the tests (src/lib/blog/sainik/check.test.ts checks every post).
 * Posts already published are not changed by a new queue; edit those in /admin.
 */
import fs from "node:fs";
import path from "node:path";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: build-sainik-blog-queue.mts <folder with en/ and hi/>");

function parse(file: string) {
  const raw = fs.readFileSync(file, "utf-8");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`No frontmatter in ${file}`);
  const fm: Record<string, string> = {};
  for (const line of match[1]!.split("\n")) {
    const at = line.indexOf(":");
    let value = line.slice(at + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    fm[line.slice(0, at).trim()] = value;
  }
  return { fm, body: `${match[2]!.trim()}\n` };
}

const items = fs
  .readdirSync(path.join(folder, "en"))
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((file) => {
    const en = parse(path.join(folder, "en", file));
    const hi = parse(path.join(folder, "hi", file));
    return {
      order: Number(file.slice(0, 3)),
      slug: en.fm.slug,
      en: { title: en.fm.title, excerpt: en.fm.excerpt, content: en.body },
      hi: { title: hi.fm.title, excerpt: hi.fm.excerpt, content: hi.body },
      ...(en.fm.publishFrom ? { publishFrom: en.fm.publishFrom } : {}),
    };
  });

const header = fs.readFileSync(new URL("../src/lib/blog/sainik/queue.ts", import.meta.url), "utf-8").split("export const SAINIK_QUEUE")[0];
fs.writeFileSync(
  new URL("../src/lib/blog/sainik/queue.ts", import.meta.url),
  `${header}export const SAINIK_QUEUE: SainikQueueItem[] = ${JSON.stringify(items, null, 1)};\n`
);
console.log(`Wrote ${items.length} posts.`);
