// Puts Hitesh's recorded voice over a daily video's music, before the video
// goes to him for approval. The picture and captions are untouched (copied as
// they are); only the sound changes: the voice is cleaned up (hiss removed,
// silence at the start trimmed, loudness evened out) and the music dips
// under it while he speaks.
//
// Usage: node scripts/daily-videos/add-voice.mjs <video.mp4> <voice clip> <out.mp4> [--start 0.5]
//   --start  seconds into the video where the voice begins (default 0.5)
// The clip can be any phone recording: .m4a, .mp3, .ogg/.opus, .aac, .wav.
// A video with no clip simply goes out with music only; this script is only
// run when a clip exists. Needs ffmpeg and ffprobe.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const startIdx = args.indexOf("--start");
const start = startIdx >= 0 ? Number(args.splice(startIdx, 2)[1]) : 0.5;
const [video, clip, out] = args;
if (!video || !clip || !out || !Number.isFinite(start) || start < 0) {
  console.error("Usage: node scripts/daily-videos/add-voice.mjs <video.mp4> <voice clip> <out.mp4> [--start 0.5]");
  process.exit(2);
}
for (const file of [video, clip]) if (!existsSync(file)) throw new Error(`Not found: ${file}`);

const duration = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
const hasAudio = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video], { encoding: "utf8" }).trim() !== "";

// Clean the voice into a temporary file first, so its real length is known.
const voiceFilter = "highpass=f=80,afftdn=nf=-25,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2,areverse,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000";
const tmp = mkdtempSync(join(tmpdir(), "voice-"));
const cleaned = join(tmp, "voice.wav");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", clip, "-af", voiceFilter, "-ac", "1", cleaned]);
const trimmed = duration(cleaned);
const videoLength = duration(video);
if (!(trimmed > 0)) throw new Error("The voice clip seems to be silent.");
if (start + trimmed > videoLength - 0.3) {
  throw new Error(`The voice runs ${trimmed.toFixed(1)} s from ${start} s, but the video is only ${videoLength.toFixed(1)} s. Re-record it shorter or use a longer video.`);
}

const delayMs = Math.round(start * 1000);
const voice = `[1:a]adelay=${delayMs}|${delayMs},apad[voice]`;
const filter = hasAudio
  ? `${voice};[voice]asplit=2[v1][v2];[0:a]aresample=48000,volume=0.9[music];[music][v1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[ducked];[ducked][v2]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`
  : `${voice};[voice]atrim=0:${videoLength}[a]`;

execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", cleaned, "-filter_complex", filter, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", String(videoLength), "-movflags", "+faststart", out], { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
console.log(`Voice added: ${out} (voice ${trimmed.toFixed(1)} s from ${start} s, video ${videoLength.toFixed(1)} s)`);
