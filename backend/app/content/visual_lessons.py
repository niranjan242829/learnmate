"""Offline, validated visual lesson plans for supported elementary concepts."""
import hashlib
import json
import re

ENGLISH = json.loads(r'''{"reading_grade1_vowels_consonants":[{"label":"Meet the vowels","prompt":"Tap the letter E.","tiles":[{"text":"A","correct":false},{"text":"E","correct":true},{"text":"I","correct":false},{"text":"O","correct":false},{"text":"U","correct":false}],"hint":"Look for E, the letter after A.","success":"E is a vowel. A, E, I, O, and U are the five vowel letters.","narration":"Look at these five vowel letters: A, E, I, O, U. Now tap E."},{"label":"Find the consonants in MAT","picture":"mat","prompt":"Tap both consonants in MAT.","tiles":[{"text":"M","correct":true},{"text":"A","correct":false},{"text":"T","correct":true}],"hint":"A is a vowel. Try one of the letters beside it.","success":"M and T are consonants. A is the vowel.","narration":"Look at mat. A is the vowel in the middle. Tap the two consonants on either side."},{"label":"What is in the cup?","picture":"cup","prompt":"Tap the vowel in CUP.","tiles":[{"text":"C","correct":false},{"text":"U","correct":true},{"text":"P","correct":false}],"hint":"Look for a letter from A, E, I, O, U.","success":"U is the vowel in CUP.","narration":"This is a cup. Say cup, then tap the vowel you see in the word."},{"label":"Find the letters in FROG","picture":"frog","prompt":"Tap all three consonants in FROG.","tiles":[{"text":"F","correct":true},{"text":"R","correct":true},{"text":"O","correct":false},{"text":"G","correct":true}],"hint":"O is a vowel, so leave it unselected.","success":"F, R, and G are consonants. O is the vowel.","narration":"Here is a frog. Tap all three consonants in frog. Leave the vowel alone."}],"reading_grade1_articles_a_an":[{"label":"First-sound detective","picture":"orange","preview":"___ orange","prompt":"Say “orange.” Tap a or an.","tiles":[{"text":"a","correct":false},{"text":"an","correct":true}],"hint":"Listen to how “orange” starts. It begins with a vowel sound.","success":"An orange. Use an before a vowel sound.","narration":"Look, an orange! Say orange. It starts with a vowel sound. Tap a or an to fit the picture."},{"label":"What is in the basket?","picture":"egg","preview":"___ egg","prompt":"Say “egg.” Tap a or an.","tiles":[{"text":"a","correct":false},{"text":"an","correct":true}],"hint":"The first sound in “egg” is a vowel sound.","success":"An egg. The first sound tells you to use an.","narration":"This is an egg. Say egg and listen to the first sound. Which little word goes first?"},{"label":"Look up!","picture":"kite","preview":"___ kite","prompt":"Say “kite.” Tap a or an.","tiles":[{"text":"a","correct":true},{"text":"an","correct":false}],"hint":"“Kite” begins with the K sound, a consonant sound.","success":"A kite. Use a before a consonant sound.","narration":"Look up! A kite. Kite begins with a K sound. Tap a or an."},{"label":"Pack Pappu’s bag","picture":"ruler","preview":"___ ruler","prompt":"Say “ruler.” Tap a or an.","tiles":[{"text":"a","correct":true},{"text":"an","correct":false}],"hint":"Listen to the R at the start of “ruler.”","success":"A ruler. Ruler starts with a consonant sound.","narration":"Pappu is packing a bag. Say ruler. Listen to the first sound, then finish the phrase."}]}''')

def label_scene(scene):
    return json.dumps({"version": 1, **scene}, ensure_ascii=False)

def question(i, concept, prompt, choices, right, explanation):
    return dict(id=i, concept_key=concept, question=prompt,
                options=[dict(id=str(n), text=str(x)) for n, x in enumerate(choices)],
                correct_option_id=str(choices.index(right)), explanation=explanation)

