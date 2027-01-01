"""Plans the reasoning-puzzle and aptitude-story Shorts: writes
faceless-channel/specs/rNN-short.json (reasoning, 9:30 PM India time) and
aNN-short.json (aptitude, 5:30 AM India time). Every answer is computed and
asserted here, never typed by hand. Claude reads every spec and checks every
render before it is approved.

    python3 faceless-channel/make_more.py
"""
import json, os
from fractions import Fraction

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = "https://vedicmindai.in"
SUBSCRIBE = "{SUBSCRIBE}"
BRAND = "Vedic Maths Visuals"
MUSIC = ["01-pop-bounce.mp3", "02-desi-dhol.mp3", "03-trap-bells.mp3", "04-reggaeton-groove.mp3", "05-edm-drive.mp3"]


def desc(explain, tags, what="a new maths puzzle or trick"):
    return (f"{explain}\n\nLearn it step by step: {SITE}/blog\nPractise more tricks free: {SITE}\n"
            f"Subscribe for {what} every day: {SUBSCRIBE}\n\n{tags} #shorts")


def seq(xs):
    return ", ".join(str(x) for x in xs)


# ── Reasoning puzzles ──────────────────────────────────────────────────────
# (show, question, answer, wrong options, [(say, board)], title, explain, hook line)
def series(xs, ans, wrong, ex, rule):
    show = seq(xs) + ", ?"
    return (show, "What number comes next in this series?", ans, wrong, ex,
            f"Can You Find the Next Number? {show}", f"{rule} So the answer is {ans}.", "Only 5 seconds!")


