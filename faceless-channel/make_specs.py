"""Plans the "concept" video type: writes one JSON spec per video into
faceless-channel/specs/. (A future video type gets its own planner that writes
specs with its own "type"; render.py and the queue take any type.) Run once per plan, then a person (or Claude) reads every spec before
it is rendered: maths, wording, no repeats. Every answer is computed and
checked here, never typed by hand.

    python3 faceless-channel/make_specs.py
"""
import json
import re
from datetime import date, timedelta
import os

HERE = os.path.dirname(os.path.abspath(__file__))
BRAND = "Vedic Maths Visuals"
SITE = "https://vedicmindai.in"


def fmt(n):
    return f"{n:,}"


def B(text, x, y, size=110, color="ink", w="Black"):
    return {"text": text, "x": x, "y": y, "size": size, "color": color, "w": w}


# Each family returns (lines, header, thumb_big, thumb_line, title_core, explain)
def near100(a, b):
    assert a * b == 100 * (a + b - 100) + (100 - a) * (100 - b)
    da, db = 100 - a, 100 - b
    left, right = a - db, da * db
    ans = a * b
    above = da < 0
    if above:
        s = [f"{a} is {-da} over 100. {b} is {-db} over.", f"Cross add: {a} plus {-db} is {left}.",
             f"Multiply the extras: {-da} times {-db} is {right}."]
        bd = [B(f"{a}   +{-da}", .5, .2, 120), B(f"{b}   +{-db}", .5, .4, 120), B(str(left), .5, .62, 130, "blue")]
    else:
        s = [f"{a} is {da} short of 100. {b} is {db} short.", f"Cross subtract: {a} minus {db} is {left}.",
             f"Multiply the shortfalls: {da} times {db} is {right}."]
        bd = [B(f"{a}   −{da}", .5, .2, 120), B(f"{b}   −{db}", .5, .4, 120), B(str(left), .5, .62, 130, "blue")]
    assert left * 100 + right == ans
    rtxt = f"{right:02d}" if right < 100 else str(right)
    if right < 10:
        s[2] += f" Write it as zero {right}."
    if right >= 100:
        s[2] += f" It has three digits, so carry the {right // 100}."
    lines = [
        {"say": f"Can you do {a} times {b} in your head? Watch this.", "board": [B(f"{a} × {b}", .5, .45, 150)]},
        {"say": s[0], "clear": True, "board": bd[:2]},
        {"say": s[1], "board": [bd[2]]},
        {"say": s[2], "board": [B(rtxt, .5, .8, 130, "orange")]},
        {"say": f"Put them together: {fmt(ans)}.", "clear": True, "board": [B(f"{ans} ✓", .5, .45, 170, "green")]},
    ]
    return lines, f"{a} × {b} in 3 seconds", f"{a} × {b}", f"= {ans}  in 3 seconds", f"{a} × {b} in 3 Seconds (No Calculator)", \
        ("Numbers just above 100: cross add, then multiply the extras." if above else "Numbers just under 100: cross subtract, then multiply the shortfalls.")


def square5(n):
    t = n // 10
    ans = n * n
    assert ans == t * (t + 1) * 100 + 25
    lines = [
        {"say": f"What is {n} squared? You can do it in two seconds.", "board": [B(f"{n}² = ?", .5, .45, 160)]},
        {"say": f"Take the part before the 5. That is {t}.", "clear": True, "board": [B(f"{t} | 5", .5, .2, 130)]},
        {"say": f"Multiply it by the next number: {t} times {t + 1} is {t * (t + 1)}.", "board": [B(f"{t} × {t + 1} = {t * (t + 1)}", .5, .45, 110, "blue")]},
        {"say": "Then always write 25 at the end.", "board": [B("… 25", .5, .68, 120, "orange")]},
        {"say": f"So {n} squared is {fmt(ans)}.", "clear": True, "board": [B(f"{ans} ✓", .5, .45, 170, "green")]},
    ]
    return lines, f"{n}² in 2 seconds", f"{n}²", f"= {ans}  in 2 seconds", f"Square {n} in 2 Seconds (No Calculator)", \
        "Any number ending in 5: multiply the front by the next number, then write 25."


