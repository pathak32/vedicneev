"""Renders one faceless-channel video from a spec (JSON).

    python3 faceless-channel/render.py SPEC.json OUT.mp4 [--thumb THUMB.jpg] [--voice VOICE.mp3]

Video types: each spec has a "type": "concept" (whiteboard steps, subtitles,
background music; with "style": "pop" it uses the colourful look in pop.py),
"story" (a chat about a calculation) and "puzzle" (a reasoning or aptitude
question with a countdown). story and puzzle are in pop.py. A new type is
added by writing its render function and listing it in TYPES at the bottom;
the make and publish steps don't change.

A concept spec has "format" ("long" = 1920x1080, "short" = 1080x1920), "tag",
optional "header" (Shorts), "thumb" {"big","line","top","badge"}, "music"
(a file in assets/music/, looped to the video's length), "musicvol" and
"lines": each line has "say" (the narration, shown as subtitles), optional
"dur" (seconds), "clear" (wipe the board first) and "board" items
{"text","x","y" (0..1 of the board),"size","color","w"}.

Voice: with --voice (or a file faceless-channel/voice/<spec id>.mp3, which
make_day.py passes in), the recording starts at 0.6 s and the music drops
under it. With no voice the video has music and subtitles only.
Needs Python 3 with Pillow, and ffmpeg. No network, no AI service.
"""
import argparse, json, math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "assets", "fonts")
MUSIC_DIR = os.path.join(HERE, "assets", "music")
VOICE_START = 0.6
FPS = 30
COL = {"ink": (30, 32, 44), "blue": (28, 63, 170), "red": (214, 40, 40), "green": (22, 140, 70),
       "orange": (230, 110, 10), "grey": (110, 116, 130)}


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, f"InterDisplay-{weight}.otf"), max(8, int(size)))


def timeline(spec):
    t, lines = 0.6, []
    for ln in spec["lines"]:
        dur = ln.get("dur") or max(2.4, len(ln["say"].split()) / 2.5 + 0.9)
        lines.append(dict(ln, t0=t, t1=t + dur))
        t += dur
    return lines, t + 1.2