def english_plan(kind):
    if kind == "articles":
        key = "reading_grade1_articles_a_an"
        examples = [("igloo", "an"), ("rabbit", "a"), ("elephant", "an"),
                    ("pencil", "a"), ("ant", "an")]
        quiz = [question(i, "First sounds: a or an", f"Which goes before {word}?",
                         ["a", "an"], right, f"Say {right} {word}. Listen to the first sound in {word}.")
                for i, (word, right) in enumerate(examples, 1)]
    else:
        key = "reading_grade1_vowels_consonants"
        examples = [("net", ["N", "E"], "E"), ("dog", ["O", "G"], "O"),
                    ("lip", ["L", "I"], "I"), ("sun", ["U", "N"], "U"),
                    ("jam", ["J", "A"], "A")]
        quiz = [question(i, "Vowels in words", f"Which letter is the vowel in {word}?",
                         letters, right, f"{right} is the vowel in {word}.")
                for i, (word, letters, right) in enumerate(examples, 1)]
    return ENGLISH[key], quiz

EQUATION = re.compile(r"(?<![\d-])([0-9]{1,2})[ \t]*([+−–-])[ \t]*([0-9]{1,2})(?!\d)(?:[ \t]*=[ \t]*([0-9]{1,2})(?!\d))?")

def math_plan(source):
    found = []
    for match in EQUATION.finditer(source):
        # Require an equals sign or an explicit arithmetic heading to avoid reading page ranges as subtraction.
        if "=" not in source[match.start():match.end()+5] and not re.search(r"\b(add(?:ition)?|subtract(?:ion)?|take away|counting)\b", source, re.I):
            continue
        a, sign, b = int(match.group(1)), match.group(2), int(match.group(3))
        change = b if sign == "+" else -b
        result = a + change
        if 0 < a <= 10 and 0 < b and 0 <= result <= 10 and (not match.group(4) or int(match.group(4)) == result):
            if (a, change) not in found:
                found.append((a, change))
    if not found:
        return None
    start, shift = found[0]
    practice = [(a, d) for a, d in found if (d > 0) == (shift > 0)]
    extra = [(a, d) for a in range(1, 10) for d in ([1,2,3] if shift > 0 else [-1,-2,-3])
             if 0 <= a+d <= 10 and (a,d) not in practice]
    extra.sort(key=lambda pair: (abs(pair[0]-start)+abs(pair[1]-shift),
                                 hashlib.sha256(f"{source[:500]}:{pair}".encode()).digest()))
    practice = (practice + extra)[:9]

    def story(a, d):
        verb = "Add" if d > 0 else "Take away"
        return f"Start with {a} counters. {verb} {abs(d)}."
    scenes, quiz = [], []
    for i, (a, d) in enumerate(practice[:4], 1):
        correct = a + d
        choices = sorted({correct, correct+1 if correct < 10 else correct-1, correct-1 if correct > 0 else 2})
        scenes.append(dict(label=("Add counters" if d > 0 else "Take away counters"),
                           narration=story(a,d)+" Then tap how many counters you can count.",
                           prompt="How many counters are there now?",
                           counters=dict(start=a,change=d),
                           tiles=[dict(text=str(n),correct=(n==correct)) for n in choices],
                           hint="Touch each counter with your eyes and count it once.",
                           success=f"You counted {correct} counters."))
    for i, (a,d) in enumerate(practice[4:9], 1):
        correct = a+d
        distractor = correct+1 if correct < 10 else correct-1
        choices = [correct,distractor] if i%2 else [distractor,correct]
        quiz.append(question(i,"Counting after adding or taking away",
                             story(a,d)+" How many are there now?",choices,correct,
                             f"{a} {'plus' if d > 0 else 'minus'} {abs(d)} is {correct}."))
    return scenes, quiz

def build_visual_plan(source):
    # Use the extracted content itself, never the uploaded filename or an exact topic title.
    t = re.sub(r"[^a-z0-9 +\-]+", " ", source.lower())
    if re.search(r"\b(?:a and an|a or an|articles? a an)\b",t) or (
        "vowel sound" in t and "consonant sound" in t and re.search(r"\b(?:use|used)\s+(?:a|an)\b",t)
    ):
        return english_plan("articles")
    if re.search(r"\bvowels?\b",t) and re.search(r"\bconsonants?\b",t):
        return english_plan("letters")
    return math_plan(source)