def times11(n):
    digits = [int(c) for c in str(n)]
    ans = n * 11
    assert len(digits) == 2
    a, b = digits; mid = a + b
    if mid < 10:
        s = f"Add the two digits: {a} plus {b} is {mid}. Put it in the middle."
        bd = B(f"{a}  {mid}  {b}", .5, .5, 130, "blue")
    else:
        s = f"Add the digits: {a} plus {b} is {mid}. Too big, so keep {mid % 10} in the middle and carry 1 to the {a}."
        bd = B(f"{a + 1}  {mid % 10}  {b}", .5, .5, 130, "blue")
    lines = [
        {"say": f"{n} times 11. No calculator needed.", "board": [B(f"{n} × 11", .5, .45, 160)]},
        {"say": f"Split the {n}: {a} on the left, {b} on the right.", "clear": True, "board": [B(f"{a}  _  {b}", .5, .25, 130)]},
        {"say": s, "board": [bd]},
        {"say": f"So {n} times 11 is {fmt(ans)}.", "clear": True, "board": [B(f"{ans} ✓", .5, .45, 170, "green")]},
    ]
    return lines, f"{n} × 11 instantly", f"{n} × 11", f"= {ans}  instantly", f"{n} × 11 Instantly (Mental Maths Trick)", \
        "Times 11: split the digits and put their sum in the middle, carrying when it's 10 or more."


def times25(n):
    ans = n * 25
    assert n % 4 == 0
    lines = [
        {"say": f"{n} times 25? Here's the fast way.", "board": [B(f"{n} × 25", .5, .45, 160)]},
        {"say": "25 is a hundred divided by 4.", "clear": True, "board": [B("25 = 100 ÷ 4", .5, .22, 110, "blue")]},
        {"say": f"So divide {n} by 4: that's {n // 4}.", "board": [B(f"{n} ÷ 4 = {n // 4}", .5, .47, 110, "orange")]},
        {"say": f"Then add two zeros: {fmt(ans)}.", "board": [B(f"{ans} ✓", .5, .74, 140, "green")]},
    ]
    return lines, f"{n} × 25 in your head", f"{n} × 25", f"= {ans}", f"{n} × 25 in Your Head (Mental Maths)", \
        "Times 25: divide by 4, then multiply by 100."


def digitsum(a, b):
    ans = a * b
    ds = lambda x: (x - 1) % 9 + 1
    lines = [
        {"say": f"Is {a} times {b} really {fmt(ans)}? Check it in five seconds.", "board": [B(f"{a} × {b} = {ans}?", .5, .45, 120)]},
        {"say": f"Add the digits of {a} until one digit is left: {ds(a)}. Do the same for {b}: {ds(b)}.", "clear": True,
         "board": [B(f"{a} → {ds(a)}", .5, .2, 110), B(f"{b} → {ds(b)}", .5, .4, 110)]},
        {"say": f"Multiply those: {ds(a)} times {ds(b)}, then reduce again. You get {ds(ds(a) * ds(b))}.", "board": [B(f"{ds(a)} × {ds(b)} → {ds(ds(a) * ds(b))}", .5, .6, 110, "blue")]},
        {"say": f"Now the answer: the digits of {fmt(ans)} also reduce to {ds(ans)}. They match, so it passes.", "board": [B(f"{ans} → {ds(ans)} ✓", .5, .8, 110, "green")]},
    ]
    assert ds(ds(a) * ds(b)) == ds(ans)
    return lines, "Check any answer in 5 s", f"{a} × {b} = {ans}?", "Check it in 5 seconds", f"Check Any Multiplication in 5 Seconds ({a} × {b})", \
        "Digit sums: if the digit sums don't match, the answer is wrong. (A match means it's very likely right.)"