def render_concept(spec, out, voice=None):
    W, H = (1080, 1920) if spec.get("format") == "short" else (1920, 1080)
    V = H > W
    S = min(W, H) / 1080
    bg = Image.new("RGB", (W, H), (238, 240, 244))
    d = ImageDraw.Draw(bg)
    m = int(40 * S); top = int((170 if V else 60) * S); bot = int((520 if V else 230) * S)
    d.rounded_rectangle((m - 10, top - 10, W - m + 10, H - bot + 10), int(26 * S), fill=(196, 201, 210))
    d.rounded_rectangle((m, top, W - m, H - bot), int(20 * S), fill=(253, 253, 251))
    ft = font("Bold", 30 * S)
    if V:
        d.text((W // 2, top - int(112 * S)), spec.get("header", ""), font=font("Black", 64 * S), fill=COL["blue"], anchor="mm")
        d.text((W // 2, top - int(38 * S)), spec.get("tag", ""), font=ft, fill=COL["grey"], anchor="mm")
    else:
        d.text((W - m - 10, top - int(34 * S)), spec.get("tag", ""), font=ft, fill=COL["grey"], anchor="rm")
    BX0, BY0, BX1, BY1 = m, top, W - m, H - bot

    lines, total = timeline(spec)
    items = []
    for ln in lines:
        board = ln.get("board", [])
        for k, b in enumerate(board):
            items.append(dict(b, t0=ln["t0"] + (ln["t1"] - ln["t0"]) * 0.15 * k / max(1, len(board)) + 0.15))
    clears = [ln["t0"] for ln in lines if ln.get("clear")]
    layers = {}

    def layer(it):
        key = id(it)
        if key not in layers:
            f = font(it.get("w", "Black"), it.get("size", 90) * S)
            tw = int(d.textlength(it["text"], font=f)); th = int(it.get("size", 90) * S * 1.35)
            im = Image.new("RGBA", (tw + 20, th), (0, 0, 0, 0))
            ImageDraw.Draw(im).text((10, 0), it["text"], font=f, fill=COL[it.get("color", "ink")])
            x = BX0 + (BX1 - BX0) * it["x"]; y = BY0 + (BY1 - BY0) * it["y"]
            layers[key] = (im, (int(x - tw / 2 - 10), int(y - th / 2)))
        return layers[key]

    fs = font("SemiBold", (44 if V else 40) * S)

    def wrap(text, maxw):
        out, cur = [], ""
        for w in text.split():
            x = (cur + " " + w).strip()
            if d.textlength(x, font=fs) > maxw and cur:
                out.append(cur); cur = w
            else:
                cur = x
        return out + [cur]

    # Every track is brought to the same loudness first, so no video is much
    # louder or quieter than the one before it. Music loops if it is shorter.
    track = os.path.join(MUSIC_DIR, spec.get("music", "01-pop-bounce.mp3"))
    audio = []
    if os.path.exists(track):
        fade = f"afade=t=in:d=1,afade=t=out:st={total - 2:.2f}:d=2,atrim=0:{total:.2f}"
        audio = ["-stream_loop", "-1", "-i", track]
        if voice:
            audio += ["-i", voice, "-filter_complex",
                      f"[1:a]loudnorm=I=-18:TP=-2,volume={spec.get('musicvol_voice', 0.22)},{fade}[m];"
                      f"[2:a]loudnorm=I=-16:TP=-1.5,adelay={int(VOICE_START * 1000)}:all=1[v];"
                      f"[m][v]amix=inputs=2:duration=first:normalize=0,atrim=0:{total:.2f}[a]"]
        else:
            audio += ["-filter_complex", f"[1:a]loudnorm=I=-18:TP=-2,volume={spec.get('musicvol', 0.8)},{fade}[a]"]
        audio += ["-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "160k", "-ar", "48000"]
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", *audio, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                            "-preset", "veryfast", "-t", f"{total:.2f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for fr in range(int(total * FPS)):
        t = fr / FPS
        im = bg.copy()
        cb = max([c for c in clears if c <= t], default=-1)
        for it in items:
            if cb <= it["t0"] <= t:
                lay, pos = layer(it)
                vis = int(lay.width * min(1, (t - it["t0"]) / 0.6))
                if vis > 0:
                    part = lay.crop((0, 0, vis, lay.height)); im.paste(part, pos, part)
        cur = [ln for ln in lines if ln["t0"] <= t < ln["t1"]]
        if cur:
            dd = ImageDraw.Draw(im); lh = int((60 if V else 54) * S); y0 = H - bot + int((60 if V else 40) * S)
            for k, w in enumerate(wrap(cur[0]["say"], W - 2 * m - 60)):
                dd.text((W // 2, y0 + k * lh + lh // 2), w, font=fs, fill=COL["ink"], anchor="mm")
        enc.stdin.write(im.tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit("ffmpeg failed")
    return total


def thumbnail(spec, out):
    th = spec.get("thumb") or {}
    im = Image.new("RGB", (1280, 720), (253, 253, 251)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1280, 110), fill=COL["blue"])
    d.text((640, 55), th.get("top", "NO CALCULATOR"), font=font("Black", 70), fill="white", anchor="mm")
    big = th.get("big", spec.get("header", ""))
    size = 230
    while d.textlength(big, font=font("Black", size)) > 1180 and size > 80:
        size -= 10
    d.text((640, 330), big, font=font("Black", size), fill=COL["ink"], anchor="mm")
    d.text((640, 560), th.get("line", ""), font=font("Black", 90), fill=COL["green"], anchor="mm")
    badge = th.get("badge", spec.get("tag", "Vedic Maths Visuals"))
    bw = d.textlength(badge, font=font("Bold", 44)) + 80
    d.rounded_rectangle((640 - bw / 2, 630, 640 + bw / 2, 700), 20, fill=COL["orange"])
    d.text((640, 665), badge, font=font("Bold", 44), fill="white", anchor="mm")
    im.save(out, quality=90)


import pop  # the colourful look and the newer video types


def _concept(spec, out, voice=None):
    return (pop.render_concept if spec.get("style") == "pop" else render_concept)(spec, out, voice=voice)


def _concept_thumb(spec, out):
    return (pop.thumbnail if spec.get("style") == "pop" else thumbnail)(spec, out)


TYPES = {"concept": (_concept, _concept_thumb), "story": (pop.render_story, pop.thumbnail),
         "puzzle": (pop.render_puzzle, pop.thumbnail)}


def main():
    ap = argparse.ArgumentParser(description="Render one faceless-channel video from its spec.")
    ap.add_argument("spec"); ap.add_argument("out")
    ap.add_argument("--thumb"); ap.add_argument("--voice")
    a = ap.parse_args()
    spec = json.load(open(a.spec, encoding="utf-8"))
    kind = spec.get("type", "concept")
    if kind not in TYPES:
        raise SystemExit(f"unknown video type {kind!r}; known: {', '.join(TYPES)}")
    make, thumb = TYPES[kind]
    total = make(spec, a.out, voice=a.voice)
    if a.thumb:
        thumb(spec, a.thumb)
    print(f"made {a.out} ({total:.1f} s)")


if __name__ == "__main__":
    main()
