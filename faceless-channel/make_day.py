"""Makes the next videos for the faceless channel and queues them.

    python3 faceless-channel/make_day.py [--ahead 3] [--dry-run]

Run daily by .github/workflows/faceless-make.yml. It keeps --ahead videos made
and waiting (not yet posted). For each new one it renders the video and its
thumbnail from the next spec in faceless-channel/specs/ (any video type that
render.py knows), checks the file, and adds an entry to
faceless-channel/queue.json with "approved": false. Nothing here posts: the
publish step posts only entries that were checked and set to approved.
--dry-run renders into a temporary folder and leaves the queue alone.
"""
import argparse, glob, json, os, subprocess, sys, tempfile
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
QUEUE = os.path.join(HERE, "queue.json")
SITE = "https://vedicmindai.in"


def rel(path):
    return os.path.relpath(path, ROOT).replace(os.sep, "/")


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration",
                          "-of", "json", path], capture_output=True, text=True, check=True).stdout
    info = json.loads(out)
    video = next(s for s in info["streams"] if s["codec_type"] == "video")
    return {"seconds": round(float(info["format"]["duration"]), 1), "width": video["width"], "height": video["height"],
            "audio": any(s["codec_type"] == "audio" for s in info["streams"]), "mb": round(os.path.getsize(path) / 1e6, 1)}


def problems(spec, facts):
    """Reasons this video must not be queued; empty when it passes."""
    bad = []
    c = spec.get("captions", {})
    if not c.get("title") or len(c["title"]) > 100:
        bad.append("title missing or over 100 characters")
    if "<" in c.get("title", "") + c.get("description", "") or ">" in c.get("title", "") + c.get("description", ""):
        bad.append("YouTube refuses < and > in a title or description")
    if SITE not in c.get("description", ""):
        bad.append(f"description lacks {SITE}")
    if not isinstance(c.get("madeForKids"), bool):
        bad.append("madeForKids must be true or false")
    if not facts["audio"]:
        bad.append("no sound track")
    if spec.get("format") == "short" and (facts["height"] <= facts["width"] or facts["seconds"] > 60):
        bad.append("a Short must be vertical and at most 60 s")
    if spec.get("format") == "long" and facts["width"] <= facts["height"]:
        bad.append("a long video must be landscape")
    if facts["mb"] > 90:
        bad.append("file over 90 MB (GitHub refuses files over 100 MB)")
    return bad


APPROVED = os.path.join(HERE, "approved.json")
# Posting slots (UTC), one video per slot per day. Hitesh's yes on Jan 1 2027:
# the Vedic trick at 6 PM, the reasoning puzzle at 9:30 PM and the aptitude
# story at 5:30 AM India time, from Jan 2 6 PM onwards. Long videos on Sundays.
# Parenting Short at 8 AM India time from Jan 2 (his yes on the Jan 1 call).
# Wednesday's trick Short is the "brain vs calculator" race (make_specs.py).
SLOTS = {"trick": (12, 30), "reasoning": (16, 0), "aptitude": (0, 0), "parenting": (2, 30), "long": (12, 30)}
FIRST = datetime(2027, 1, 2, 12, 0, tzinfo=timezone.utc)  # nothing new before tomorrow's 6 PM Short
FIRST_BY_SLOT = {"parenting": datetime(2027, 1, 2, 2, 0, tzinfo=timezone.utc)}
LONG_WEEKDAY = 6


def slot_of(v):
    return v.get("slot") or ("long" if v.get("format") == "long" else "trick")