FAMILIES = {"near100": near100, "square5": square5, "times11": times11, "times25": times25, "digitsum": digitsum}

PLAN = [  # day, family, args  (Week 1 to 4; one Short a day)
    (1, "near100", (97, 96)), (2, "near100", (104, 107)), (3, "near100", (98, 94)), (4, "near100", (99, 97)),
    (5, "near100", (95, 98)), (6, "near100", (88, 96)), (7, "near100", (102, 109)),
    (8, "square5", (35,)), (9, "square5", (85,)), (10, "square5", (65,)), (11, "square5", (115,)),
    (12, "square5", (45,)), (13, "square5", (95,)), (14, "square5", (125,)),
    (15, "times11", (45,)), (16, "times11", (72,)), (17, "times11", (68,)), (18, "times25", (48,)),
    (19, "times25", (36,)), (20, "times11", (89,)), (21, "times25", (124,)),
    (22, "digitsum", (47, 38)), (23, "digitsum", (123, 45)), (24, "digitsum", (86, 79)), (25, "digitsum", (234, 56)),
    (26, "digitsum", (97, 96)), (27, "digitsum", (65, 43)), (28, "digitsum", (318, 27)),
]
LONG = {1: ("near100", [(97, 96), (98, 94), (99, 97)]), 2: ("square5", [(35,), (85,), (115,)]),
        3: ("times11", [(45,), (68,), (89,)]), 4: ("digitsum", [(47, 38), (123, 45), (318, 27)])}
# Practice questions: never one that a video teaches, and a different one each
# time, so no two videos end the same way. digitsum ones include wrong claims,
# which the viewer should catch.
PRACTICE = {
    "near100": ["96 × 93", "103 × 108", "97 × 94", "106 × 105", "92 × 97", "101 × 112", "99 × 93", "93 × 98"],
    "square5": ["75²", "55²", "105²", "25²", "135²", "145²", "155²", "185²"],
    "times11": ["57 × 11", "36 × 11", "78 × 11", "94 × 11", "63 × 11"],
    "times25": ["64 × 25", "28 × 25", "88 × 25", "52 × 25"],
    "digitsum": [(56, 78, 4368), (34, 27, 928), (73, 46, 3358), (125, 32, 4100), (67, 89, 5963), (48, 59, 2842), (213, 14, 2982), (29, 38, 1112)],
}
MUSIC = ["01-pop-bounce.mp3", "02-desi-dhol.mp3", "03-trap-bells.mp3", "04-reggaeton-groove.mp3", "05-edm-drive.mp3"]
OUTRO = [
    "Try {q} yourself. Answer in the comments, and follow for a new shortcut every day.",
    "Your turn: {q}. Drop your answer below.",
    "Now you try {q}. Comment your answer, and follow for tomorrow's trick.",
    "Can you do {q} the same way? Tell me in the comments.",
]
CHECK_OUTRO = [  # digitsum: the practice is a claim to check
    "Check this one yourself: {q} Right or wrong? Comment below.",
    "Your turn to check: {q} Tell me right or wrong in the comments.",
    "Use digit sums on this one: {q} Answer below, and follow for more.",
    "Quick test: {q} Right or wrong? Comment your answer.",
]


def practice_text(fam, k):
    items = PRACTICE[fam]
    p = items[k % len(items)]
    if fam == "digitsum":
        a, b, claim = p
        ds = lambda x: (x - 1) % 9 + 1
        assert (claim == a * b) == (ds(ds(a) * ds(b)) == ds(claim))  # the check gives the right verdict
        return f"is {a} × {b} = {claim:,}?", f"{a} × {b} = {claim:,}?"
    return p, p


def taught():
    seen = set()
    for _, fam, args in PLAN:
        seen.add((fam, args))
    for fam, ex in LONG.values():
        seen.update((fam, a) for a in ex)
    return seen


