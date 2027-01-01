"""The colourful "pop" look for the faceless channel (Shorts, 1080x1920).

A moving gradient background with soft glowing lights and drifting maths
symbols, a big bold channel heading, numbers that fly in with depth and glow,
and a solid subtitle card kept above YouTube's bottom overlay and clear of the
buttons on the right. Every Short opens with a 2-second hook (the problem and
its surprising answer, or a challenge) so viewers stay.

Types here: concept (render_concept), story (a chat between two people or a
family about a calculation), puzzle (a reasoning or aptitude question with 4
options and a countdown). render.py picks them by spec "type" (and "style":
"pop" for concept). Pillow and ffmpeg only.
"""
import math, os, random, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "assets", "fonts")
MUSIC_DIR = os.path.join(HERE, "assets", "music")
FPS = 30
W, H = 1080, 1920
BRAND = "VEDIC MATHS VISUALS"
# Safe areas on a Short: the bottom ~360 px carry YouTube's title and channel
# line, and the action buttons sit on the right from about 55% down.
HEAD_H = 280
BOARD = (50, 310, W - 50, 1250)
CARD = (50, 1290, W - 150, 1560)
HOOK = 2.4

COL = {"ink": (255, 255, 255), "white": (255, 255, 255), "blue": (110, 220, 255), "green": (130, 255, 150),
       "orange": (255, 210, 60), "yellow": (255, 210, 60), "red": (255, 125, 115), "grey": (205, 210, 235),
       "pink": (255, 130, 210)}
DARK = (22, 18, 48)


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, f"InterDisplay-{weight}.otf"), max(8, int(size)))


def ease_back(x):
    x = max(0.0, min(1.0, x)); c = 1.9
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


def wrap(d, text, f, maxw):
    out, cur = [], ""
    for w in text.split():
        x = (cur + " " + w).strip()
        if d.textlength(x, font=f) > maxw and cur:
            out.append(cur); cur = w
        else:
            cur = x
    return out + [cur]


# ── Background: gradient, glowing lights, drifting symbols ───────────────
class Background:
    def __init__(self, seed=7, top=(58, 28, 158), bottom=(8, 104, 176)):
        g = Image.new("RGB", (1, H))
        for y in range(H):
            k = y / (H - 1)
            g.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * k) for i in range(3)))
        self.base = g.resize((W, H))
        rnd = random.Random(seed)
        self.lights = []
        for _ in range(12):
            r = rnd.randint(60, 180)
            col = rnd.choice([(255, 90, 200), (90, 220, 255), (255, 210, 60), (140, 110, 255)])
            spr = Image.new("RGBA", (r * 4, r * 4), (0, 0, 0, 0))
            ImageDraw.Draw(spr).ellipse((r, r, r * 3, r * 3), fill=col + (rnd.randint(50, 95),))
            spr = spr.filter(ImageFilter.GaussianBlur(r * 0.6))
            self.lights.append((spr, rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(8, 22), rnd.uniform(0, 6.28)))
        self.syms = []
        for _ in range(14):
            ch = rnd.choice("×÷+−=%√")
            sz = rnd.randint(70, 150)
            f = font("Black", sz)
            spr = Image.new("RGBA", (sz * 2, sz * 2), (0, 0, 0, 0))
            ImageDraw.Draw(spr).text((sz, sz), ch, font=f, fill=(255, 255, 255, rnd.randint(18, 34)), anchor="mm")
            self.syms.append((spr, rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(14, 34), rnd.uniform(0, 6.28)))

    def frame(self, t):
        im = self.base.copy()
        for spr, x, y, v, ph in self.lights:
            yy = (y - v * t) % (H + spr.height) - spr.height / 2
            xx = x + 40 * math.sin(t * 0.5 + ph)
            im.paste(spr, (int(xx - spr.width / 2), int(yy - spr.height / 2)), spr)
        for spr, x, y, v, ph in self.syms:
            yy = (y - v * t) % (H + spr.height) - spr.height / 2
            xx = x + 25 * math.sin(t * 0.7 + ph)
            im.paste(spr, (int(xx - spr.width / 2), int(yy - spr.height / 2)), spr)
        return im


