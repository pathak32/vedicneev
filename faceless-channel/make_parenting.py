"""Parenting Shorts for Vedic Maths Visuals: one a day at 8 AM India time.

Hitesh's yes on the Jan 1 call. One age stage per video, what to do and what
not to do, in a short chat between a parent and a teacher. General, practical
and non-medical: no health claims, no diagnoses. Run: python3 make_parenting.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = "https://vedicmindai.in"

MOM = {"name": "Mom", "color": "pink", "long_hair": True, "hair": [45, 28, 22], "skin": [224, 172, 125]}
DAD = {"name": "Dad", "color": "green", "hair": [30, 24, 20], "skin": [198, 140, 96]}
TEACHER = {"name": "Ms. Anita, teacher", "color": "blue", "long_hair": True, "hair": [30, 22, 20], "skin": [198, 134, 90], "glasses": True}
COACH = {"name": "Mr. Rao, teacher", "color": "orange", "hair": [40, 40, 40], "skin": [180, 120, 80], "glasses": True}


def bd(t, y, c, size=80):
    size = min(size, int(80 * 17 / max(17, len(t))))
    return {"text": t, "x": .5, "y": y, "size": max(size, 52), "color": c}


def story(ages, parent, guide, hook_big, hook_line, opening, pairs, rule, close):
    """pairs: [(no_line, no_board, yes_line, yes_board)], said parent -> guide."""
    lines = [{"who": "A", "say": opening[0], "board": [bd(f'NO: "{pairs[0][1]}"', .2, "red")]},
             {"who": "B", "say": opening[1], "board": [bd(f'YES: "{pairs[0][3]}"', .42, "green")]}]
    for i, (no_say, no_b, yes_say, yes_b) in enumerate(pairs[1:]):
        y = .64 if i else .2
        lines.append({"who": "A", "say": no_say, **({"clear": True} if not i else {}), "board": [bd(f'NO: "{no_b}"', y, "red")]})
        lines.append({"who": "B", "say": yes_say, "board": [bd(f'YES: "{yes_b}"', y + .22, "green")]})
    lines.append({"who": "B", "say": rule[0], "clear": True, "board": [bd(rule[1], .45, "yellow", 90)]})
    lines.append({"who": "A", "say": close + " Comment below, and follow for a parenting tip every day.", "clear": True,
                  "board": [bd("Which will you try?", .45, "orange", 90)]})
    return {"people": {"A": parent, "B": guide}, "header": f"Parenting: ages {ages}",
            "hook": {"big": hook_big, "line": hook_line, "say": f"For parents of children aged {ages}."},
            "thumb": {"top": f"PARENTING  |  AGES {ages.replace(' to ', '-')}", "big": hook_big, "line": hook_line}, "lines": lines}


P = [
 dict(ages="6 to 10", parent=MOM, guide=TEACHER, hook_big="Stop saying this!", hook_line="3 lines that grow maths fear",
      opening=("Riya cried over maths homework again. I told her, it's okay, I was bad at maths too.",
               "It sounds kind, but it tells her maths fear is normal in your family. Try: mistakes help you learn."),
      pairs=[(None, "I was bad at maths too", None, "Mistakes help you learn"),
             ("So I should stop giving her the answer straight away?", "Just do it like this!", "Yes. Ask: what did you try first?", "What did you try first?"),
             ("And I shouldn't compare her with her cousin?", "Look at your cousin", "Right. Compare her with herself: you solved more than last week!", "Better than last week!")],
      rule=("And ten calm minutes every day beats one long fight on Sunday.", "10 calm minutes a day"),
      close="Which one will you try tonight?",
      title="Stop Saying This to a Child Who Fears Maths (Ages 6 to 10) #shorts",
      about="Three small changes that help a child aged 6 to 10 feel calmer about maths: swap \"I was bad at maths too\" for \"mistakes help you learn\", ask what they tried before giving the answer, and compare them only with their own last week. Ten calm minutes a day beats one long weekend session.",
      tags="#parenting #parentingtips #mathanxiety #kidslearning"),
 dict(ages="3 to 5", parent=DAD, guide=TEACHER, hook_big="Numbers through play", hook_line="No flashcard drills needed",
      opening=("I made Kabir sit with number flashcards for half an hour. He just cried.",
               "At three to five, play teaches more than drills. Count the stairs with him as you climb."),
      pairs=[(None, "Sit down and learn!", None, "Let's count the stairs!"),
             ("What about when he gets a number wrong? I say, no, that's wrong.", "No, that's wrong", "Count it again together, slowly, touching each one.", "Let's count it together"),
             ("Should I keep going until he gets it right?", "One more time!", "Stop while he's still having fun. Short and happy wins.", "Great, let's play later!")],
      rule=("Numbers are everywhere: socks to pair, rotis to count, steps to the park.", "Count things all day"),
      close="What will you count together today?",
      title="Teach Numbers Without Flashcards: Ages 3 to 5 #shorts",
      about="Children aged 3 to 5 learn numbers best through everyday play: count stairs, pair socks and count food together. Count again together instead of saying \"that's wrong\", and stop while it's still fun.",
      tags="#parenting #preschool #toddlerlearning #earlymaths"),
 dict(ages="11 to 14", parent=MOM, guide=COACH, hook_big="Homework fights?", hook_line="Try these 3 swaps",
      opening=("Every evening Aarav and I fight about homework. I sit next to him the whole time.",
               "At this age they need to own it. Agree on a fixed time and place, then step back."),
      pairs=[(None, "I'll sit here till you finish", None, "Same time, same place, you lead"),
             ("When he's stuck, I just solve it for him.", "Here, I'll do it", "Ask him to explain the question to you first. Teaching it often unlocks it.", "Explain it to me"),
             ("And when he gets a low mark, I shout.", "Why are your marks so bad?", "Ask what went wrong, then pick one thing to fix this week.", "What's one thing to fix?")],
      rule=("Praise the effort and the method, not just the marks.", "Praise effort, not only marks"),
      close="Which swap will you try this week?",
      title="Stop Homework Fights: 3 Swaps for Ages 11 to 14 #shorts",
      about="For children aged 11 to 14: agree a fixed homework time and place and let them lead, ask them to explain a hard question before you help, and after a low mark pick one thing to fix this week. Praise effort and method, not only marks.",
      tags="#parenting #homework #teenagers #studytips"),
 dict(ages="15 to 18", parent=DAD, guide=COACH, hook_big="Exam pressure at home?", hook_line="What to say and not say",
      opening=("Board exams are coming. I keep telling Sara her whole future depends on this.",
               "That adds pressure without helping. Try: let's make a plan together."),
      pairs=[(None, "Your future depends on this", None, "Let's make a plan together"),
             ("I ask her every night, how many chapters did you finish?", "How much did you study?", "Ask: what felt hard today? Listen before you advise.", "What felt hard today?"),
             ("Her friend scored 95. I told her so.", "Your friend got 95", "Leave friends out. Talk about her own next step.", "What's your next step?")],
      rule=("A weekly timetable, regular breaks and a fixed bedtime help more than long nights.", "Plan, breaks, fixed bedtime"),
      close="What will you say at dinner tonight?",
      title="What Not to Say Before Board Exams (Ages 15 to 18) #shorts",
      about="For teenagers aged 15 to 18 before exams: make a plan together instead of saying their future depends on it, ask what felt hard today and listen first, and keep friends' marks out of it. A weekly timetable, regular breaks and a fixed bedtime help more than long nights.",
      tags="#parenting #boardexams #examtips #teenagers"),
 dict(ages="6 to 10", parent=DAD, guide=TEACHER, hook_big="Phone during homework?", hook_line="A 20-minute fix",
      opening=("Leo does homework with my phone next to him. It takes him two hours.",
               "Keep the phone in another room during homework. Out of sight works better than rules."),
      pairs=[(None, "Just don't touch it", None, "Phone stays in the other room"),
             ("He says he can't sit for an hour.", "Sit till it's done!", "Try twenty minutes of work, then a five-minute break.", "20 minutes, then a break"),
             ("I give him the phone as a reward for every task.", "Finish and you get the phone", "Rewards can be a walk, a game together or a story.", "Let's play a game together")],
      rule=("Sit nearby with your own book. Children copy what they see.", "They copy what you do"),
      close="Which one will you try tonight?",
      title="Phone During Homework? Try This 20-Minute Fix (Ages 6 to 10) #shorts",
      about="For children aged 6 to 10: keep the phone in another room during homework, work in 20-minute blocks with 5-minute breaks, and use time together as the reward instead of screen time. Sit nearby with your own book: children copy what they see.",
      tags="#parenting #screentime #homework #kidslearning"),
 dict(ages="11 to 14", parent=MOM, guide=TEACHER, hook_big="After a low mark", hook_line="Say this, not that",
      opening=("Maya got 12 out of 40 in maths. I told her, you're just not a maths person.",
               "Those words stick. Try: you can't do it yet, so let's find out why."),
      pairs=[(None, "You're not a maths person", None, "You can't do it yet"),
             ("I wanted to take away her weekend.", "No friends this weekend!", "Go through the paper together and sort mistakes: careless or not learnt.", "Let's sort the mistakes"),
             ("Then I'll make her practise three hours a day?", "Three hours every day!", "Pick one topic and do fifteen minutes a day. Small wins build confidence.", "15 minutes, one topic")],
      rule=("Celebrate the next small improvement, even two marks.", "Celebrate small wins"),
      close="What will you say after the next test?",
      title="What to Say After a Low Maths Mark (Ages 11 to 14) #shorts",
      about="For children aged 11 to 14 after a low mark: say \"you can't do it yet\" instead of \"you're not a maths person\", sort the mistakes together into careless and not learnt, and practise one topic for 15 minutes a day. Celebrate the next small improvement.",
      tags="#parenting #growthmindset #maths #teenagers"),
 dict(ages="18 and up", parent=DAD, guide=COACH, hook_big="Grown children, big choices", hook_line="Guide, don't decide",
      opening=("Aarav wants to study design. I told him engineering is the only safe choice.",
               "At this age he needs a guide, not a boss. Ask: what do you enjoy, and why?"),
      pairs=[(None, "Only engineering is safe", None, "What do you enjoy, and why?"),
             ("My brother's son is a doctor. I mention it every day.", "Look at your cousin", "Comparisons push them away. Share facts instead: courses, costs, jobs.", "Let's look at the facts"),
             ("So I just let him choose anything?", "I'll decide for you", "Help him make a plan with a backup. Then let him own the choice.", "Make a plan, with a backup")],
      rule=("Your support matters more than your answer.", "Support beats control"),
      close="Which of these will you try?",
      title="Grown Children Choosing a Career? Guide, Don't Decide #shorts",
      about="For parents of young adults 18 and up choosing a course or career: ask what they enjoy and why, share facts about courses, costs and jobs instead of comparisons, and help them make a plan with a backup, then let them own the choice.",
      tags="#parenting #careerchoice #youngadults #parentingtips"),
]


def main():
    out = os.path.join(HERE, "specs")
    for day, p in enumerate(P, 1):
        s = story(p["ages"], p["parent"], p["guide"], p["hook_big"], p["hook_line"], p["opening"], p["pairs"], p["rule"], p["close"])
        assert len(p["title"]) <= 100 and "<" not in p["title"] + p["about"] and ">" not in p["title"] + p["about"]
        desc = (p["about"] + f"\n\nMore help for parents: {SITE}/blog\nPractise maths free: {SITE}\n"
                "Subscribe for a parenting tip every day: {SUBSCRIBE}\n\n" + p["tags"] + " #shorts")
        spec = {"id": f"vmv-p{day:02d}-short", "type": "story", "slot": "parenting", "series": "parenting", "day": day, "format": "short",
                "tag": "Vedic Maths Visuals", "music": ["01-pop-bounce.mp3", "02-desi-dhol.mp3", "03-trap-bells.mp3", "04-reggaeton-groove.mp3", "05-edm-drive.mp3"][(day - 1) % 5],
                "musicvol": 0.7, **s, "captions": {"title": p["title"], "madeForKids": False, "description": desc}}
        json.dump(spec, open(os.path.join(out, f"p{day:02d}-short.json"), "w"), ensure_ascii=False, indent=1)
    print("parenting specs written:", len(P))


if __name__ == "__main__":
    main()
