import json
import os
import re

_UNITS = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة", "عشرة",
          "حداشر", "اتناشر", "تلاتاشر", "أربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر"]
_TENS = {2: "عشرين", 3: "تلاتين", 4: "أربعين", 5: "خمسين", 6: "ستين", 7: "سبعين", 8: "تمانين", 9: "تسعين"}
_HUNDS = {1: "مية", 2: "ميتين", 3: "تلتمية", 4: "ربعمية", 5: "خمسمية", 6: "ستمية", 7: "سبعمية", 8: "تمنمية", 9: "تسعمية"}


def _below_1000(n):
    parts = []
    h, r = divmod(n, 100)
    if h:
        parts.append(_HUNDS[h])
    if r:
        if r < 20:
            parts.append(_UNITS[r])
        else:
            t, u = divmod(r, 10)
            parts.append((_UNITS[u] + " و" if u else "") + _TENS[t])
    return " و".join(parts)


def _scale(n, one, two, few, many):
    if n == 1:
        return one
    if n == 2:
        return two
    if 3 <= n <= 10:
        return _UNITS[n] + " " + few
    return _below_1000(n) + " " + many


def int_to_words(n):
    if n == 0:
        return "صفر"
    parts = []
    for size, one, two, few, many in ((10 ** 9, "مليار", "مليارين", "مليارات", "مليار"),
                                      (10 ** 6, "مليون", "مليونين", "ملايين", "مليون"),
                                      (10 ** 3, "ألف", "ألفين", "آلاف", "ألف")):
        q, n = divmod(n, size)
        if q:
            parts.append(_scale(q % 1000 if q >= 1000 else q, one, two, few, many) if q < 1000 else _below_1000(q % 1000) + " " + many)
    if n:
        parts.append(_below_1000(n))
    return " و".join(parts)


_AR_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,")

_UNIT_WORDS = {
    "كجم": "كيلوجرام", "كغ": "كيلوجرام", "كم": "كيلومتر", "سم": "سنتيمتر", "مم": "ميليمتر",
    "ملجم": "ميليجرام", "مجم": "ميليجرام", "جم": "جرام", "غم": "جرام", "مل": "ميلي لتر",
    "ك": "كيلو", "ج": "جنيه", "°م": "درجة مئوية",
}


def _num_token(m):
    raw = m.group(0).translate(_AR_DIG).replace(",", "")
    try:
        if "." in raw:
            a, b = raw.split(".", 1)
            return int_to_words(int(a or 0)) + " فاصلة " + " ".join(_UNITS[int(d)] for d in b)
        return int_to_words(int(raw))
    except Exception:
        return m.group(0)


_NUM_RE = re.compile(r"[0-9٠-٩]+(?:[.,٫٬][0-9٠-٩]+)*")


def numbers_to_words(text):
    t = text.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))
    t = re.sub(r"(\d)\s*%", r"\1 في المية", t)
    t = re.sub(r"%\s*(\d)", r"في المية \1", t)
    t = t.replace("%", " في المية ")
    t = re.sub(r"\$\s*(\d[\d.,]*)", r"\1 دولار", t)
    t = re.sub(r"(\d[\d.,]*)\s*\$", r"\1 دولار", t)
    t = re.sub(r"(\d)\s*°\s*[Cc]?", r"\1 درجة مئوية", t)
    t = re.sub(r"(\d)\s*(كجم|كغ|ملجم|مجم|جم|كم|سم|مم|مل)(?![ء-ي])", lambda m: m.group(1) + " " + _UNIT_WORDS[m.group(2)], t)
    t = re.sub(r"(\d)\s*[xX×]\s*(\d)", r"\1 في \2", t)
    t = t.replace("+", " زائد ").replace("=", " يساوي ").replace("&", " و ")
    t = re.sub(r"(\d)\s*[-–]\s*(\d)", r"\1 لـ \2", t)
    return _NUM_RE.sub(_num_token, t)


