import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";

import { publishSainikBatch, type PublisherDb } from "@/lib/blog/sainik/publisher";
import { SAINIK_QUEUE } from "@/lib/blog/sainik/queue";
import { publishRegionalBatch, type RegionalPublisherDb } from "@/lib/blog/sainik/regionalPublisher";
import { SAINIK_REGIONAL_QUEUE } from "@/lib/blog/sainik/regionalQueue";

/**
 * Daily autopilot for the Sainik School 2027 blog series: 5 English posts a
 * day from 7 AM India time, each with its Hindi twin, every post checked by
 * prePublishCheck first (a failing pair is held and listed under `held`).
 * The priority posts' versions in the other AISSEE paper languages follow:
 * each goes live once its English original is published and it passes
 * regionalPrePublishCheck (failures are listed under `regional.held`).
 * Driven hourly by .github/workflows/publish-sainik-blogs.yml (Vercel's
 * Hobby plan allows one cron a day); extra calls are harmless because
 * publishSainikBatch tops up to the daily number and no further.
 *
 * Pause it by setting SAINIK_BLOG_AUTOPILOT=off on the Vercel project, or by
 * disabling the workflow. Auth: `Authorization: Bearer ${CRON_SECRET}`, like
 * the other cron routes.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured on the server." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (process.env.SAINIK_BLOG_AUTOPILOT === "off") {
    return NextResponse.json({ success: true, paused: true, published: [] });
  }

  const db: PublisherDb = {
    blogPost: {
      count: (args) => prisma.blogPost.count(args),
      findMany: (args) => prisma.blogPost.findMany(args),
      create: (args) => prisma.blogPost.create(args),
    },
  };

  const result = await publishSainikBatch(db, SAINIK_QUEUE);

  const regionalDb: RegionalPublisherDb = {
    blogPost: {
      findMany: (args) => prisma.blogPost.findMany(args),
      create: (args) => prisma.blogPost.create(args),
    },
  };
  const regional = await publishRegionalBatch(regionalDb, SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);

  if (result.published.length > 0) {
    revalidatePath("/blog");
    revalidatePath("/hi/blog");
    revalidatePath("/sitemap.xml");
    for (const pair of result.published) {
      revalidatePath(`/blog/${pair.slug}`);
      revalidatePath(`/hi/blog/${pair.slug}`);
    }
  }
  if (regional.published.length > 0) {
    revalidatePath("/sitemap.xml");
    for (const item of regional.published) {
      revalidatePath(`/${item.lang}/blog`);
      revalidatePath(`/${item.lang}/blog/${item.slug}`);
      revalidatePath(`/blog/${item.slug}`);
      revalidatePath(`/hi/blog/${item.slug}`);
    }
  }
  if (result.held.length > 0) console.warn("[sainik-blogs] held:", JSON.stringify(result.held));
  if (regional.held.length > 0) console.warn("[sainik-blogs] regional held:", JSON.stringify(regional.held));

  return NextResponse.json({ success: true, ...result, regional });
}
