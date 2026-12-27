# Daily videos

The daily status videos and their captions, posted by the
"Publish daily videos" GitHub workflow (`.github/workflows/publish-daily-videos.yml`).

- Each video lives in a dated folder, e.g. `2026-12-27/vedic-maths.mp4`.
- `queue.json` lists every video with its captions, the earliest time it may
  post (`postAfter`, UTC) and `approved`.
- **Nothing posts until `approved` is `true`.** It is set only after Hitesh OKs
  that exact video and caption.
- After each attempt the workflow writes the result under `posted`. An attempt
  is never retried automatically; to retry a failed one, delete its `posted`
  entry by hand after checking LinkedIn that it did not go out.

## LinkedIn caption format

In LinkedIn's video viewer only about the first 40 characters of the caption
show before "...", and posts have no click button. So each LinkedIn post has:

1. **First line:** a short hook with the link, at most 45 characters,
   e.g. `Maths 10x fast 👉 vedicmindai.in`.
2. **Below it:** one or two lines of the real text, then
   `Follow karein roz ek trick ke liye`.
3. **First comment** (`firstComment.linkedin` in `queue.json`): the bot adds it
   right after posting, with the full link `https://vedicmindai.in`.

The workflow stops before posting if the first line lacks the link or is too
long, or if the first comment is missing.

## Text safe zone in the videos

LinkedIn puts the poster's name over the top of a video and the caption over
the bottom, so keep headings and key text out of the top 20% and the bottom
15% of the frame.