# The vedicmindai.in blog post that teaches each trick (checked on the blog
# list, Jan 1 2027). Tricks with no post of their own link the blog list.
BLOG = {
    "near100": f"{SITE}/blog/nikhilam-navatashcaramam-dashatah-multiply-near-100-in-your-head",
    "times11": f"{SITE}/blog/how-to-multiply-by-11-using-vedic-maths-complete-visual-tutorial",
    "digitsum": f"{SITE}/blog/vedic-maths-digit-sum-check-never-make-an-arithmetic-error-again",
}
# publish.mjs swaps this for the channel's own subscribe link at posting time.
SUBSCRIBE = "{SUBSCRIBE}"


def captions(title, explain, short, fam):
    blog = BLOG.get(fam, f"{SITE}/blog")
    desc = (f"{explain}\n\n"
            f"Learn it step by step: {blog}\n"
            f"Practise more tricks free: {SITE}\n"
            f"Subscribe for one new maths shortcut every day: {SUBSCRIBE}\n\n"
            "#vedicmaths #mentalmath #mathtricks" + (" #shorts" if short else ""))
    return {"title": (title + (" #shorts" if short else ""))[:100], "description": desc, "madeForKids": False}


def practice_answer(fam, k):
    """The answer to practice question k, shown in the next day's Short (the daily challenge)."""
    p = PRACTICE[fam][k % len(PRACTICE[fam])]
    if fam == "digitsum":
        a, b, claim = p
        return f"{a} × {b} = {a * b:,}" + (" ✓" if claim == a * b else f", not {claim:,}")
    if p.endswith("²"):
        n = int(p[:-1]); return f"{p} = {n * n:,}"
    a, b = (int(x) for x in p.split(" × ")); return f"{p} = {a * b:,}"


# Hitesh's yes (Jan 1 call): a "Vedic maths vs calculator" race Short once a week,
# in the 6 PM trick slot. Wednesday's trick Short opens with the race.
FIRST_DAY = date(2027, 1, 1)  # d01
RACE_WEEKDAY = 2  # Wednesday


def make_race(spec):
    big, line = spec["hook"]["big"], spec["hook"]["line"]
    if "=" in big:
        show, ans = [x.strip(" ?") for x in big.split("=")]
    else:
        show, ans = big, re.search(r"[\d,]+", line).group().replace(",", "")
    a, b = (int(show[:-1]),) * 2 if show.endswith("²") else map(int, show.split(" × "))
    assert a * b == int(ans), (show, ans)
    spec = json.loads(json.dumps(spec))
    spec.update({"series": "race", "header": "Brain vs Calculator",
                 "hook": {"big": "Brain vs Calculator", "line": f"{show}: who wins?",
                          "say": "One uses a calculator. One uses a Vedic trick. Watch."},
                 "race": {"dur": 7.0, "keys": f"{a}×{b}=", "answer": ans, "show": show, "calc_time": 5.6, "mind_time": 2.6,
                          "say": "Calculator versus Vedic maths. Go!"},
                 "thumb": {"top": "BRAIN VS CALCULATOR", "big": show, "line": "Who wins?"}})
    spec["lines"][0] = {**spec["lines"][0], "say": "The mind won. Here's the trick it used."}
    c = spec["captions"]
    c["title"] = f"Brain vs Calculator: {show} (Vedic Maths Wins) #shorts"
    c["description"] = "Vedic maths versus a calculator: the mind wins. " + c["description"].replace("#shorts", "#brainvscalculator #shorts")
    return spec


