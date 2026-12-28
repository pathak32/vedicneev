// Makes a voice track from a script with Hitesh's cloned voice on ElevenLabs,
// for weeks when he has no time to record. The result is an .mp3 that then
// goes over a video with add-voice.mjs, exactly like a phone recording, and
// the finished video still waits for his OK like every other video.
//
// Usage: node scripts/daily-videos/tts-voice.mjs <script.txt> <out.mp3>
// Needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in the environment (GitHub
// secrets in the "Make cloned voice" workflow). The key is never printed.
//
// Script files live in daily-videos/voice-text/. Hindi words read best in
// Devanagari, English words in Latin letters, and numbers spelled out as he'd
// say them. <break time="0.8s" /> adds a pause (up to 3 s).
import { readFileSync, writeFileSync } from "node:fs";

const MODEL = "eleven_multilingual_v2"; // handles Hindi + English in one sentence
const MAX_CHARS = 2500; // a daily script is ~300; this guards against a wrong file

export function voiceRequest(text, voiceId, apiKey) {
  const clean = text.replace(/^#.*$/gm, "").trim(); // lines starting with # are notes
  if (!clean) throw new Error("The script is empty.");
  if (clean.length > MAX_CHARS) throw new Error(`The script is ${clean.length} characters; keep it under ${MAX_CHARS}.`);
  if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId ?? "")) throw new Error("ELEVENLABS_VOICE_ID is missing or doesn't look like a voice ID.");
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is missing.");
  return {
    url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    init: {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: clean,
        model_id: MODEL,
        voice_settings: { stability: 0.45, similarity_boost: 0.85, style: 0.25, use_speaker_boost: true },
      }),
    },
    characters: clean.length,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [scriptPath, out] = process.argv.slice(2);
  if (!scriptPath || !out) {
    console.error("Usage: node scripts/daily-videos/tts-voice.mjs <script.txt> <out.mp3>");
    process.exit(2);
  }
  const { url, init, characters } = voiceRequest(readFileSync(scriptPath, "utf8"), process.env.ELEVENLABS_VOICE_ID, process.env.ELEVENLABS_API_KEY);
  const res = await fetch(url, init);
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300).replaceAll(process.env.ELEVENLABS_API_KEY, "***");
    console.error(`ElevenLabs said ${res.status}: ${detail}`);
    process.exit(1);
  }
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log(`Voice made: ${out} (${characters} characters used)`);
}
