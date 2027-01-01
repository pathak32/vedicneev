# Daily videos

The daily status videos and their captions, posted by the
"Publish daily videos" GitHub workflow (`.github/workflows/publish-daily-videos.yml`).

- Each video lives in a dated folder, e.g. `2026-12-27/vedic-maths.mp4`.
- `queue.json` lists every video with its captions, the earliest time it may
  post (`postAfter`, UTC) and `approved`.
- **Nothing posts until `approved` is `true`.** It is set only after Hitesh OKs
  that exact video and caption.
- `captions` holds one entry per platform; a platform with no caption is skipped:
  - `linkedin`: text (format below), plus `firstComment.linkedin`.
  - `youtube`: `{ "title", "description", "madeForKids" }`. Title up to 100
    characters, no `<` or `>`; the description must include
    `https://vedicmindai.in`; `madeForKids` is Hitesh's choice (true or false);
    optional `"privacy"`: `public` (default), `unlisted` or `private`.
  - `instagram`: text up to 2,200 characters and 30 hashtags. Links in
    Instagram captions aren't clickable, so point to the link in the bio.
  - `facebook`: text up to 5,000 characters.
- `cover` (optional): a `.jpg` under `daily-videos/`, the video's thumbnail
  (see "Covers" below).
- `type` (optional): leave it out for a video. Other kinds of post:
  - `"carousel"`: `images` lists 2 to 10 `.jpg` slides under `daily-videos/`
    (Instagram takes 4:5 to 1.91:1, e.g. 1080x1350). Posts to Instagram and
    Facebook only; both fetch the slides from their public GitHub address.
  - `"text"`: a text-only post to Facebook and LinkedIn only. LinkedIn keeps
    its caption format and first comment (below).
  - `"photo"`: one `.jpg` in `image` (a blog tip card, 1080x1350), posted to
    Instagram, Facebook and LinkedIn. `checkLinks` lists up to 5 https links on
    vedicneev.com or vedicmindai.in (the blog and the ₹99 pack); each must open
    just before each post. If one doesn't, the post waits for the next run (for
    up to 3 hours after it fell due, since blogs publish from 7 AM), then that
    platform's post is recorded as `held` and the run goes red. LinkedIn's first line carries the blog's https link (up
    to 160 characters); `altText` describes the card. `"linkedinAs": "text"`
    posts LinkedIn's caption without the picture, for while the website's
    image route isn't deployed yet.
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

## Links in every post (Hitesh, Jan 1, 2027)

Every new post gets three links where the platform shows links: the site, the
matching blog and a subscribe link to the YouTube channel.

- Sainik School posts: site `https://www.vedicneev.com/go/sainik-99`, the
  matching vedicneev.com blog, and
  `https://www.youtube.com/@vedicmindai?sub_confirmation=1`.
- Other VedicMind posts: `https://vedicmindai.in`, a matching vedicmindai.in
  blog where one fits, and the same subscribe link.
- YouTube description, Facebook and LinkedIn: all three links.
- Instagram captions don't make links clickable, so Instagram points to the
  bio link instead.
- List vedicneev.com links in `checkLinks` on photo posts, so a missing page
  holds the post.

## Text safe zone in the videos

LinkedIn puts the poster's name over the top of a video and the caption over
the bottom, so keep headings and key text out of the top 20% and the bottom
15% of the frame.

## Covers (thumbnails)

Every video gets a cover that hides the answer, so people watch to find it.
Hitesh approved three styles on Dec 30, 2026; they rotate A, B, C from video 3
(W03 = A, W04 = B, W05 = C, W06 = A, ...).

1. Make the cover: `python3 scripts/daily-videos/covers/make_cover.py spec.json cover.jpg`
   (the spec format is at the top of `make_cover.py`).
2. Put it in as the video's first half second, after the voice is added:
   `node scripts/daily-videos/add-cover.mjs <video.mp4> <cover.jpg> <out.mp4>`
3. Commit the cover next to the video and set `"cover"` on the queue entry.

What each platform shows:

- **Instagram:** the cover as the Reel cover (`cover_url`), centre square in the grid.
- **YouTube:** the bot asks YouTube to set the cover as the thumbnail. YouTube
  refuses this on channels it hasn't verified, and for Shorts on most channels;
  the refusal is written under `posted.youtube.thumbnail` and the post still
  counts. The first half second of the Short is the cover either way.
