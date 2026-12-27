// The rotation: each new video goes to Facebook in one posting slot, Instagram
// in the next and YouTube in the one after, so each video reaches all three at
// different times and each platform gets a different video in every slot.
// LinkedIn takes only the videos whose Facebook slot is 12:30 PM, at that same
// time, so it gets one a day and none in the evening. With a new video every
// slot:
//
//   slot        Facebook  Instagram  YouTube
//   day 1 12:30   v1        -          -
//   day 1 19:30   v2        v1         -
//   day 2 12:30   v3        v2         v1
//   day 2 19:30   v4        v3         v2
//
// Usage: node scripts/daily-videos/rotation.mjs <entry id>
// Gives that entry per-platform postAfter times, starting in the first free
// Facebook slot after now and after every other entry's Facebook slot. It
// changes only queue.json and posts nothing; posting still needs
// "approved": true and the workflow to run.
import { readFileSync, writeFileSync } from "node:fs";

import { dueAt } from "./queue.mjs";

// Posting slots in India time (UTC+05:30), the times recommended in the
// research: 12:30 PM and 7:30 PM. A change here needs Hitesh's OK.
export const SLOTS_IST = ["12:30", "19:30"];
export const ROTATION = ["facebook", "instagram", "youtube"];
const IST_OFFSET_MIN = 330;
const LINKEDIN_SLOT = "12:30";

/** Slot times strictly after `after`, as Date objects, in order. */
export function slotsAfter(after, count) {
  const slots = [];
  const ist = new Date(after.getTime() + IST_OFFSET_MIN * 60_000);
  for (let day = 0; slots.length < count; day += 1) {
    for (const time of SLOTS_IST) {
      const [h, m] = time.split(":").map(Number);
      const utc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + day, h, m) - IST_OFFSET_MIN * 60_000;
      if (utc > after.getTime() && slots.length < count) slots.push(new Date(utc));
    }
  }
  return slots;
}

const isLinkedInSlot = (date) => {
  const ist = new Date(date.getTime() + IST_OFFSET_MIN * 60_000);
  return `${String(ist.getUTCHours()).padStart(2, "0")}:${String(ist.getUTCMinutes()).padStart(2, "0")}` === LINKEDIN_SLOT;
};

/** Per-platform postAfter for a video whose Facebook slot is `first`. */
export function rotationTimes(first) {
  const [, ...later] = [first, ...slotsAfter(first, ROTATION.length - 1)];
  const times = { [ROTATION[0]]: first.toISOString() };
  ROTATION.slice(1).forEach((platform, i) => { times[platform] = later[i].toISOString(); });
  if (isLinkedInSlot(first)) times.linkedin = first.toISOString();
  return times;
}

/** The next free Facebook slot: after `now` and after every queued Facebook slot. */
export function nextFirstSlot(queue, now = new Date()) {
  const taken = (queue.entries ?? []).map((entry) => Date.parse(dueAt(entry, ROTATION[0]) ?? "")).filter((t) => !Number.isNaN(t));
  const after = new Date(Math.max(now.getTime(), ...taken));
  return slotsAfter(after, 1)[0];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const id = process.argv[2];
  const path = "daily-videos/queue.json";
  const queue = JSON.parse(readFileSync(path, "utf8"));
  const entry = queue.entries.find((e) => e.id === id);
  if (!entry) {
    console.error(`No entry "${id}" in ${path}.`);
    process.exit(1);
  }
  const others = { ...queue, entries: queue.entries.filter((e) => e !== entry) };
  entry.postAfter = rotationTimes(nextFirstSlot(others));
  writeFileSync(path, JSON.stringify(queue, null, 2) + "\n");
  console.log(`${id}:`, entry.postAfter);
}