DIALECT = {
    "ده": "دَه", "دي": "دِي", "دا": "دَا", "دول": "دُول", "كده": "كِدَه", "كدا": "كِدَه", "كدة": "كِدَه",
    "ايه": "إيْه", "إيه": "إيْه", "ليه": "لِيه", "فين": "فِين", "ازاي": "إزَّاي", "إزاي": "إزَّاي",
    "امتى": "إمْتَى", "إمتى": "إمْتَى", "مين": "مِين", "عشان": "عَشَان", "علشان": "عَشَان",
    "دلوقتي": "دِلْوَقتي", "دلوقت": "دِلْوَقْت", "بس": "بَسّ", "مش": "مِش", "لسه": "لِسَّه", "لسة": "لِسَّه",
    "برضو": "بَرْضُه", "برضه": "بَرْضُه", "اوي": "أَوي", "أوي": "أَوي", "قوي": "أَوي", "كتير": "كَتِير",
    "شوية": "شُوَيَّة", "شويه": "شُوَيَّه", "بتاع": "بِتَاع", "بتاعة": "بِتَاعِت", "عايز": "عَايِز", "عاوز": "عَايِز",
    "عايزة": "عَايْزَه", "عاوزة": "عَايْزَه", "لازم": "لَازِم", "ممكن": "مُمْكِن", "يعني": "يَعْني",
    "خالص": "خَالِص", "دايما": "دَايْمَن", "دايمًا": "دَايْمَن", "طب": "طَبّ", "تاني": "تَانِي", "كمان": "كَمَان",
    "حاجة": "حَاجَة", "حاجات": "حَاجَات",
    "بقى": "بَقَى", "بقي": "بَقَى", "يلا": "يَلَّا", "اهو": "أَهُو",
    "فيه": "فِيه", "فيها": "فِيهَا", "عليه": "عَلَيْه", "معاه": "مَعَاه", "معاها": "مَعَاهَا", 
    "مفيش": "مَفِيش", "أه": "آه", "اه": "آه", "لأ": "لَأ",
    "جدا": "جِدًّا", "جداً": "جِدًّا", "صح": "صَحّ", "غلط": "غَلَط", "حلو": "حِلْو",
    "وحش": "وِحِش", "جامد": "جَامِد", "اللي": "اللِّي", "الي": "اللِّي",
    
    "فلوس": "فُلُوس", "مية": "مَيَّة", "ميه": "مَيَّه",
}
_PREFIXES = ("و", "ف")

_EMOJI_RE = re.compile("[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0000FE0F\U0000200D]")
_LATIN_ACRONYM = re.compile(r"^[A-Z]{2,5}$")
_LETTERS = {"A": "إيه", "B": "بي", "C": "سي", "D": "دي", "E": "إي", "F": "إف", "G": "جي", "H": "إتش", "I": "آي",
            "J": "جي", "K": "كي", "L": "إل", "M": "إم", "N": "إن", "O": "أو", "P": "بي", "Q": "كيو", "R": "آر",
            "S": "إس", "T": "تي", "U": "يو", "V": "في", "W": "دبليو", "X": "إكس", "Y": "واي", "Z": "زد"}
_TRAIL_RE = re.compile(r"^([^\wء-ي٠-٩]*)(.*?)([^\wء-ي٠-٩]*)$", re.S)


def load_user_dict(root):
    path = os.path.join(root, "pronunciation.json")
    try:
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        return {str(k).strip(): str(v).strip() for k, v in d.items() if str(k).strip()}
    except Exception:
        return {}


def _fix_word(core, user, dialect_on):
    if core in user:
        return user[core]
    if _LATIN_ACRONYM.match(core):
        return " ".join(_LETTERS.get(c, c) for c in core)
    if not dialect_on:
        return core
    if core in DIALECT:
        return DIALECT[core]
    for p in _PREFIXES:
        if core.startswith(p) and core[1:] in DIALECT:
            return p + DIALECT[core[1:]]
    return core


def prepare(text, user=None, dialect_on=True):
    user = user or {}
    out = []
    prev_num = False
    for orig in str(text).split():
        cleaned = _EMOJI_RE.sub("", orig)
        cleaned = cleaned.replace("*", "").replace("#", "").replace("«", "").replace("»", "").replace('"', "")
        cleaned = cleaned.replace("—", "،").replace("–", "-").replace("…", "،").replace("...", "،")
        cleaned = cleaned.replace("(", "").replace(")", "،" if cleaned.endswith(")") else "")
        bare = cleaned.strip("،.,؟?!:;")
        if prev_num and bare in _UNIT_WORDS:
            cleaned = cleaned.replace(bare, _UNIT_WORDS[bare])
        prev_num = bool(re.fullmatch(r"[0-9٠-٩]+(?:[.,٫٬][0-9٠-٩]+)*[،.,؟?!:;]*", cleaned))
        spoken = numbers_to_words(cleaned) if re.search(r"[0-9٠-٩%$+=&°]", cleaned) else cleaned
        pieces = []
        for sub in spoken.split():
            m = _TRAIL_RE.match(sub)
            pre, core, post = (m.group(1), m.group(2), m.group(3)) if m else ("", sub, "")
            pieces.append(pre + (_fix_word(core, user, dialect_on) if core else "") + post)
        out.append((orig, " ".join(pieces).strip()))
    return out


def spoken_text(pairs):
    return " ".join(s for _, s in pairs if s)


if __name__ == "__main__":
    for s in ["الأقل من 85% بيحصل في 2007 وبعد 3.5 ساعات، ده مش سهل!", "بتاخد 250 ملجم من الـ DNA يعني 1,200 جنيه", "عايز أعرف ازاي أعمل كده دلوقتي؟"]:
        print(s, "\n  →", spoken_text(prepare(s)))
