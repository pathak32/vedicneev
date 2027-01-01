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
SHORT_HOUR_UTC = 12  # 12:30 UTC = 6 PM India time, one Short a day
LONG_WEEKDAY = 6     # long videos on Sundays, same time


def next_slot(queue, fmt):
    """The next free posting time for this format: one Short a day, one long video a week."""
    now = datetime.now(timezone.utc)
    taken = [datetime.fromisoformat(v["postAfter"].replace("Z", "+00:00"))
             for v in queue["videos"] if v.get("postAfter") and v.get("format") == fmt]
    start = max(taken) + timedelta(days=1) if taken else now
    slot = start.replace(hour=SHORT_HOUR_UTC, minute=30, second=0, microsecond=0)
    if slot < start:
        slot += timedelta(days=1)
    if fmt == "long":
        while slot.weekday() != LONG_WEEKDAY:
            slot += timedelta(days=1)
    return slot.isoformat(timespec="seconds").replace("+00:00", "Z")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ahead", type=int, default=3)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    queue = json.load(open(QUEUE)) if os.path.exists(QUEUE) else {"videos": []}
    approved = set(json.load(open(APPROVED))["ids"]) if os.path.exists(APPROVED) else set()
    done = {v["id"] for v in queue["videos"]}
    waiting = [v for v in queue["videos"] if not v.get("posted")]
    specs = [json.load(open(p, encoding="utf-8")) for p in glob.glob(os.path.join(HERE, "specs", "*.json"))]
    specs.sort(key=lambda s: (s.get("day", 0), s.get("format") != "short", s["id"]))
    todo = [s for s in specs if s["id"] not in done][: max(0, a.ahead - len(waiting))]
    if not todo:
        print(f"nothing to make: {len(waiting)} video(s) already waiting, {len([s for s in specs if s['id'] not in done])} spec(s) left")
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
                "id": spec["id"], "type": spec.get("type", "concept"), "format": spec["format"],
                "video": rel(video), "thumb": rel(thumb), "captions": spec["captions"], "facts": facts,
                "voice": os.path.exists(voice), "madeAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                # A spec listed in approved.json was checked by Claude (maths,
                # title, description); the render checks above passed, so it is
                # scheduled. Anything else waits for the check.
                "approved": spec["id"] in approved,
                "postAfter": next_slot(queue, spec["format"]) if spec["id"] in approved else None,
            })
    if not a.dry_run:
        json.dump(queue, open(QUEUE, "w"), ensure_ascii=False, indent=2)
        open(QUEUE, "a").write("\n")
    else:
        print("dry run: made in", outdir, "- queue not changed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
