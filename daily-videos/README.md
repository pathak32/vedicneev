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