- **Facebook and LinkedIn:** their APIs used here take no cover, so they show
  the first half second, which is the cover.

## One-time setup for YouTube, Instagram and Facebook

Until its secrets are set, a platform is skipped. Run the two helper scripts
on your own computer, inside this repo, and keep the tokens out of chat.

### YouTube (about 15 minutes)

1. In Google Cloud Console, create a project and enable **YouTube Data API v3**.
2. Under **OAuth consent screen**: External, add your email, add the scope
   `https://www.googleapis.com/auth/youtube.upload`, then set the publishing
   status to **In production**. In testing mode the token stops working after 7 days.
3. Under **Credentials**, create an **OAuth client ID** of type **Desktop app**.
4. Run `node scripts/daily-videos/youtube-auth.mjs <CLIENT_ID> <CLIENT_SECRET>`,
   open the link, pick the Google account that owns the channel and allow it.
   Google shows an "unverified app" warning for your own app: choose
   Advanced, then continue.

### Instagram and Facebook (about 20 minutes)

1. Make sure the Instagram account is a **professional** account (Creator or
   Business) and is linked to the Facebook Page.
2. At developers.facebook.com, create a **Business** app and add the use cases
   for managing Page content and publishing to Instagram.
3. In **Graph API Explorer**, pick the app, choose **Get User Access Token** with
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`,
   `instagram_basic`, `instagram_content_publish` and `business_management`,
   and pick the Page and Instagram account when asked.
4. Run `node scripts/daily-videos/meta-token.mjs <APP_ID> <APP_SECRET> <TOKEN>`
   (App ID and secret are under App settings > Basic). It prints the Page ID,
   the Instagram account ID and a Page token that doesn't expire.
5. Switch the app to **Live** mode (it asks for a privacy policy URL). Posts
   from an app in Development mode may be visible only to people with a role
   on the app.

### Save the secrets

```bash
for name in YOUTUBE_CLIENT_ID YOUTUBE_CLIENT_SECRET YOUTUBE_REFRESH_TOKEN \
            META_PAGE_ACCESS_TOKEN INSTAGRAM_USER_ID FACEBOOK_PAGE_ID; do
  gh secret set "$name" -R pathak32/vedicneev   # paste each value when asked
done
```

### Check before anything posts

Run Actions > Publish daily videos > Run workflow with **mode: check** (the
default). It confirms each secret works and prints the YouTube sign-in result,
the Facebook Page name, the Instagram username and today's Instagram posting
count. It posts nothing. Locally: `node scripts/daily-videos/check.mjs` with the
same variables set.

For the first YouTube test, set `"privacy": "unlisted"` in that entry's
`captions.youtube`, so only people with the link can see it. Switch it to
public in YouTube Studio once it looks right. Instagram and Facebook have no
hidden option, so their first test is a real post.


## Rotation across Facebook, Instagram and YouTube

Each new video goes to Facebook in one slot (12:30 PM or 7:30 PM India time),
Instagram in the next slot and YouTube in the one after, so every platform gets
a different video in each slot. LinkedIn takes only the 12:30 PM videos.
`node scripts/daily-videos/rotation.mjs <entry id>` writes those times into the
entry's `postAfter`. It posts nothing; an entry still posts only with
`"approved": true`, and no schedule runs the workflow until Hitesh says yes.

## Hitesh's voice on the videos

Hitesh records a week of scripts at once, one phone voice note per script,
numbered to match the script list. Before a video goes to him for approval,
its clip is mixed in:

    node scripts/daily-videos/add-voice.mjs <video.mp4> <clip.m4a> <out.mp4> [--start 0.5]

The picture and captions stay exactly as they are; the voice is cleaned up and
the music dips under it while he speaks. Any phone format works (.m4a, .mp3,
.ogg/.opus, .wav). A clip longer than the video is refused. A video with no
clip goes out with music only. Clips are kept outside the repo; only the
finished, approved video is committed here.

## Schedule

The workflow runs by itself at 12:30 PM and 7:30 PM India time (plus a retry
30 minutes later) and posts only entries with "approved": true whose time has
come. Add a new approved entry, then give it its slots with
`node scripts/daily-videos/rotation.mjs <entry id>`.