def header_layer(title):
    """Top band: big bold channel name and the video's headline."""
    lay = Image.new("RGBA", (W, HEAD_H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rectangle((0, 0, W, HEAD_H), fill=DARK + (215,))
    d.rectangle((0, HEAD_H - 8, W, HEAD_H), fill=COL["yellow"] + (255,))
    if W > H:   # wide long video: channel name on the left, the headline on the right
        f = font("Black", 64); y = (HEAD_H - 8) // 2
        d.text((64, y + 4), BRAND, font=f, fill=(0, 0, 0, 160), anchor="lm")
        d.text((60, y), BRAND, font=f, fill=COL["yellow"] + (255,), anchor="lm")
        room = W - 120 - d.textlength(BRAND, font=f) - 80
        size = 60
        while d.textlength(title, font=font("Black", size)) > room and size > 32:
            size -= 2
        d.text((W - 60, y), title, font=font("Black", size), fill=(255, 255, 255, 255), anchor="rm")
        return lay
    f = font("Black", 78)
    d.text((W // 2 + 4, 82 + 5), BRAND, font=f, fill=(0, 0, 0, 160), anchor="mm")
    d.text((W // 2, 82), BRAND, font=f, fill=COL["yellow"] + (255,), anchor="mm")
    size = 66
    while d.textlength(title, font=font("Black", size)) > W - 80 and size > 36:
        size -= 2
    d.text((W // 2, 192), title, font=font("Black", size), fill=(255, 255, 255, 255), anchor="mm")
    return lay


def glass(box, radius=40, alpha=34):
    x0, y0, x1, y1 = box
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x0 + 10, y0 + 16, x1 + 10, y1 + 16), radius, fill=(0, 0, 0, 70))
    lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    d.rounded_rectangle(box, radius, fill=(255, 255, 255, alpha), outline=(255, 255, 255, 110), width=3)
    return lay


def text_sprite(text, size, color, weight="Black"):
    """Bold text with a soft glow and a dropped shadow for depth."""
    f = font(weight, size)
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    tw = int(tmp.textlength(text, font=f)); th = int(size * 1.3)
    pad = int(size * 0.5)
    im = Image.new("RGBA", (tw + 2 * pad, th + 2 * pad), (0, 0, 0, 0))
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((pad, pad), text, font=f, fill=color + (200,))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(size * 0.18)))
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((pad + size * 0.05, pad + size * 0.08), text, font=f, fill=(10, 8, 30, 200))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))
    ImageDraw.Draw(im).text((pad, pad), text, font=f, fill=color + (255,))
    return im


def fly(im, sprite, cx, cy, p, fade=True):
    """Pastes sprite centred at (cx, cy), flying in (scale up with overshoot) as p goes 0 -> 1."""
    if p <= 0:
        return
    s = 0.25 + 0.75 * ease_back(min(1, p))
    w, h = max(1, int(sprite.width * s)), max(1, int(sprite.height * s))
    spr = sprite.resize((w, h), Image.BILINEAR) if (w, h) != sprite.size else sprite
    if fade and p < 1:
        spr = spr.copy(); spr.putalpha(spr.getchannel("A").point(lambda a: int(a * min(1, p * 1.6))))
    im.paste(spr, (int(cx - w / 2), int(cy - h / 2 + (1 - min(1, p)) * 60)), spr)


def card_layer(text):
    """The subtitle card: solid white, dark bold text, easy to read on a phone."""
    x0, y0, x1, y1 = CARD
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    f = font("Bold", CARD_FONT)   # 62 on a Short (54 was too small on a phone)
    rows = wrap(d, text, f, x1 - x0 - 70)
    while len(rows) > CARD_ROWS and f.size > 40:
        f = font("Bold", f.size - 4); rows = wrap(d, text, f, x1 - x0 - 70)
    lh = int(f.size * 1.22); hh = len(rows) * lh + 60
    yc = (y0 + y1) // 2
    d.rounded_rectangle((x0, yc - hh // 2, x1, yc + hh // 2), 34, fill=(255, 255, 255, 245), outline=COL["yellow"] + (255,), width=6)
    for k, r in enumerate(rows):
        d.text(((x0 + x1) // 2, yc - (len(rows) - 1) * lh / 2 + k * lh), r, font=f, fill=DARK + (255,), anchor="mm")
    return lay


class Cards:
    def __init__(self):
        self.cache = {}

    def get(self, text):
        if text not in self.cache:
            self.cache[text] = card_layer(text)
        return self.cache[text]


def draw_hook(im, t, hook):
    """First seconds: the problem slams in big, then the surprising answer or the challenge flashes."""
    big = hook.get("big", ""); line = hook.get("line", "")
    if not hasattr(draw_hook, "_c") or draw_hook._c[0] != (big, line):
        size = 230 if H > W else 200
        tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
        while tmp.textlength(big, font=font("Black", size)) > W - 120 and size > 80:
            size -= 10
        ls = 96
        while tmp.textlength(line, font=font("Black", ls)) > W - 100 and ls > 40:
            ls -= 4
        draw_hook._c = ((big, line), text_sprite(big, size, COL["white"]), text_sprite(line, ls, COL["yellow"]))
    _, sb, sl = draw_hook._c
    cy = (BOARD[1] + BOARD[3]) // 2
    shake = 10 * math.sin(t * 60) * max(0, 1 - t / 0.5)
    fly(im, sb, W // 2 + shake, cy - HOOK_DY[0], t / 0.35)
    if t > 0.9:
        blink = 1 if t > 1.5 or int(t * 10) % 2 == 0 else 0.6
        fly(im, sl, W // 2, cy + HOOK_DY[1], (t - 0.9) / 0.3 * blink)


def encode(spec, out, total, frame):
    track = os.path.join(MUSIC_DIR, spec.get("music", "01-pop-bounce.mp3"))
    audio = []
    if os.path.exists(track):
        fade = f"afade=t=in:d=0.3,afade=t=out:st={total - 2:.2f}:d=2,atrim=0:{total:.2f}"
        audio = ["-stream_loop", "-1", "-i", track, "-filter_complex",
                 f"[1:a]loudnorm=I=-18:TP=-2,volume={spec.get('musicvol', 0.8)},{fade}[a]",
                 "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "160k", "-ar", "48000"]
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", *audio, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                            "-preset", "veryfast", "-t", f"{total:.2f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for fr in range(int(total * FPS)):
        enc.stdin.write(frame(fr / FPS).convert("RGB").tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit("ffmpeg failed")


def timed(lines, start, per_word=2.3, extra=1.2, least=2.6):
    t, out = start, []
    for ln in lines:
        dur = ln.get("dur") or max(least, len(ln["say"].split()) / per_word + extra)
        out.append(dict(ln, t0=t, t1=t + dur)); t += dur
    return out, t


def default_hook(spec):
    th = spec.get("thumb") or {}
    return spec.get("hook") or {"big": th.get("big", ""), "line": th.get("line", ""), "say": "Can you do this in your head?"}


# ── Concept: board steps that fly in ─────────────────────────────────────
_race_cache = {}


def draw_race(im, t, race):
    """Two lanes on the board: the calculator types key by key; the mind gives the answer first."""
    x0, y0, x1, y1 = BOARD
    mid = (x0 + x1) // 2
    d = ImageDraw.Draw(im)
    keys, ans = race["keys"], race["answer"]
    tc, tm = race["calc_time"], race["mind_time"]
    for i, (label, col) in enumerate((("CALCULATOR", COL["grey"]), ("VEDIC MIND", COL["yellow"]))):
        cx = x0 + (mid - x0) // 2 if i == 0 else mid + (x1 - mid) // 2
        d.text((cx, y0 + 70), label, font=font("Black", 54), fill=col + (255,), anchor="mm")
        done = tc if i == 0 else tm
        clock = min(t, done)
        d.text((cx, y0 + 150), f"{clock:0.1f} s", font=font("Black", 64), fill=(255, 255, 255, 255), anchor="mm")
        if i == 0:   # a little calculator screen filling key by key
            d.rounded_rectangle((cx - 210, y0 + 230, cx + 210, y0 + 380), 24, fill=(20, 30, 40, 230), outline=COL["grey"] + (255,), width=4)
            n = min(len(keys), int(t / (tc * 0.85) * len(keys)) + 1) if t < tc else len(keys)
            shown = keys[:n] + (ans if t >= tc else "")
            fs = 64
            while d.textlength(shown, font=font("Bold", fs)) > 380 and fs > 30:
                fs -= 4
            d.text((cx + 190, y0 + 305), shown, font=font("Bold", fs), fill=(120, 255, 160, 255), anchor="rm")
        else:
            if t >= tm:
                key = ("ans", ans)
                if key not in _race_cache:
                    _race_cache[key] = text_sprite(ans, 130, COL["green"])
                fly(im, _race_cache[key], cx, y0 + 305, (t - tm) / 0.35)
            else:
                d.text((cx, y0 + 305), "thinking" + "." * (int(t * 3) % 4), font=font("Bold", 50), fill=COL["grey"] + (255,), anchor="mm")
        if t >= done:
            won = i == 1
            tag = "WINNER!" if won else "too slow"
            tw = d.textlength(tag, font=font("Black", 56)) + 60
            d.rounded_rectangle((cx - tw / 2, y0 + 470, cx + tw / 2, y0 + 560), 30, fill=(COL["green"] if won else (90, 90, 110)) + (255,))
            d.text((cx, y0 + 515), tag, font=font("Black", 56), fill=DARK + (255,) if won else (230, 230, 240, 255), anchor="mm")
    d.line((mid, y0 + 40, mid, y1 - 60), fill=(255, 255, 255, 90), width=4)
    d.text((mid, y1 - 110), race["show"], font=font("Black", 96), fill=(255, 255, 255, 255), anchor="mm")


LAYOUTS = {   # Shorts are 1080x1920; long videos are wide 1920x1080 with the same look
    "short": dict(W=1080, H=1920, HEAD_H=280, BOARD=(50, 310, 1030, 1250), CARD=(50, 1290, 930, 1560), CARD_FONT=62, BOARD_SCALE=1.22, BOARD_YSPREAD=1.0, CARD_ROWS=3, HOOK_DY=(110, 150)),
    "long": dict(W=1920, H=1080, HEAD_H=130, BOARD=(70, 165, 1850, 835), CARD=(170, 858, 1750, 1052), CARD_FONT=54, BOARD_SCALE=1.0, BOARD_YSPREAD=1.25, CARD_ROWS=2, HOOK_DY=(70, 140)),
}
CARD_FONT, BOARD_SCALE, CARD_ROWS, HOOK_DY, BOARD_YSPREAD = 62, 1.22, 3, (110, 150), 1.0


def use_layout(fmt):
    """Sets the frame size and the boxes for a Short or a wide long video."""
    globals().update(LAYOUTS["long" if fmt == "long" else "short"])
    Cards.shared = None


def render_concept(spec, out, voice=None):
    use_layout(spec.get("format"))
    try:
        return _render_concept(spec, out, voice)
    finally:
        use_layout("short")


def _render_concept(spec, out, voice=None):
    bg = Background(seed=hash(spec["id"]) % 1000)
    title = spec.get("header") or (spec.get("captions") or {}).get("title", "").split(" |")[0].split(" (")[0]
    head = header_layer(title); panel = glass(BOARD); cards = Cards()
    hook = default_hook(spec)
    race = spec.get("race")            # Vedic maths vs calculator: a race before the explanation
    RACE = race["dur"] if race else 0.0
    lines, end = timed(spec["lines"], HOOK + RACE, 2.5, 0.9, 2.4)
    total = end + 1.2
    items = []
    for ln in lines:
        for k, b in enumerate(ln.get("board", [])):
            items.append((b, ln["t0"] + 0.15 + 0.3 * k, ln))
    clears = [ln["t0"] for ln in lines if ln.get("clear")]
    sprites = {}

    def sprite(b):
        if id(b) not in sprites:
            sprites[id(b)] = text_sprite(b["text"], b.get("size", 90) * BOARD_SCALE, COL[b.get("color", "ink")], b.get("w", "Black"))
        return sprites[id(b)]

    def frame(t):
        im = bg.frame(t).convert("RGBA")
        im.alpha_composite(panel)
        if t < HOOK:
            draw_hook(im, t, hook)
            im.alpha_composite(cards.get(hook.get("say", "Watch this.")))
        elif t < HOOK + RACE:
            draw_race(im, t - HOOK, race)
            im.alpha_composite(cards.get(race.get("say", "Brain vs calculator. Go!")))
        else:
            cb = max([c for c in clears if c <= t], default=-1)
            for b, t0, ln in items:
                if cb <= ln["t0"] and t0 <= t:
                    x0, y0, x1, y1 = BOARD
                    yy = b["y"] + (b["y"] - 0.47) * (BOARD_YSPREAD - 1)  # wide board: steps spread out more (Shorts unchanged)
                    fly(im, sprite(b), x0 + (x1 - x0) * b["x"], y0 + (y1 - y0) * yy, (t - t0) / 0.45)
            cur = [ln for ln in lines if ln["t0"] <= t < ln["t1"]]
            if cur:
                im.alpha_composite(cards.get(cur[0]["say"]))
        im.alpha_composite(head, (0, 0))
        return im

    encode(spec, out, total, frame)
    return total


def face(who, size=120):
    """A simple shaded cartoon face (no real person): skin, hair, eyes, smile, shirt colour."""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if who.get("animal"):
        return _ring(animal_face(who["animal"], S), S, size)
    skin = tuple(who.get("skin", (241, 194, 150))); hair = tuple(who.get("hair", (40, 30, 30)))
    col = COL[who.get("color", "blue")]
    d.ellipse((S * .05, S * .62, S * .95, S * 1.3), fill=col + (255,))                       # shirt
    d.ellipse((S * .2, S * .12, S * .8, S * .78), fill=skin + (255,))                        # head
    shade = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shade).ellipse((S * .38, S * .3, S * .86, S * .8), fill=(120, 60, 30, 60))
    im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(S * .05)))
    if who.get("long_hair"):
        d.ellipse((S * .14, S * .08, S * .86, S * .5), fill=hair + (255,))
        d.rectangle((S * .14, S * .3, S * .26, S * .75), fill=hair + (255,)); d.rectangle((S * .74, S * .3, S * .86, S * .75), fill=hair + (255,))
    else:
        d.chord((S * .18, S * .08, S * .82, S * .58), 180, 360, fill=hair + (255,))
    d.ellipse((S * .36, S * .42, S * .44, S * .52), fill=(30, 30, 40, 255)); d.ellipse((S * .56, S * .42, S * .64, S * .52), fill=(30, 30, 40, 255))
    d.ellipse((S * .385, S * .44, S * .41, S * .465), fill=(255, 255, 255, 255)); d.ellipse((S * .585, S * .44, S * .61, S * .465), fill=(255, 255, 255, 255))
    d.arc((S * .38, S * .5, S * .62, S * .68), 20, 160, fill=(150, 50, 50, 255), width=int(S * .025))
    if who.get("glasses"):
        for x in (.4, .6):
            d.ellipse((S * (x - .075), S * .4, S * (x + .075), S * .54), outline=(30, 30, 40, 255), width=int(S * .018))
        d.line((S * .475, S * .47, S * .525, S * .47), fill=(30, 30, 40, 255), width=int(S * .018))
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).ellipse((S * .28, S * .18, S * .5, S * .34), fill=(255, 255, 255, 70))
    im.alpha_composite(hl.filter(ImageFilter.GaussianBlur(S * .03)))
    return _ring(im, S, size)


def animal_face(kind, S):
    """Simple cartoon animals for the fable stories: monkey, crocodile, hare, lion."""
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    eye = lambda x, y, r: (d.ellipse((S * (x - r), S * (y - r), S * (x + r), S * (y + r)), fill=(30, 30, 40, 255)),
                           d.ellipse((S * (x - r * .35), S * (y - r * .6), S * (x + r * .15), S * (y - r * .1)), fill=(255, 255, 255, 255)))
    if kind == "monkey":
        br, tan = (140, 86, 48, 255), (245, 210, 160, 255)
        for x in (.14, .86):
            d.ellipse((S * (x - .13), S * .3, S * (x + .13), S * .56), fill=br); d.ellipse((S * (x - .08), S * .35, S * (x + .08), S * .51), fill=tan)
        d.ellipse((S * .2, S * .12, S * .8, S * .82), fill=br)
        d.ellipse((S * .28, S * .28, S * .5, S * .52), fill=tan); d.ellipse((S * .5, S * .28, S * .72, S * .52), fill=tan)
        d.ellipse((S * .3, S * .42, S * .7, S * .76), fill=tan)
        eye(.4, .41, .045); eye(.6, .41, .045)
        d.ellipse((S * .46, S * .54, S * .48, S * .56), fill=(60, 30, 20, 255)); d.ellipse((S * .52, S * .54, S * .54, S * .56), fill=(60, 30, 20, 255))
        d.arc((S * .39, S * .55, S * .61, S * .7), 20, 160, fill=(120, 40, 30, 255), width=int(S * .022))
    elif kind == "crocodile":
        g, dg = (70, 160, 80, 255), (40, 110, 55, 255)
        d.rounded_rectangle((S * .2, S * .4, S * .8, S * .9), int(S * .16), fill=g)
        d.ellipse((S * .18, S * .15, S * .82, S * .62), fill=g)
        for x in (.36, .64):
            d.ellipse((S * (x - .1), S * .1, S * (x + .1), S * .3), fill=g); d.ellipse((S * (x - .065), S * .13, S * (x + .065), S * .27), fill=(255, 250, 220, 255))
        eye(.36, .2, .035); eye(.64, .2, .035)
        d.ellipse((S * .41, S * .5, S * .45, S * .54), fill=dg); d.ellipse((S * .55, S * .5, S * .59, S * .54), fill=dg)
        d.arc((S * .25, S * .5, S * .75, S * .8), 15, 165, fill=dg, width=int(S * .025))
        for k in range(6):
            x = .32 + k * .07
            d.polygon([(S * x, S * .73), (S * (x + .035), S * .79), (S * (x + .07), S * .73)], fill=(255, 255, 255, 255))
    return im


def _ring(im, S, size):
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse((0, 0, S - 1, S - 1), fill=(255, 255, 255, 255))
    circ = Image.new("RGBA", (S, S), (0, 0, 0, 0)); circ.paste(im, (0, 0), ring)
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse((0, 0, S - 1, S - 1), fill=(255, 255, 255, 255))
    inner = Image.new("L", (S, S), 0); ImageDraw.Draw(inner).ellipse((S * .04, S * .04, S * .96, S * .96), fill=255)
    bgc = Image.new("RGBA", (S, S), (255, 230, 150, 255)); bgc.alpha_composite(im)
    out.paste(bgc, (0, 0), inner)
    return out.resize((size, size), Image.LANCZOS)


# ── Story: a chat about a calculation, with the working on a board ───────
def render_story(spec, out, voice=None):
    bg = Background(seed=11, top=(120, 30, 120), bottom=(20, 80, 170))
    head = header_layer(spec.get("header", "")); cards = Cards()
    CH = (40, 300, W - 40, 1010)       # chat
    BD = (50, 1040, W - 150, 1540)     # board (clear of the buttons)
    panel = glass(BD)
    hook = default_hook(spec)
    people = spec["people"]
    lines, end = timed(spec["lines"], HOOK)
    moral = spec.get("moral")          # fable stories end on the moral, big, with one line pointing to the description
    total = end + (5.0 if moral else 1.5)
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    moral_sprites = []
    if moral:
        moral_sprites.append(text_sprite("MORAL OF THE STORY", 64, COL["yellow"]))
        ms = 104
        while True:
            rows = wrap(tmp, moral["text"], font("Black", ms), BOARD[2] - BOARD[0] - 80)
            if len(rows) <= 3 or ms <= 64:
                break
            ms -= 6
        moral_sprites += [text_sprite(r, ms, COL["white"]) for r in rows]
    # One speaker at a time, in big type: small stacked chat bubbles were hard to read on a phone.
    fn = font("Black", 50)
    bubbles = []
    for ln in lines:
        who = people[ln["who"]]; left = ln["who"] == "A"; narr = who.get("narrator")
        size = 74
        while True:
            fb = font("Bold", size); rows = wrap(tmp, ln["say"], fb, W - 80 - 110)
            if len(rows) <= 4 or size <= 56:
                break
            size -= 4
        lh = int(size * 1.25)
        bh = len(rows) * lh + 70
        im = Image.new("RGBA", (W - 80, bh + 230), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
        col = COL[who.get("color", "blue")]
        if narr:
            g.text(((W - 80) // 2, 150), who["name"], font=fn, fill=col + (255,), anchor="mm")
        else:
            fx = 40 if left else W - 80 - 40 - 190
            im.alpha_composite(face(who, 190), (fx, 0))
            nx = fx + 215 if left else fx - 25
            g.text((nx, 95), who["name"], font=fn, fill=col + (255,), anchor="lm" if left else "rm")
        y0 = 210
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((8, y0 + 10, W - 80 - 2, y0 + bh + 10), 40, fill=(0, 0, 0, 90))
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
        g.rounded_rectangle((0, y0, W - 80 - 10, y0 + bh), 40, fill=(236, 226, 255, 252) if narr else (255, 255, 255, 252) if left else (255, 240, 190, 252),
                            outline=col + (255,), width=6)
        for k, r in enumerate(rows):
            g.text((55, y0 + 35 + k * lh), r, font=fb, fill=DARK + (255,))
        bubbles.append(im)
    sprites = {}

    def sprite(b):
        if id(b) not in sprites:
            size = max(b.get("size", 90), 68)   # board lines at least 68 px, shrunk only to fit the board's width
            while tmp.textlength(b["text"], font=font(b.get("w", "Black"), size)) > (BD[2] - BD[0]) - 60 and size > 44:
                size -= 2
            sprites[id(b)] = text_sprite(b["text"], size, COL[b.get("color", "ink")], b.get("w", "Black"))
        return sprites[id(b)]

    def frame(t):
        im = bg.frame(t).convert("RGBA")
        if t < HOOK:
            im.alpha_composite(glass(BOARD) if not hasattr(frame, "g") else frame.g)
            frame.g = getattr(frame, "g", None) or glass(BOARD)
            draw_hook(im, t, hook)
            im.alpha_composite(cards.get(hook.get("say", "Watch this.")))
        elif moral and t >= end:
            im.alpha_composite(frame.g if hasattr(frame, "g") else glass(BOARD))
            n = len(moral_sprites); rh = int(moral_sprites[1].height * 0.62)
            top = (BOARD[1] + BOARD[3]) // 2 - ((n - 1) * rh + 150) // 2
            ys = [top] + [top + 150 + (k + 0.5) * rh for k in range(n - 1)]
            for k, (sp, y) in enumerate(zip(moral_sprites, ys)):
                fly(im, sp, W // 2, y, (t - end - 0.2 * k) / 0.45)
            im.alpha_composite(cards.get(moral.get("cta", "More like this: link in the description")))
        else:
            im.alpha_composite(panel)
            cur = [k for k, ln in enumerate(lines) if ln["t0"] <= t]
            if cur:
                k = cur[-1]; b = bubbles[k]; p = min(1, (t - lines[k]["t0"]) / 0.25)
                if p < 1:
                    b = b.copy(); b.putalpha(b.getchannel("A").point(lambda a: int(a * p)))
                y = CH[1] + ((CH[3] - CH[1]) - b.height) // 2
                im.paste(b, (40, int(y + (1 - p) * 40)), b)
            cb = max([ln["t0"] for ln in lines if ln.get("clear") and ln["t0"] <= t], default=-1)
            for ln in lines:
                for k, b in enumerate(ln.get("board", [])):
                    t0 = ln["t0"] + 0.3 + 0.3 * k
                    if cb <= ln["t0"] and t0 <= t:
                        fly(im, sprite(b), BD[0] + (BD[2] - BD[0]) * b["x"], BD[1] + (BD[3] - BD[1]) * b["y"], (t - t0) / 0.45)
        im.alpha_composite(head, (0, 0))
        return im

    encode(spec, out, total, frame)
    return total


# ── Puzzle: question, options, countdown, answer, working ────────────────
def render_puzzle(spec, out, voice=None):
    bg = Background(seed=23, top=(16, 90, 120), bottom=(70, 30, 150))
    head = header_layer(spec.get("header", "")); cards = Cards()
    hook = spec.get("hook") or {"big": spec["show"], "line": f"Only {spec.get('think', 5)} seconds!", "say": "Most people miss this one. Can you get it?"}
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    fq = font("Bold", 52)
    qrows = wrap(tmp, spec["question"], fq, W - 160)
    size = 120
    while tmp.textlength(spec["show"], font=font("Black", size)) > W - 140 and size > 50:
        size -= 6
    show = text_sprite(spec["show"], size, COL["yellow"])
    OY = 700
    boxes = [(70 + (i % 2) * 480, OY + (i // 2) * 180, 70 + (i % 2) * 480 + 450, OY + (i // 2) * 180 + 150) for i in range(4)]
    letters = "ABCD"
    t_intro = HOOK + max(3.0, len(spec["question"].split()) / 2.3 + 1.2)
    think = spec.get("think", 5)
    t_think = t_intro + think
    t_reveal = t_think + 2.4
    ex, t_out = timed(spec["explain"], t_reveal, least=2.8)
    total = t_out + max(3.5, len(spec["outro"].split()) / 2.3 + 1.5)
    panel = glass((50, 310, W - 50, 1250))
    ex_sprites = {}

    def frame(t):
        im = bg.frame(t).convert("RGBA")
        im.alpha_composite(panel)
        if t < HOOK:
            draw_hook(im, t, hook)
            im.alpha_composite(cards.get(hook.get("say", "")))
            im.alpha_composite(head, (0, 0)); return im
        g = ImageDraw.Draw(im)
        for k, r in enumerate(qrows):
            g.text((W // 2, 370 + k * 64), r, font=fq, fill=(255, 255, 255), anchor="mm")
        fly(im, show, W // 2, 370 + len(qrows) * 64 + 90, (t - HOOK) / 0.45)
        for i, (x0, y0, x1, y1) in enumerate(boxes):
            p = (t - HOOK - 0.5 - 0.15 * i) / 0.35
            if p <= 0:
                continue
            right = i == spec["answer"]
            if t >= t_think:
                fill = (40, 190, 90, 255) if right else (255, 255, 255, 60)
                ink = (255, 255, 255) if right else (225, 228, 240)
            else:
                fill, ink = (255, 255, 255, 245), DARK
            box = Image.new("RGBA", (x1 - x0 + 20, y1 - y0 + 20), (0, 0, 0, 0)); bd = ImageDraw.Draw(box)
            bd.rounded_rectangle((10, 10, x1 - x0 + 10, y1 - y0 + 10), 30, fill=fill, outline=COL["yellow"] + (255,) if t < t_think else (255, 255, 255, 160), width=5)
            bd.ellipse((30, 35, 130, 135), fill=COL["yellow"] + (255,) if (t < t_think or right) else (255, 255, 255, 90))
            bd.text((80, 85), letters[i], font=font("Black", 60), fill=DARK, anchor="mm")
            bd.text((290, 85), spec["options"][i], font=font("Black", 76), fill=ink, anchor="mm")
            if right and t_think <= t < t_think + 0.6:
                box = box.resize((int(box.width * 1.06), int(box.height * 1.06)))
            fly(im, box, (x0 + x1) // 2, (y0 + y1) // 2, p)
        cy = boxes[-1][3] + 130
        if t_intro <= t < t_think:
            left = t_think - t; n = int(math.ceil(left))
            g.ellipse((W // 2 - 90, cy - 90, W // 2 + 90, cy + 90), fill=DARK, outline=(255, 255, 255), width=10)
            g.arc((W // 2 - 90, cy - 90, W // 2 + 90, cy + 90), -90, -90 + 360 * left / think, fill=COL["yellow"], width=14)
            g.text((W // 2, cy), str(n), font=font("Black", 100), fill=COL["yellow"], anchor="mm")
        if t >= t_reveal:
            for e in ex:
                for k, b in enumerate(e.get("board", [])):
                    t0 = e["t0"] + 0.25 * k
                    if t0 <= t:
                        key = (id(e), k)
                        if key not in ex_sprites:
                            ex_sprites[key] = text_sprite(b["text"], b.get("size", 64), COL[b.get("color", "ink")])
                        fly(im, ex_sprites[key], W // 2, cy - 50 + b.get("row", 0) * 100, (t - t0) / 0.4)
        if t < t_intro:
            say = spec.get("intro_say", "Find the answer before the timer ends.")
        elif t < t_think:
            say = "Think fast..."
        elif t < t_reveal:
            say = f"Answer: {letters[spec['answer']]}, {spec['options'][spec['answer']]}"
        else:
            now = [e for e in ex if e["t0"] <= t < e["t1"]]
            say = now[0]["say"] if now else spec["outro"]
        im.alpha_composite(cards.get(say))
        im.alpha_composite(head, (0, 0))
        return im

    encode(spec, out, total, frame)
    return total


# ── Thumbnail, channel banner and profile picture ────────────────────────
def thumbnail(spec, out):
    th = spec.get("thumb") or {}
    bgc = Background(seed=3).base.resize((1280, 720)).convert("RGBA")
    d = ImageDraw.Draw(bgc)
    d.rectangle((0, 0, 1280, 120), fill=DARK)
    d.rectangle((0, 112, 1280, 120), fill=COL["yellow"])
    d.text((640, 60), th.get("top", "NO CALCULATOR"), font=font("Black", 72), fill=COL["yellow"], anchor="mm")
    big = th.get("big", spec.get("header", ""))
    size = 230
    while d.textlength(big, font=font("Black", size)) > 1180 and size > 70:
        size -= 10
    s = text_sprite(big, size, COL["white"]); bgc.alpha_composite(s, (640 - s.width // 2, 340 - s.height // 2))
    line = th.get("line", "")
    ls = 92
    while d.textlength(line, font=font("Black", ls)) > 1200 and ls > 40:
        ls -= 4
    s = text_sprite(line, ls, COL["yellow"]); bgc.alpha_composite(s, (640 - s.width // 2, 560 - s.height // 2))
    badge = "Vedic Maths Visuals"
    bw = d.textlength(badge, font=font("Black", 40)) + 70
    d.rounded_rectangle((640 - bw / 2, 640, 640 + bw / 2, 706), 22, fill=COL["pink"])
    d.text((640, 673), badge, font=font("Black", 40), fill="white", anchor="mm")
    bgc.convert("RGB").save(out, quality=92)


def banner(out):
    """YouTube channel banner, 2560x1440; the text sits in the 1546x423 area every device shows."""
    im = Background(seed=5).base.resize((2560, 1440)).convert("RGBA")
    rnd = random.Random(4)
    for _ in range(26):
        ch = rnd.choice("×÷+−=%√"); sz = rnd.randint(90, 220)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).text((rnd.randint(0, 2560), rnd.randint(0, 1440)), ch, font=font("Black", sz), fill=(255, 255, 255, rnd.randint(25, 45)), anchor="mm")
        im.alpha_composite(lay)
    s = text_sprite("VEDIC MATHS VISUALS", 150, COL["yellow"]); im.alpha_composite(s, (1280 - s.width // 2, 650 - s.height // 2))
    s = text_sprite("Maths tricks, reasoning puzzles and aptitude. No calculator.", 64, COL["white"], "Bold"); im.alpha_composite(s, (1280 - s.width // 2, 800 - s.height // 2))
    im.convert("RGB").save(out, quality=92)


def avatar(out):
    """Profile picture, 800x800, readable as a small circle."""
    im = Background(seed=9).base.resize((800, 800)).convert("RGBA"); d = ImageDraw.Draw(im)
    d.ellipse((60, 60, 740, 740), fill=DARK + (235,), outline=COL["yellow"] + (255,), width=22)
    s = text_sprite("VM", 300, COL["yellow"]); im.alpha_composite(s, (400 - s.width // 2, 360 - s.height // 2))
    s = text_sprite("×  ÷  +", 90, COL["white"]); im.alpha_composite(s, (400 - s.width // 2, 580 - s.height // 2))
    im.convert("RGB").save(out, quality=92)
