// Puts a video's cover picture in as its first half second, so every
// platform shows the cover even where its API can't set one (Facebook Reels,
// LinkedIn, and YouTube Shorts on most channels). Instagram also gets the same
// picture as its Reel cover through `cover` in queue.json.
//
// Run it last, after add-voice.mjs, on the finished video, before the video
// goes to Hitesh for approval:
//
//   node scripts/daily-videos/add-cover.mjs <video.mp4> <cover.jpg> <out.mp4> [--seconds 0.5]
//
// The cover is scaled to the video's size; the rest of the video is unchanged
// apart from starting half a second later (voice and music move with it).
// Needs ffmpeg and ffprobe.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const args = process.argv.slice(2);
const secIdx = args.indexOf("--seconds");
const seconds = secIdx >= 0 ? Number(args.splice(secIdx, 2)[1]) : 0.5;
const [video, cover, out] = args;
if (!video || !cover || !out || !(seconds > 0 && seconds <= 2)) {
  console.error("Usage: node scripts/daily-videos/add-cover.mjs <video.mp4> <cover.jpg> <out.mp4> [--seconds 0.5]");
  process.exit(2);
}
for (const file of [video, cover]) if (!existsSync(file)) throw new Error(`Not found: ${file}`);
if (out === video) throw new Error("Write to a new file, so the original stays if something goes wrong.");

const probe = (file, select, entries) =>
  execFileSync("ffprobe", ["-v", "error", "-select_streams", select, "-show_entries", entries, "-of", "csv=p=0", file], { encoding: "utf8" }).trim();
const [width, height, rate] = probe(video, "v:0", "stream=width,height,r_frame_rate").split(",");
const fps = rate.includes("/") ? (Number(rate.split("/")[0]) / Number(rate.split("/")[1])).toFixed(3) : rate;
const sampleRate = probe(video, "a:0", "stream=sample_rate");
if (!sampleRate) throw new Error("The video has no sound track; add the music or voice first.");

const fmt = `aformat=sample_rates=${sampleRate}:channel_layouts=stereo`;
const filter = [
  `[0:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,format=yuv420p,fps=${fps}[cv]`,
  `[2:v]setsar=1,format=yuv420p,fps=${fps}[mv]`,
  `[1:a]${fmt}[ca]`,
  `[2:a]${fmt}[ma]`,
  `[cv][ca][mv][ma]concat=n=2:v=1:a=1[v][a]`,
].join(";");

execFileSync("ffmpeg", [
  "-v", "error", "-y",
  "-loop", "1", "-framerate", fps, "-t", String(seconds), "-i", cover,
  "-f", "lavfi", "-t", String(seconds), "-i", `anullsrc=r=${sampleRate}:cl=stereo`,
  "-i", video,
  "-filter_complex", filter, "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "medium", "-b:v", "3500k", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out,
], { stdio: "inherit" });
console.log(`Cover added: ${out} (cover shows for the first ${seconds} s)`);