def main():
    out = os.path.join(HERE, "specs"); os.makedirs(out, exist_ok=True)
    used = {}
    prev = None  # yesterday's challenge answer (day 1 is already posted)
    for day, fam, args in PLAN:
        lines, header, big, line, title, explain = FAMILIES[fam](*args)
        k = used.get(fam, 0); used[fam] = k + 1
        q_say, q_board = practice_text(fam, k)
        outro = (CHECK_OUTRO if fam == "digitsum" else OUTRO)[day % 4]
        say = (f"Today's challenge: {q_say} Right or wrong?" if fam == "digitsum" else f"Today's challenge: {q_say}.") + " Comment your answer!"
        board = [B(q_board, .5, .74, 100 if len(q_board) <= 14 else 84, "orange")]  # a long sum spills past the board edges at 100
        if prev:
            say = f"Yesterday's answer: {prev}. " + say
            board.insert(0, B(f"Yesterday: {prev.split(', not ')[0]}", .5, .14, 56, "green", "Bold"))  # the "not X" part is spoken; on the board it overflows
        lines = lines + [{"say": say, "clear": True, "board": [B("Today's challenge", .5, .44, 80, "yellow")] + board}]
        prev = practice_answer(fam, k)
        spec = {"id": f"vmv-d{day:02d}-short", "type": "concept", "style": "pop", "slot": "trick", "day": day, "format": "short",
                "tag": BRAND, "header": header, "thumb": {"big": big, "line": line},
                "hook": {"big": big, "line": line.replace("  ", " ").strip() + "?!", "say": "No calculator. Can you do this in your head?"},
                "music": MUSIC[(day - 1) % len(MUSIC)], "musicvol": 0.8,
                "lines": lines, "captions": captions(title, explain, True, fam)}
        if (FIRST_DAY + timedelta(days=day - 1)).weekday() == RACE_WEEKDAY:
            spec = make_race(spec)
        json.dump(spec, open(os.path.join(out, f"d{day:02d}-short.json"), "w"), ensure_ascii=False, indent=1)
    for week, (fam, examples) in LONG.items():
        lines = []
        for i, args in enumerate(examples):
            ex = FAMILIES[fam](*args)[0]
            if i:
                ex[0] = {**ex[0], "say": ("Next one. " if i == 1 else "Last one. ") + ex[0]["say"], "clear": True}
            lines += ex
        _, header, big, line, title, explain = FAMILIES[fam](*examples[0])
        lines.insert(0, {"say": f"Three examples, one rule. {explain}", "dur": 6, "board": [B(explain.split(':')[0], .5, .45, 90, "blue")]})
        lines[1] = {**lines[1], "clear": True}  # the first example starts on a clean board, not over the intro line
        k = used.get(fam, 0); used[fam] = k + 1
        q_say, q_board = practice_text(fam, k)
        turn = f"Your turn: {q_say} Right or wrong?" if fam == "digitsum" else f"Your turn: {q_say}."
        lines.append({"say": f"{turn} Pause the video, write your answer in the comments, and subscribe for a new shortcut every day.",
                      "clear": True, "board": [B(q_board, .5, .45, 140, "orange")]})
        spec = {"id": f"vmv-w{week}-long", "type": "concept", "style": "pop", "slot": "long", "day": week * 7, "format": "long", "tag": BRAND,
                "thumb": {"big": big, "line": line}, "music": MUSIC[(week + 1) % len(MUSIC)], "musicvol": 0.7,
                "lines": lines, "captions": captions(title.replace(" (", " | 3 Examples (", 1), explain, False, fam)}
        json.dump(spec, open(os.path.join(out, f"w{week}-long.json"), "w"), ensure_ascii=False, indent=1)
    # No practice question may be one that a video teaches.
    teach = {(f, "%d × %d" % a if len(a) == 2 else "%d²" % a) if f != "times11" and f != "times25" else (f, f"{a[0]} × {11 if f == 'times11' else 25}") for f, a in taught()}
    for fam, items in PRACTICE.items():
        for p in items:
            if not isinstance(p, tuple):
                assert (fam, p) not in teach, (fam, p)
    print("specs written:", len(PLAN) + len(LONG))


if __name__ == "__main__":
    main()