def next_slot(queue, slot):
    """The next free posting time in this slot: one a day (long videos: one a week, Sundays)."""
    now = max(datetime.now(timezone.utc), FIRST_BY_SLOT.get(slot, FIRST))
    taken = [datetime.fromisoformat(v["postAfter"].replace("Z", "+00:00"))
             for v in queue["videos"] if v.get("postAfter") and slot_of(v) == slot]
    # The day after the last one in this slot, whatever time that one went out.
    start = max((max(taken) + timedelta(days=1)).replace(hour=0, minute=0, second=0), now) if taken else now
    h, m = SLOTS[slot]
    t = start.replace(hour=h, minute=m, second=0, microsecond=0)
    if t < start:
        t += timedelta(days=1)
    if slot == "long":
        while t.weekday() != LONG_WEEKDAY:
            t += timedelta(days=1)
    return t.isoformat(timespec="seconds").replace("+00:00", "Z")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ahead", type=int, default=2)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--only", help="make just this approved spec id (a one-off, e.g. an extra post)")
    ap.add_argument("--at", help="with --only: post after this UTC time, e.g. 2027-01-01T11:30:00Z")
    a = ap.parse_args()

    queue = json.load(open(QUEUE)) if os.path.exists(QUEUE) else {"videos": []}
    approved = set(json.load(open(APPROVED))["ids"]) if os.path.exists(APPROVED) else set()
    done = {v["id"] for v in queue["videos"]}
    specs = [json.load(open(p, encoding="utf-8")) for p in glob.glob(os.path.join(HERE, "specs", "*.json"))]
    specs.sort(key=lambda s: (s.get("day", 0), s["id"]))
    # Keep --ahead made, unposted videos waiting in each slot, in day order.
    todo = []
    for slot in SLOTS:
        waiting = [v for v in queue["videos"] if not v.get("posted") and slot_of(v) == slot]
        todo += [s for s in specs if slot_of(s) == slot and s["id"] not in done][: max(0, (1 if slot == "long" else a.ahead) - len(waiting))]
    if a.only:
        todo = [s for s in specs if s["id"] == a.only and s["id"] not in done]
    if not todo:
        print("nothing to make: every slot has enough videos waiting")
        return

    outdir = tempfile.mkdtemp() if a.dry_run else os.path.join(HERE, "videos")
    os.makedirs(outdir, exist_ok=True)
    failed = False
    for spec in todo:
        video = os.path.join(outdir, f"{spec['id']}.mp4")
        thumb = os.path.join(outdir, f"{spec['id']}.jpg")
        voice = os.path.join(HERE, "voice", f"{spec['id']}.mp3")
        specfile = os.path.join(outdir, f"{spec['id']}.spec.json")
        json.dump(spec, open(specfile, "w"), ensure_ascii=False)
        cmd = [sys.executable, os.path.join(HERE, "render.py"), specfile, video, "--thumb", thumb]
        if os.path.exists(voice):
            cmd += ["--voice", voice]
        subprocess.run(cmd, check=True)
        os.remove(specfile)
        facts = probe(video)
        bad = problems(spec, facts)
        print(f"{spec['id']}: {facts['seconds']} s, {facts['width']}x{facts['height']}, {facts['mb']} MB"
              + (", with voice" if os.path.exists(voice) else ", music only") + (f"  PROBLEM: {'; '.join(bad)}" if bad else "  ok"))
        if bad:
            failed = True
            if not a.dry_run:
                os.remove(video); os.remove(thumb)
            continue
        if not a.dry_run:
            queue["videos"].append({
                "id": spec["id"], "type": spec.get("type", "concept"), "slot": slot_of(spec), "format": spec["format"],
                "video": rel(video), "thumb": rel(thumb), "captions": spec["captions"], "facts": facts,
                "voice": os.path.exists(voice), "madeAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                # A spec listed in approved.json was checked by Claude (maths,
                # title, description); the render checks above passed, so it is
                # scheduled. Anything else waits for the check.
                "approved": spec["id"] in approved,
                "postAfter": (a.at if a.only and a.at else next_slot(queue, slot_of(spec))) if spec["id"] in approved else None,
            })
    if not a.dry_run:
        json.dump(queue, open(QUEUE, "w"), ensure_ascii=False, indent=2)
        open(QUEUE, "a").write("\n")
    else:
        print("dry run: made in", outdir, "- queue not changed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
