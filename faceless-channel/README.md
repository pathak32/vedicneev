# Vedic Maths Visuals (faceless YouTube channel)

An English channel of short, original, visual maths shortcuts: one Short a
day and one longer video each week. No face and no voice for now: the board
writes itself, subtitles carry the words, and one of the five VedicMindAI
music tracks plays underneath. Every video ends with a practice question and
links to https://vedicmindai.in.

## How it runs

1. **Plan** (`make_specs.py`): writes one spec per video into `specs/`, with
   every answer computed and checked in code. The first plan is 4 weeks:
   28 Shorts (`d01`-`d28`) and 4 long videos (`w1`-`w4`).
2. **Make** (`make_day.py`, workflow *Faceless channel - make videos*):
   renders the next videos and thumbnails into `videos/`, checks each file
   (length, shape, sound, size, title, description) and adds it to
   `queue.json` with `"approved": false`. It keeps 3 videos waiting.
3. **Check** (Claude, daily): watches each waiting video, checks the maths,
   picture, sound, title and description, then sets `"approved": true` and a
   `postAfter` time. Nothing unchecked ever posts.
4. **Post** (`scripts/faceless/publish.mjs`, workflow *Faceless channel - post
   to YouTube*): posts one approved, due video, after checking that the
   signed-in YouTube channel is the one named in `channel.json`.

All of these commit only inside `faceless-channel/`, so no Vercel build starts.
Both timers are off until the first video is approved.

## Adding more video types later

Each spec has a `"type"`. Today there is one, `concept`. A new type needs a
planner that writes specs with the new type and a render function listed in
`TYPES` at the bottom of `render.py`. The queue, the check and the posting
step stay the same.

## Music and voice

- Music: `assets/music/` holds the five VedicMindAI tracks. Each spec names
  one, they rotate day by day, every track is evened out to the same loudness
  and it loops for longer videos. Add or replace a track by dropping an mp3 in
  that folder and naming it in the planner.
- Voice (later): see `voice/README.md`. Drop a recording named after a video's
  id and it is mixed in, with the music lowered under it.

## Setup steps for Hitesh (one time)

1. On your computer, in the repo, sign in to the new channel and get its token:

   ```bash
   node scripts/faceless/youtube-auth.mjs <YOUTUBE_CLIENT_ID> <YOUTUBE_CLIENT_SECRET>
   ```

   In the Google window, pick the **Vedic Maths Visuals** channel, not the
   VedicMindAI one. The script prints the channel name it got and saves the token as the secret below by itself (if the gh tool is installed).
2. Save that token as a repository secret named `YOUTUBE_VMV_REFRESH_TOKEN`
   (GitHub > the repo > Settings > Secrets and variables > Actions > New
   repository secret). Keep it out of chats and screenshots.
3. Verify the channel with your phone at https://www.youtube.com/verify so
   custom thumbnails are allowed.
4. If the channel's name is spelt differently from `Vedic Maths Visuals`,
   change `name` in `channel.json` to match it exactly.

Then run *Faceless channel - post to YouTube* with mode **check**. It signs in,
prints the channel's name and posts nothing.

## Going live

Only after Hitesh says yes to the first video and its title and description:
turn on the two timers (remove the `#` before the schedule lines in both
workflows), merge, and let the daily check approve each video.

## Checked and scheduled (live since Jan 1 2027)

`approved.json` lists the specs Claude has checked (maths, title, description).
`make_day.py` schedules a new video only if its spec is listed and its render
passes the file checks. From Jan 2 2027, India time (UTC in brackets):

| Slot | Time | Specs | Made by |
|---|---|---|---|
| parenting | 8:00 AM (02:30) | `p01`... | `make_parenting.py` |
| trick | 6:00 PM (12:30) | `d02`... (Wednesdays: brain vs calculator race) | `make_specs.py` |
| reasoning | 9:30 PM (16:00) | `r01`... | `make_more.py` |
| aptitude | 5:30 AM (00:00) | `a01`... | `make_more.py` |
| long | Sundays 6:00 PM (12:30) | `w1`... | `make_specs.py` |

Each maths Short ends with a challenge; the next Short in that slot shows the
answer. That is 4 uploads a day, 5 on Sundays, under YouTube's default quota
of about 6 a day. Specs still waiting for a frame check are in `to_check`. To hold a video back, take its id out of `approved.json`
(or set `"approved": false` in `queue.json`). A new video type or a new spec is
not posted until its id is added there after a check.

Each description links the matching vedicmindai.in blog post, the site, and the
channel's own subscribe link (`{SUBSCRIBE}` in a spec becomes the link at
posting time).