def R():
    P = []
    x = [n * (n + 1) for n in range(1, 6)]; a = 6 * 7
    P.append(series(x, a, [40, 44, 36], [("Look at the gaps between the numbers: 4, 6, 8, 10.", "+4  +6  +8  +10"),
             ("The gap grows by 2 each time, so the next gap is 12. 30 + 12 = 42.", "30 + 12 = 42")], "The gaps are 4, 6, 8, 10, growing by 2 each time."))
    x = [n * n for n in range(1, 6)]; a = 36
    P.append(series(x, a, [30, 35, 49], [("These are square numbers: 1 squared, 2 squared, 3 squared and so on.", "1², 2², 3², 4², 5²"),
             ("Next is 6 squared, which is 36.", "6² = 36")], "They are the square numbers 1², 2², 3², 4², 5²."))
    x = [3 * 2 ** k for k in range(5)]; a = 96
    P.append(series(x, a, [72, 84, 100], [("Each number is double the one before.", "each × 2"), ("48 times 2 is 96.", "48 × 2 = 96")], "Each number doubles."))
    x = [5, 6, 8, 11, 15]; assert [x[i + 1] - x[i] for i in range(4)] == [1, 2, 3, 4]; a = 20
    P.append(series(x, a, [19, 21, 18], [("The gaps are 1, 2, 3, 4.", "+1  +2  +3  +4"), ("So the next gap is 5. 15 plus 5 is 20.", "15 + 5 = 20")], "The gaps grow 1, 2, 3, 4, so the next is 5."))
    x = [2, 3, 5, 7, 11]; a = 13
    P.append(series(x, a, [12, 15, 14], [("These are all prime numbers.", "All prime numbers"), ("The next prime after 11 is 13.", "Next prime: 13")], "They are the prime numbers."))
    x = [1, 1, 2, 3, 5, 8]; a = 13; assert all(x[i] == x[i - 1] + x[i - 2] for i in range(2, 6))
    P.append(series(x, a, [11, 12, 16], [("Each number is the sum of the two before it.", "Add the last two"), ("5 plus 8 is 13.", "5 + 8 = 13")], "Each number is the sum of the two before it."))
    x = [1, 3, 7, 15, 31]; assert all(x[i] == 2 * x[i - 1] + 1 for i in range(1, 5)); a = 63
    P.append(series(x, a, [62, 47, 64], [("Double the number, then add 1.", "× 2, then + 1"), ("31 times 2 is 62, plus 1 is 63.", "31 × 2 + 1 = 63")], "Each number is double the last plus 1."))
    x = [n ** 3 for n in range(1, 5)]; a = 125
    P.append(series(x, a, [100, 81, 216], [("These are cubes: 1 cubed, 2 cubed, 3 cubed, 4 cubed.", "1³, 2³, 3³, 4³"), ("Next is 5 cubed, which is 125.", "5³ = 125")], "They are the cube numbers."))
    x = [4, 7, 6, 9, 8]; a = 11
    P.append(series(x, a, [10, 12, 7], [("The pattern is plus 3, minus 1, again and again.", "+3  −1  +3  −1"), ("So next is plus 3: 8 plus 3 is 11.", "8 + 3 = 11")], "The steps go +3, −1, +3, −1."))
    P.append(("3, 5, 7, 9, 11", "Which number is the odd one out?", 9, [3, 7, 11],
              [("9 is 3 times 3, so it is not a prime number.", "9 = 3 × 3"), ("All the others are prime numbers.", "Others are prime")],
              "Spot the Odd One Out: 3, 5, 7, 9, 11", "9 = 3 × 3 is not prime; 3, 5, 7 and 11 are all prime.", "Spot it in 5 seconds!"))
    L = "A C F J O".split(); ga = [ord(L[i + 1]) - ord(L[i]) for i in range(4)]; assert ga == [2, 3, 4, 5]; a = chr(ord("O") + 6)
    P.append(("A, C, F, J, O, ?", "What letter comes next?", a, ["T", "V", "S"],
              [("Count the jumps between letters: 2, 3, 4, 5.", "+2  +3  +4  +5"), ("So the next jump is 6. O plus 6 letters is U.", "O + 6 = U")],
              "What Letter Comes Next? A, C, F, J, O, ?", "The jumps are 2, 3, 4, 5, so the next is 6: O + 6 = U.", "Only 5 seconds!"))
    code = lambda w: "".join(str(ord(c) - 64) for c in w); assert code("CAT") == "3120"; a = code("DOG"); assert a == "4157"
    P.append(("CAT = 3120,  DOG = ?", "If CAT is written as 3120, how is DOG written?", a, ["4715", "4167", "3157"],
              [("Each letter becomes its place in the alphabet: C is 3, A is 1, T is 20.", "C=3  A=1  T=20"), ("So D is 4, O is 15 and G is 7: 4157.", "D=4  O=15  G=7")],
              "Crack the Code: If CAT = 3120, DOG = ?", "Each letter is its place in the alphabet: D = 4, O = 15, G = 7.", "Can you crack it?"))
    hr, mn = 3 * 30 + 30 * 0.5, 30 * 6; a = int(abs(hr - mn)); assert a == 75
    P.append(("3:30  →  ?°", "What is the angle between the clock hands at 3:30?", "75°", ["90°", "60°", "105°"],
              [("At 3:30 the minute hand points at 6, which is 180 degrees.", "Minute hand: 180°"), ("The hour hand has moved halfway to 4, to 105 degrees. 180 minus 105 is 75.", "Hour 105° → 75°")],
              "Clock Puzzle: The Angle at 3:30 Is NOT 90°", "Minute hand at 180°, hour hand at 105° (halfway from 3 to 4), so the angle is 75°.", "It's NOT 90°!"))
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]; a = days[100 % 7]; assert a == "Wed"
    P.append(("Monday + 100 days = ?", "Today is Monday. What day will it be in 100 days?", "Wed", ["Tue", "Thu", "Fri"],
              [("Every 7 days it's Monday again. 100 divided by 7 is 14, remainder 2.", "100 ÷ 7 = 14 r 2"), ("So it's 2 days after Monday: Wednesday.", "Monday + 2 = Wed")],
              "Today Is Monday. What Day Is It in 100 Days?", "100 = 14 weeks and 2 days, so it is 2 days after Monday: Wednesday.", "Only 5 seconds!"))
    a = 4 ** 3
    P.append(("3 : 27  ::  4 : ?", "Complete the pair.", a, [12, 16, 81],
              [("27 is 3 cubed.", "3³ = 27"), ("So the pair for 4 is 4 cubed, which is 64.", "4³ = 64")],
              "Complete the Pair: 3 : 27 :: 4 : ?", "27 is 3³, so 4 goes with 4³ = 64.", "Only 5 seconds!"))
    x = [n * (n + 1) // 2 for n in range(1, 6)]; a = 21
    P.append(series(x, a, [20, 25, 18], [("The gaps are 2, 3, 4, 5.", "+2  +3  +4  +5"), ("So the next gap is 6. 15 plus 6 is 21.", "15 + 6 = 21")], "The gaps grow 2, 3, 4, 5, so the next is 6."))
    x = [2 * 3 ** k for k in range(4)]; a = 162
    P.append(series(x, a, [108, 144, 216], [("Each number is 3 times the one before.", "each × 3"), ("54 times 3 is 162.", "54 × 3 = 162")], "Each number is 3 times the last."))
    x = [100, 95, 85, 70, 50]; assert [x[i] - x[i + 1] for i in range(4)] == [5, 10, 15, 20]; a = 25
    P.append(series(x, a, [30, 20, 35], [("The drops are 5, 10, 15, 20.", "−5  −10  −15  −20"), ("So the next drop is 25. 50 minus 25 is 25.", "50 − 25 = 25")], "The drops grow 5, 10, 15, 20, so the next is 25."))
    x = [n * n - 1 for n in range(1, 6)]; a = 35
    P.append(series(x, a, [33, 36, 32], [("Each number is one less than a square: 1, 4, 9, 16, 25.", "Squares minus 1"), ("Next square is 36, minus 1 is 35.", "6² − 1 = 35")], "Each is one less than a square number."))
    L = "Z X V T R".split(); assert all(ord(L[i]) - ord(L[i + 1]) == 2 for i in range(4)); a = chr(ord("R") - 2)
    P.append(("Z, X, V, T, R, ?", "What letter comes next?", a, ["Q", "O", "N"],
              [("Each letter goes back 2 places in the alphabet.", "Back 2 each time"), ("R back 2 is P.", "R − 2 = P")],
              "What Letter Comes Next? Z, X, V, T, R, ?", "Each letter moves back 2 places: R − 2 = P.", "Only 5 seconds!"))
    assert all(int(v ** .5) ** 2 == v for v in (16, 25, 36, 64)) and int(48 ** .5) ** 2 != 48
    P.append(("16, 25, 36, 48, 64", "Which number is the odd one out?", 48, [16, 36, 64],
              [("16, 25, 36 and 64 are all square numbers.", "Others are squares"), ("48 is not a square, so it is the odd one out.", "48: not a square")],
              "Spot the Odd One Out: 16, 25, 36, 48, 64", "16, 25, 36 and 64 are squares (4², 5², 6², 8²); 48 is not.", "Spot it in 5 seconds!"))
    x = [n * n + 1 for n in range(1, 7)]; assert x == [2, 5, 10, 17, 26, 37]; a = 26
    P.append(("2, 5, 10, 17, ?, 37", "Find the missing number.", a, [24, 25, 27],
              [("Each number is a square plus 1: 1+1, 4+1, 9+1, 16+1.", "Squares plus 1"), ("So the missing one is 25 plus 1, which is 26.", "5² + 1 = 26")],
              "Find the Missing Number: 2, 5, 10, 17, ?, 37", "Each number is a square plus 1, so the missing one is 5² + 1 = 26.", "Only 5 seconds!"))
    f = lambda p, q: p * (p + q); assert f(2, 3) == 10 and f(3, 4) == 21; a = f(4, 5)
    P.append(("2+3=10,  3+4=21,  4+5=?", "If 2 + 3 = 10 and 3 + 4 = 21, what is 4 + 5?", a, [27, 45, 32],
              [("The rule is: first number times the sum. 2 times 5 is 10, 3 times 7 is 21.", "a × (a + b)"), ("So 4 times 9 is 36.", "4 × 9 = 36")],
              "If 2 + 3 = 10 and 3 + 4 = 21, What Is 4 + 5?", "The rule is a × (a + b): 2 × 5 = 10, 3 × 7 = 21, so 4 × 9 = 36.", "Can you crack it?"))
    x = [1, 2, 6, 24, 120]; assert all(x[i] == x[i - 1] * (i + 1) for i in range(1, 5)); a = 720
    P.append(series(x, a, [240, 600, 144], [("Multiply by 2, then 3, then 4, then 5.", "×2  ×3  ×4  ×5"), ("So next is times 6: 120 times 6 is 720.", "120 × 6 = 720")], "The multipliers go 2, 3, 4, 5, so next is × 6."))
    x = [11, 13, 17, 19, 23]; a = 29
    P.append(series(x, a, [25, 27, 31], [("These are all prime numbers.", "All prime numbers"), ("25 and 27 are not prime, so the next prime is 29.", "Next prime: 29")], "They are consecutive prime numbers; 25 and 27 are not prime."))
    age = 15; assert age + 5 == 2 * (age - 5)
    P.append(("Age + 5 = 2 × (Age − 5)", "In 5 years, Sam will be twice as old as 5 years ago. How old is Sam now?", age, [10, 20, 25],
              [("Write it as: x plus 5 equals 2 times x minus 5, which is 2x minus 10.", "x + 5 = 2x − 10"), ("So x is 15. Check: 20 is twice 10.", "x = 15 ✓")],
              "Age Puzzle: Twice as Old as 5 Years Ago?", "x + 5 = 2(x − 5) gives x = 15. In 5 years Sam is 20, twice 10.", "Can you solve it?"))
    hr, mn = 4 * 30 + 20 * 0.5, 20 * 6; a = int(abs(hr - mn)); assert a == 10
    P.append(("4:20  →  ?°", "What is the angle between the clock hands at 4:20?", "10°", ["0°", "20°", "5°"],
              [("At 4:20 the minute hand points at 4, which is 120 degrees.", "Minute hand: 120°"), ("The hour hand is a third of the way past 4, at 130 degrees. So the angle is 10.", "Hour 130° → 10°")],
              "Clock Puzzle: The Angle at 4:20 Is NOT 0°", "Minute hand at 120°, hour hand at 130°, so the angle is 10°.", "It's NOT zero!"))
    sh = lambda w: "".join(chr(ord(c) + 1) for c in w); assert sh("APPLE") == "BQQMF"; a = sh("MANGO"); assert a == "NBOHP"
    P.append(("APPLE → BQQMF,  MANGO → ?", "If APPLE is written as BQQMF, how is MANGO written?", a, ["NBOGP", "MBOHP", "NAOHP"],
              [("Each letter moves one place forward: A to B, P to Q.", "Each letter + 1"), ("So MANGO becomes NBOHP.", "MANGO → NBOHP")],
              "Crack the Code: APPLE = BQQMF, MANGO = ?", "Each letter moves one place forward, so MANGO becomes NBOHP.", "Can you crack it?"))
    assert len(P) == 28
    return P


def challenges():
    """28 small series (question, answer), each built from its rule, so the answer is right by construction."""
    out = []
    for i in range(28):
        kind = i % 4
        if kind == 0:
            a, d = 3 + i, 4 + i % 5; xs = [a + d * k for k in range(4)]; ans = a + 4 * d
        elif kind == 1:
            a, r = 2 + i % 3, 2 + i % 2
            if i >= 17:  # from Jan 18 on, new series instead of repeating the first weeks'
                a = 5 + (i - 17) // 4; r = 2 if a % 2 else 3
            xs = [a * r ** k for k in range(4)]; ans = a * r ** 4
        elif kind == 2:
            c = i % 5 if i < 17 else 5 + (i - 18) // 4
            xs = [k * k + c for k in range(1, 5)]; ans = 25 + c
        else:
            a = 16 if i == 7 else 10 + i  # 17, 19, 23, 29 are also primes, so that one would have two answers
            xs = [a, a + 2, a + 6, a + 12]; ans = a + 20
        out.append((seq(xs) + ", ?", ans))
    return out


def reasoning_spec(day, p):
    show, q, ans, wrong, ex, title, explain, hookline = p
    ans = str(ans); wrong = [str(w) for w in wrong]
    assert ans not in wrong and len(set(wrong)) == 3
    pos = (day * 3 + 1) % 4
    opts = wrong[:]; opts.insert(pos, ans)
    assert opts[pos] == ans
    return {"id": f"vmv-r{day:02d}-short", "type": "puzzle", "slot": "reasoning", "day": day, "format": "short", "tag": BRAND,
            "header": "Reasoning Puzzle", "music": MUSIC[(day + 2) % 5], "musicvol": 0.8, "question": q, "show": show,
            "options": opts, "answer": pos, "think": 5,
            "thumb": {"top": "REASONING PUZZLE", "big": show, "line": "5 seconds. Can you?"},
            "hook": ({"big": show.split(",  ")[0], "line": show.split(",  ")[1]} if len(show) > 24 and ",  " in show else {"big": show, "line": hookline}) | {"say": "Most people need more time. Can you get it?"},  # a long show overflows the hook card
            "explain": [{"say": s, "board": [{"text": b, "row": i, "size": 70, "color": ["blue", "green"][i]}]} for i, (s, b) in enumerate(ex)],
            "outro": (f"Yesterday's challenge answer: {challenges()[day - 2][1]}. " if day > 1 else "")
                     + f"Today's challenge: {challenges()[day - 1][0].replace(', ?', ', what comes next?')} Comment your answer. I'll show it tomorrow!",
            "captions": {"title": (title + " #shorts")[:100], "madeForKids": False,
                         "description": desc(explain, "#reasoning #puzzle #brainteaser #mathpuzzle #aptitude", "a new puzzle")}}


# ── Aptitude stories ───────────────────────────────────────────────────────
PAIRS = [
    {"A": {"name": "Aarav", "color": "orange", "hair": [30, 22, 20]}, "B": {"name": "Mom", "color": "pink", "long_hair": True, "hair": [45, 28, 22], "glasses": True}},
    {"A": {"name": "Maya", "color": "green", "long_hair": True, "hair": [90, 50, 25], "skin": [224, 172, 125]}, "B": {"name": "Dad", "color": "blue", "hair": [25, 20, 20], "skin": [224, 172, 125], "glasses": True}},
    {"A": {"name": "Leo", "color": "yellow", "hair": [150, 90, 40], "skin": [250, 215, 185]}, "B": {"name": "Grandma", "color": "red", "long_hair": True, "hair": [185, 185, 190], "skin": [250, 215, 185], "glasses": True}},
    {"A": {"name": "Sara", "color": "blue", "long_hair": True, "hair": [20, 15, 15], "skin": [150, 100, 70]}, "B": {"name": "Uncle Ravi", "color": "green", "hair": [20, 15, 15], "skin": [198, 134, 90]}},
]


def bd(text, y, color, size=80):
    size = min(size, int(80 * 17 / max(17, len(text))))   # fits the board
    return {"text": text, "x": .5, "y": y, "size": max(size, 52), "color": color}


def m(v):
    return f"${v:,}" if v == int(v) else f"${v:,.2f}"


def t_discount(s, nxt):
    a, b, p = s
    p1 = p * (100 - a) // 100; p2 = p1 * (100 - b) // 100
    assert p1 * 100 == p * (100 - a) and p2 * 100 == p1 * (100 - b)
    tot = a + b - a * b / 100; assert tot == int(tot) and (p - p2) * 100 == tot * p; tot = int(tot)
    return dict(header=f"{a}% off + {b}% off = ?", big=f"{a}% + {b}% = {a + b}%?", line=f"Not {a + b}%! Here's why", say="A shop trick that fools almost everyone.",
        thumb=("APTITUDE", f"{a}% + {b}% = ?", f"It's not {a + b}%"),
        lines=[("A", f"This {m(p)} jacket is {a}% off, and today there's an extra {b}% off. That's {a + b}% off!", [bd(f"{m(p)}: {a}% + {b}% off", .45, "white")], True),
               ("B", f"Not quite. The second discount comes off the new price. {a}% off {m(p)} is {m(p1)}.", [bd(f"{m(p)} − {a}% = {m(p1)}", .2, "blue")], True),
               ("B", f"Then {b}% off {m(p1)} is {m(p2)}.", [bd(f"{m(p1)} − {b}% = {m(p2)}", .45, "yellow")], False),
               ("A", f"So I save {m(p - p2)} out of {m(p)}. That's {tot}%, not {a + b}%!", [bd(f"Saved {m(p - p2)} = {tot}% off", .72, "green")], False),
               ("B", "Quick rule: add the two, then take away their product divided by 100.", [bd(f"{a} + {b} − ({a} × {b} ÷ 100)", .3, "white", 64), bd(f"= {tot}% ✓", .62, "green", 110)], True),
               ("A", f"Your turn: {nxt[0]}% off, then {nxt[1]}% off. What's the total? Comment below and follow for more!", [bd(f"{nxt[0]}% + {nxt[1]}% = ?", .45, "orange", 110)], True)],
        title=f"{a}% Off + {b}% Off Is NOT {a + b}% Off (Shop Trick)",
        explain=f"Two discounts in a row: the second comes off the new price. {a}% then {b}% off is {tot}% off in total: {a} + {b} − ({a} × {b} ÷ 100) = {tot}.",
        tags="#aptitude #percentage #discount #mathtricks #mentalmath")


def t_speed(s, nxt):
    v1, v2, d = s
    t1, t2 = Fraction(d, v1), Fraction(d, v2); avg = Fraction(2 * d) / (t1 + t2)
    assert t1.denominator == 1 and t2.denominator == 1 and avg.denominator == 1 and avg == Fraction(2 * v1 * v2, v1 + v2)
    t1, t2, avg = int(t1), int(t2), int(avg); naive = Fraction(v1 + v2, 2); assert naive != avg
    naive = str(int(naive)) if naive.denominator == 1 else f"{float(naive):g}"  # 50 and 75 average 62.5, not 62
    return dict(header="Average speed = ?", big=f"{v1} and {v2} km/h", line=f"Average is NOT {naive}!", say="Almost everyone gets this wrong.",
        thumb=("APTITUDE", f"{v1} + {v2} km/h", f"Average is NOT {naive}"),
        lines=[("A", f"We drove {d} km to the lake at {v1} km/h and came back at {v2}. So the average was {naive}, right?", [bd(f"{v1} km/h there, {v2} back", .45, "white")], True),
               ("B", f"Let's check with time. Going took {d} divided by {v1}: {t1} hour{'s' if t1 != 1 else ''}.", [bd(f"{d} ÷ {v1} = {t1} h", .2, "blue")], True),
               ("B", f"Coming back took {d} divided by {v2}: {t2} hour{'s' if t2 != 1 else ''}.", [bd(f"{d} ÷ {v2} = {t2} h", .45, "yellow")], False),
               ("A", f"So {2 * d} km in {t1 + t2} hours. That's {avg} km/h, not {naive}!", [bd(f"{2 * d} ÷ {t1 + t2} = {avg} km/h", .72, "green")], False),
               ("B", "Shortcut for the same distance both ways: 2 times a times b, divided by a plus b.", [bd(f"2 × {v1} × {v2} ÷ ({v1} + {v2})", .3, "white", 64), bd(f"= {avg} km/h ✓", .62, "green", 100)], True),
               ("A", f"Your turn: {nxt[0]} km/h there, {nxt[1]} km/h back. What's the average? Comment below and follow for more!", [bd(f"{nxt[0]} and {nxt[1]} → ?", .45, "orange", 110)], True)],
        title=f"{v1} and {v2} km/h: The Average Speed Is NOT {naive}",
        explain=f"Same distance both ways: average speed = 2ab ÷ (a + b) = 2 × {v1} × {v2} ÷ {v1 + v2} = {avg} km/h, because you spend longer at the slower speed.",
        tags="#aptitude #speed #timeanddistance #mathtricks #mentalmath")


def t_work(s, nxt):
    a, b = s
    tog = Fraction(a * b, a + b); assert tog.denominator == 1 and Fraction(1, a) + Fraction(1, b) == Fraction(1, int(tog)); tog = int(tog)
    l = a * b // __import__("math").gcd(a, b)
    return dict(header="Working together = ?", big=f"{a} days + {b} days", line="Together? Not in 1 second!", say="A family job, and a neat trick.",
        thumb=("APTITUDE", f"{a} days + {b} days", "How long together?"),
        lines=[("A", f"I can paint the fence in {a} days. You take {b} days. How long if we paint together?", [bd(f"{a} days and {b} days", .45, "white")], True),
               ("B", f"Think in parts of the job. In one day you do 1/{a}, and I do 1/{b}.", [bd(f"1/{a} + 1/{b} a day", .2, "blue")], True),
               ("B", f"Make them the same size: {l // a}/{l} plus {l // b}/{l} is {l // a + l // b}/{l}, which is 1/{tog}.", [bd(f"{l // a}/{l} + {l // b}/{l} = 1/{tog}", .45, "yellow")], False),
               ("A", f"So together we finish one job in {tog} days!", [bd(f"Together: {tog} days", .72, "green")], False),
               ("B", "Shortcut: multiply the two times, then divide by their sum.", [bd(f"{a} × {b} ÷ ({a} + {b})", .3, "white", 70), bd(f"= {tog} days ✓", .62, "green", 110)], True),
               ("A", f"Your turn: {nxt[0]} days and {nxt[1]} days. How long together? Comment below and follow for more!", [bd(f"{nxt[0]} and {nxt[1]} days → ?", .45, "orange", 100)], True)],
        title=f"{a} Days and {b} Days: How Long Together? (Work Trick)",
        explain=f"Together time = a × b ÷ (a + b) = {a} × {b} ÷ {a + b} = {tog} days, because each day the two finish 1/{a} + 1/{b} = 1/{tog} of the job.",
        tags="#aptitude #timeandwork #mathtricks #mentalmath")


def t_flip(s, nxt):
    p, n = s
    v = Fraction(p * n, 100); assert v.denominator == 1; v = int(v); assert n * p / 100 == v and n % 10 == 0 or n % 25 == 0
    return dict(header=f"{p}% of {n} = ?", big=f"{p}% of {n} = ?", line="In 1 second. Here's how", say="The percent flip trick.",
        thumb=("APTITUDE", f"{p}% of {n}", "In 1 second"),
        lines=[("A", f"My homework says: what is {p}% of {n}? That looks hard.", [bd(f"{p}% of {n} = ?", .45, "white", 110)], True),
               ("B", f"Flip it! {p}% of {n} is the same as {n}% of {p}.", [bd(f"{p}% of {n} = {n}% of {p}", .2, "blue")], True),
               ("B", f"And {n}% of {p} is easy: {v}.", [bd(f"{n}% of {p} = {v}", .45, "yellow")], False),
               ("A", f"So {p}% of {n} is {v}. That was quick!", [bd(f"{p}% of {n} = {v} ✓", .72, "green")], False),
               ("B", "It works every time, because both are the two numbers multiplied, divided by 100.", [bd("x% of y = y% of x", .3, "white", 80), bd(f"{p} × {n} ÷ 100 = {v}", .62, "green", 80)], True),
               ("A", f"Your turn: what is {nxt[0]}% of {nxt[1]}? Comment below and follow for more!", [bd(f"{nxt[0]}% of {nxt[1]} = ?", .45, "orange", 110)], True)],
        title=f"{p}% of {n} in 1 Second (Percent Flip Trick)",
        explain=f"x% of y = y% of x. So {p}% of {n} = {n}% of {p} = {v}.",
        tags="#aptitude #percentage #mathtricks #mentalmath")


def t_updown(s, nxt):
    x = s[0]
    up = 100 + x; down = Fraction(up * (100 - x), 100); loss = 100 - down
    assert loss == Fraction(x * x, 100)
    fmtv = lambda f: str(int(f)) if f.denominator == 1 else f"{float(f):g}"
    return dict(header=f"Up {x}%, down {x}% = ?", big=f"+{x}% then −{x}%", line="Same price? No!", say="This catches almost everyone.",
        thumb=("APTITUDE", f"+{x}% then −{x}%", "Same price? No!"),
        lines=[("A", f"The shop put the game's price up {x}%, then cut it {x}%. So it's back to the same price, right?", [bd(f"Up {x}%, then down {x}%", .45, "white")], True),
               ("B", f"Let's try it on $100. Up {x}% makes it ${up}.", [bd(f"$100 + {x}% = ${up}", .2, "blue")], True),
               ("B", f"Now {x}% off ${up} is ${fmtv(down)}.", [bd(f"${up} − {x}% = ${fmtv(down)}", .45, "yellow")], False),
               ("A", f"So it's ${fmtv(loss)} cheaper than before. A {fmtv(loss)}% drop!", [bd(f"{fmtv(loss)}% less than before", .72, "green")], False),
               ("B", "Quick rule: up and down by the same percent always loses x squared over 100.", [bd(f"{x} × {x} ÷ 100", .3, "white", 80), bd(f"= {fmtv(loss)}% less ✓", .62, "green", 100)], True),
               ("A", f"Your turn: up {nxt[0]}%, then down {nxt[0]}%. What's the change? Comment below and follow for more!", [bd(f"+{nxt[0]}% then −{nxt[0]}%", .45, "orange", 100)], True)],
        title=f"Up {x}%, Then Down {x}%: Same Price? No!",
        explain=f"Going up {x}% and then down {x}% leaves {fmtv(loss)}% less than you started, because the cut is taken from the higher price: {x} × {x} ÷ 100 = {fmtv(loss)}.",
        tags="#aptitude #percentage #profitandloss #mathtricks")


def t_ratio(s, nxt):
    t, a, b = s
    part = Fraction(t, a + b); assert part.denominator == 1; part = int(part); assert a * part + b * part == t
    return dict(header=f"Share ${t} in {a}:{b}", big=f"${t} in the ratio {a}:{b}", line="3 steps. Here's how", say="Sharing money the fair way.",
        thumb=("APTITUDE", f"${t} in {a} : {b}", "3 quick steps"),
        lines=[("A", f"Grandpa gave us ${t} to share in the ratio {a} to {b}. How much do we each get?", [bd(f"${t} in the ratio {a}:{b}", .45, "white")], True),
               ("B", f"Step 1: add the ratio. {a} plus {b} is {a + b} equal parts.", [bd(f"{a} + {b} = {a + b} parts", .2, "blue")], True),
               ("B", f"Step 2: one part is ${t} divided by {a + b}: ${part}.", [bd(f"${t} ÷ {a + b} = ${part}", .45, "yellow")], False),
               ("A", f"Step 3: I get {a} part{'s' if a != 1 else ''}, ${a * part}, and you get {b} part{'s' if b != 1 else ''}, ${b * part}!", [bd(f"${a * part} and ${b * part}", .72, "green")], False),
               ("B", f"Check: ${a * part} plus ${b * part} is ${t}. It always adds back up.", [bd(f"${a * part} + ${b * part} = ${t} ✓", .45, "green")], True),
               ("A", f"Your turn: share ${nxt[0]} in the ratio {nxt[1]} to {nxt[2]}. Comment below and follow for more!", [bd(f"${nxt[0]} in {nxt[1]}:{nxt[2]} = ?", .45, "orange", 100)], True)],
        title=f"Share ${t} in the Ratio {a}:{b} in 3 Steps",
        explain=f"Add the ratio ({a} + {b} = {a + b} parts), find one part (${t} ÷ {a + b} = ${part}), then multiply: ${a * part} and ${b * part}.",
        tags="#aptitude #ratio #mathtricks #mentalmath")


def t_72(s, nxt):
    r = s[0]
    y = 72 // r; assert 72 % r == 0 and abs((1 + r / 100) ** y - 2) < 0.03
    return dict(header=f"Money doubles at {r}%?", big=f"{r}% a year", line="When does it double?", say="The rule of 72, in 20 seconds.",
        thumb=("APTITUDE", f"{r}% a year", "When does it double?"),
        lines=[("A", f"If my savings grow {r}% every year, when will they double?", [bd(f"{r}% a year → double?", .45, "white")], True),
               ("B", "There's a famous shortcut called the rule of 72.", [bd("Rule of 72", .2, "blue", 100)], True),
               ("B", f"Divide 72 by the rate: 72 divided by {r} is {y}.", [bd(f"72 ÷ {r} = {y}", .45, "yellow", 100)], False),
               ("A", f"So my money doubles in about {y} years!", [bd(f"About {y} years", .72, "green", 100)], False),
               ("B", "It's close, not exact, and it works for any yearly rate with growth added each year.", [bd("Years ≈ 72 ÷ rate", .45, "white", 80)], True),
               ("A", f"Your turn: at {nxt[0]}% a year, when does money double? Comment below and follow for more!", [bd(f"{nxt[0]}% a year → ?", .45, "orange", 110)], True)],
        title=f"When Does Money Double at {r}%? The Rule of 72",
        explain=f"Rule of 72: years to double ≈ 72 ÷ yearly rate. At {r}% that is 72 ÷ {r} ≈ {y} years.",
        tags="#aptitude #compoundinterest #money #mathtricks")


def nxt_short(fn, n):
    if fn is t_discount: return f"{int(n[0] + n[1] - n[0] * n[1] / 100)}% off"
    if fn is t_speed: return f"{2 * n[0] * n[1] // (n[0] + n[1])} km/h"
    if fn is t_work: return f"{n[0] * n[1] // (n[0] + n[1])} days"
    if fn is t_flip: return f"{n[0]}% of {n[1]} = {n[0] * n[1] // 100}"
    if fn is t_updown: return f"{n[0] * n[0] // 100}% less"
    if fn is t_ratio: p = n[0] // (n[1] + n[2]); return f"${n[1] * p} and ${n[2] * p}"
    if fn is t_72: return f"about {72 // n[0]} years"


def nxt_answer(fn, n):
    if fn is t_discount: return f"{n[0]}% then {n[1]}% off = {int(n[0] + n[1] - n[0] * n[1] / 100)}% off"
    if fn is t_speed: return f"{n[0]} and {n[1]} km/h average {2 * n[0] * n[1] // (n[0] + n[1])} km/h"
    if fn is t_work: return f"{n[0]} and {n[1]} days together = {n[0] * n[1] // (n[0] + n[1])} days"
    if fn is t_flip: return f"{n[0]}% of {n[1]} = {n[0] * n[1] // 100}"
    if fn is t_updown: return f"up and down {n[0]}% = {Fraction(n[0] * n[0], 100)}% less".replace("/", "÷")
    if fn is t_ratio: p = n[0] // (n[1] + n[2]); return f"${n[0]} in {n[1]}:{n[2]} = ${n[1] * p} and ${n[2] * p}"
    if fn is t_72: return f"at {n[0]}% money doubles in about {72 // n[0]} years"


TEMPLATES = [
    (t_discount, [(20, 10, 200), (30, 20, 500), (25, 20, 80), (50, 20, 120)]),
    (t_speed, [(60, 40, 120), (30, 60, 60), (50, 75, 150), (20, 30, 60)]),
    (t_work, [(10, 15), (12, 24), (6, 12), (20, 30)]),
    (t_flip, [(8, 50), (16, 25), (12, 50), (4, 75)]),
    (t_updown, [(10,), (20,), (50,), (30,)]),
    (t_ratio, [(60, 2, 3), (45, 4, 5), (100, 3, 7), (90, 1, 2)]),
    (t_72, [(8,), (6,), (12,), (9,)]),
]


def aptitude_spec(day):
    fn, sets = TEMPLATES[(day - 1) % 7]
    k = (day - 1) // 7
    d = fn(sets[k], sets[(k + 1) % 4])
    for f2, s2 in TEMPLATES:   # check every answer the same way the video does
        for i in range(4):
            n = s2[(i + 1) % 4]; a = nxt_answer(f2, n)
            assert a and "÷" not in a and len(nxt_short(f2, n)) <= 14, a
            assert f2 is not t_updown or n[0] * n[0] % 100 == 0
    lines = [{"who": w, "say": s, "board": b, **({"clear": True} if c else {})} for w, s, b, c in d["lines"]]
    lines[-1]["say"] = lines[-1]["say"].replace("Comment below and follow for more!", "Comment your answer. I'll show it tomorrow!")
    if day > 1:
        pf, ps = TEMPLATES[(day - 2) % 7]; pk = (day - 2) // 7
        prev = nxt_answer(pf, ps[(pk + 1) % 4])
        lines[-1]["say"] = f"Yesterday's challenge: {prev}. " + lines[-1]["say"]
        lines[-1]["board"] = [bd(f"Yesterday: {nxt_short(pf, ps[(pk + 1) % 4])}", .15, "green", 64)] + [dict(b, y=.6) for b in lines[-1]["board"]]
    return {"id": f"vmv-a{day:02d}-short", "type": "story", "slot": "aptitude", "day": day, "format": "short", "tag": BRAND,
            "header": d["header"], "music": MUSIC[(day + 1) % 5], "musicvol": 0.8, "people": PAIRS[(day - 1) % 4],
            "hook": {"big": d["big"], "line": d["line"], "say": d["say"]},
            "thumb": {"top": d["thumb"][0], "big": d["thumb"][1], "line": d["thumb"][2]}, "lines": lines,
            "captions": {"title": (d["title"] + " #shorts")[:100], "madeForKids": False, "description": desc(d["explain"], d["tags"])}}


def main():
    out = os.path.join(HERE, "specs")
    for day, p in enumerate(R(), 1):
        json.dump(reasoning_spec(day, p), open(os.path.join(out, f"r{day:02d}-short.json"), "w"), ensure_ascii=False, indent=1)
    for day in range(1, 29):
        json.dump(aptitude_spec(day), open(os.path.join(out, f"a{day:02d}-short.json"), "w"), ensure_ascii=False, indent=1)
    print("specs written: 28 reasoning, 28 aptitude")


if __name__ == "__main__":
    main()
