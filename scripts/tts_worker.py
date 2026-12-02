import argparse
import asyncio
import shutil
import hashlib
import re
import time
import json
import os
import sys
import base64
import struct
import urllib.request
import urllib.error

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arabic_speech


for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def log(msg):
    sys.stderr.write(msg + "\n")
    sys.stderr.flush()


def regroup(pairs, words):
    counts = [len(sp.split()) for _, sp in pairs]
    if sum(counts) != len(words):
        return []
    out, i = [], 0
    for (orig, _), c in zip(pairs, counts):
        if c == 0:
            continue
        grp = words[i:i + c]
        i += c
        out.append({"text": orig, "start": grp[0]["start"], "end": grp[-1]["end"]})
    return out


async def one(edge_tts, sc, outdir, voice, rate, sem, state, results, fix, user):
    async with sem:
        pairs = arabic_speech.prepare(sc["text"], user, dialect_on=True) if fix else None
        spoken = arabic_speech.spoken_text(pairs) if fix else sc["text"]
        out = os.path.join(outdir, f"{sc['id']}.mp3")
        last = None
        for attempt in range(3):
            words = []
            try:
                e_rate, e_pitch = edge_params(rate, TONE)
                say = re.sub(r"\.(\s|$)", r"!\1", spoken) if TONE != "calm" else spoken
                try:
                    comm = edge_tts.Communicate(say, voice, rate=e_rate, pitch=e_pitch, boundary="WordBoundary")
                except TypeError:
                    try:
                        comm = edge_tts.Communicate(say, voice, rate=e_rate, pitch=e_pitch)
                    except TypeError:
                        comm = edge_tts.Communicate(say, voice, rate=e_rate)

                async def run():
                    with open(out, "wb") as f:
                        async for ch in comm.stream():
                            if ch["type"] == "audio":
                                f.write(ch["data"])
                            elif ch["type"] == "WordBoundary":
                                s = ch["offset"] / 1e7
                                words.append({"text": ch["text"], "start": s, "end": s + ch["duration"] / 1e7})

                await asyncio.wait_for(run(), timeout=150)
                if os.path.getsize(out) < 1000:
                    raise RuntimeError("الصوت طلع فاضي")
                results[str(sc["id"])] = {"words": regroup(pairs, words) if fix else words}
                last = None
                break
            except Exception as e:
                last = e
                await asyncio.sleep(1.5 * (attempt + 1))
        if last is not None:
            raise RuntimeError(f"فشل توليد صوت المشهد {sc['id'] + 1}: {last}")
        state["done"] += 1
        log(f"مشهد {state['done']}/{state['total']}")


GEMINI_BASE = os.environ.get("GEMINI_BASE", "https://generativelanguage.googleapis.com/v1beta")
STYLE = ("Read the following script in natural Egyptian Arabic, Cairo colloquial dialect (not Modern Standard Arabic), "
         "like a friendly Egyptian presenter explaining a topic to viewers. Clear, warm, confident, with natural pauses. {pace}"
         "Pronounce every word the Egyptian way. Do not read these instructions aloud. Script:\n")
PACE = {"slow": "Speak a little slower than normal. ", "normal": "", "fast": "Speak a little faster than normal. "}

TONE = "calm"
_STYLE_DEFAULT = "like a friendly Egyptian presenter explaining a topic to viewers. Clear, warm, confident, with natural pauses. "
TONES = {
    "excited": ("like an excited, high-energy Egyptian show announcer introducing a live sketch on stage. Bright smiling voice, lively and "
                "varied intonation, strong emphasis on the key words and names, punchy pacing with short pauses, real enthusiasm. "
                "Never flat or monotone like a news or weather report. "),
    "hype": ("like an extremely energetic, theatrical Egyptian hype announcer opening a big show. Loud, joyful and dramatic, big pitch rises "
             "on names and exclamations, fast punchy delivery with very short pauses, contagious excitement. Never flat or calm. "),
}
EDGE_TONE = {"calm": (0, 0), "excited": (15, 5), "hype": (25, 9)}


def edge_params(rate, tone):
    try:
        base = int(str(rate).replace("%", "").replace("+", ""))
    except ValueError:
        base = 0
    dr, dp = EDGE_TONE.get(tone, (0, 0))
    r = max(-50, min(100, base + dr))
    return f"{r:+d}%", f"{dp:+d}Hz"


def _wav_bytes(pcm, rate):
    hdr = b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, rate, rate * 2, 2, 16)
    return hdr + b"data" + struct.pack("<I", len(pcm)) + pcm


def _style(pauses):
    st = STYLE.replace(_STYLE_DEFAULT, TONES[TONE]) if TONE in TONES else STYLE
    if pauses:
        st = st.replace("Script:\n", "Leave a clear silent pause of about one second between paragraphs (the blank lines). Script:\n")
    return st


def _gemini_call(key, model, voice, text, pace, with_lang, pauses=False):
    gen = {"responseModalities": ["AUDIO"],
           "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}
    if with_lang:
        gen["speechConfig"]["languageCode"] = "ar-EG"
    body = {"contents": [{"parts": [{"text": (_style(pauses)).format(pace=PACE.get(pace, "")) + text}]}], "generationConfig": gen}
    req = urllib.request.Request(f"{GEMINI_BASE}/models/{model}:generateContent", data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key}, method="POST")
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.loads(r.read().decode("utf-8"))
    for cand in data.get("candidates", []):
        for part in (cand.get("content") or {}).get("parts", []):
            inl = part.get("inlineData") or part.get("inline_data")
            if inl and inl.get("data"):
                mime = inl.get("mimeType") or inl.get("mime_type") or ""
                rate = 24000
                if "rate=" in mime:
                    try:
                        rate = int(mime.split("rate=")[1].split(";")[0])
                    except Exception:
                        pass
                return base64.b64decode(inl["data"]), rate
    raise RuntimeError("Gemini رجّع رد من غير صوت: " + json.dumps(data, ensure_ascii=False)[:300])


_RPM = max(1, int(os.environ.get("GEMINI_RPM", "8")))
_gate = {"lock": None, "next": 0.0}


async def _throttle():
    if _gate["lock"] is None:
        _gate["lock"] = asyncio.Lock()
    async with _gate["lock"]:
        now = time.monotonic()
        wait = _gate["next"] - now
        if wait > 0:
            await asyncio.sleep(wait)
        _gate["next"] = max(now, _gate["next"]) + 60.0 / _RPM


def _cooldown(seconds):
    _gate["next"] = max(_gate["next"], time.monotonic() + seconds)


def _retry_after(detail):
    m = re.search(r"retry in ([\d.]+)\s*s", detail, re.I) or re.search(r'retryDelay"?\s*:\s*"?([\d.]+)s', detail, re.I)
    return float(m.group(1)) if m else None


def _cache_path(cache_dir, model, voice, pace, spoken):
    h = hashlib.sha1(f"{model}|{voice}|{pace}|{TONE}|{spoken}".encode("utf-8")).hexdigest()
    return os.path.join(cache_dir, h + ".wav")


async def one_gemini(sc, outdir, voice, model, pace, sem, state, results, user, key, cache_dir=None):
    async with sem:
        pairs = arabic_speech.prepare(sc["text"], user, dialect_on=False)
        spoken = arabic_speech.spoken_text(pairs)
        out = os.path.join(outdir, f"{sc['id']}.gem.wav")
        last, with_lang = None, True
        cpath = _cache_path(cache_dir, model, voice, pace, spoken) if cache_dir else None
        if cpath and os.path.exists(cpath) and os.path.getsize(cpath) > 2000:
            shutil.copyfile(cpath, out)
            results[str(sc["id"])] = {"words": []}
            state["done"] += 1
            log(f"مشهد {state['done']}/{state['total']}")
            return
        for attempt in range(8):
            try:
                await _throttle()
                pcm, rate = await asyncio.to_thread(_gemini_call, key, model, voice, spoken, pace, with_lang)
                if len(pcm) < 2000:
                    raise RuntimeError("الصوت طلع فاضي")
                with open(out, "wb") as f:
                    f.write(_wav_bytes(pcm, rate))
                if cpath:
                    shutil.copyfile(out, cpath)
                results[str(sc["id"])] = {"words": []}
                last = None
                break
            except urllib.error.HTTPError as e:
                full = e.read().decode("utf-8", "replace")
                detail = full[:400]
                last = RuntimeError(f"Gemini HTTP {e.code}: {detail}")
                if e.code in (401, 403) or (e.code == 400 and "API key" in detail):
                    raise RuntimeError(f"مفتاح Gemini مش مقبول ({e.code}) — راجع المفتاح من aistudio.google.com/apikey. {detail}")
                if e.code == 400 and with_lang and "anguage" in detail:
                    with_lang = False
                    continue
                if e.code == 404:
                    raise RuntimeError(f"الموديل {model} مش متاح لمفتاحك: {detail}")
                if e.code == 429:
                    ra = _retry_after(full)
                    if re.search(r"PerDay|per day", full, re.I) or (ra is None and attempt >= 2):
                        raise RuntimeError("الكوتا المجانية لـ Gemini على الموديل ده خلصت (غالباً حد يومي حوالي 10 طلبات) — الانتظار مش هيفيد. اللي اتولّد اتحفظ. الحلول: اختار صوت edge-tts (مجاني من غير حد)، أو جرّب موديل تاني (gemini-2.5-flash-preview-tts)، أو كمّل بكرة. " + detail)
                    wait = (ra or 15 * (attempt + 1)) + 1
                    _cooldown(wait)
                    log(f"Gemini طلب انتظار {wait:.0f} ثانية (حد الطلبات)…")
                    continue
                await asyncio.sleep(2 * (attempt + 1))
            except Exception as e:
                last = e
                await asyncio.sleep(2 * (attempt + 1))
        if last is not None:
            raise RuntimeError(f"فشل توليد صوت المشهد {sc['id'] + 1}: {last}")
        state["done"] += 1
        log(f"مشهد {state['done']}/{state['total']}")


import array
import wave


def _read_wav(path):
    with wave.open(path, "rb") as w:
        return w.readframes(w.getnframes()), w.getframerate()


def split_audio_by_silence(pcm, rate, texts):
    a = array.array("h")
    a.frombytes(pcm[: len(pcm) // 2 * 2])
    total = len(a) / rate
    k = len(texts)
    win = max(1, int(rate * 0.02))
    rms = [(sum(x * x for x in a[i:i + win]) / win) ** 0.5 for i in range(0, len(a) - win, win)]
    if not rms:
        return [(0.0, total)] * k
    srt = sorted(rms)
    thr = max(40.0, srt[int(len(srt) * 0.95)] * 0.06)
    sil, run = [], None
    for i, v in enumerate(rms):
        if v < thr:
            run = i if run is None else run
        elif run is not None:
            if (i - run) * 0.02 >= 0.22:
                sil.append((run * 0.02, i * 0.02))
            run = None
    sil = [(s0, s1) for s0, s1 in sil if s0 > 0.3 and s1 < total - 0.3]
    weights = [len(t) + 8 for t in texts]
    wsum = float(sum(weights))
    cuts, acc, prev = [], 0.0, 0.0
    for i in range(k - 1):
        acc += weights[i]
        exp = acc / wsum * total
        best, bc = None, None
        for s0, s1 in sil:
            c = (s0 + s1) / 2
            if c <= prev + 0.4 or abs(c - exp) > 0.2 * total:
                continue
            cost = abs(c - exp) - 1.5 * (s1 - s0)
            if bc is None or cost < bc:
                best, bc = c, cost
        cut = best if best is not None else max(prev + 0.5, exp)
        cuts.append(cut)
        prev = cut
    edges = [0.0] + cuts + [total]
    return [(edges[i], edges[i + 1]) for i in range(k)]


async def gen_audio(key, model, voice, text, pace, cache_dir, pauses):
    cpath = _cache_path(cache_dir, model, voice, pace + ("|p" if pauses else ""), text) if cache_dir else None
    if cpath and os.path.exists(cpath) and os.path.getsize(cpath) > 2000:
        return _read_wav(cpath)
    last, with_lang = None, True
    for attempt in range(8):
        try:
            await _throttle()
            pcm, rate = await asyncio.to_thread(_gemini_call, key, model, voice, text, pace, with_lang, pauses)
            if len(pcm) < 2000:
                raise RuntimeError("الصوت طلع فاضي")
            if cpath:
                with open(cpath, "wb") as f:
                    f.write(_wav_bytes(pcm, rate))
            return pcm, rate
        except urllib.error.HTTPError as e:
            full = e.read().decode("utf-8", "replace")
            detail = full[:400]
            last = RuntimeError(f"Gemini HTTP {e.code}: {detail}")
            if e.code in (401, 403) or (e.code == 400 and "API key" in detail):
                raise RuntimeError(f"مفتاح Gemini مش مقبول ({e.code}) — راجع المفتاح من aistudio.google.com/apikey. {detail}")
            if e.code == 400 and with_lang and "anguage" in detail:
                with_lang = False
                continue
            if e.code == 404:
                raise RuntimeError(f"الموديل {model} مش متاح لمفتاحك: {detail}")
            if e.code == 429:
                ra = _retry_after(full)
                if re.search(r"PerDay|per day", full, re.I) or (ra is None and attempt >= 2):
                    raise RuntimeError("الكوتا المجانية لـ Gemini على الموديل ده خلصت (غالباً حد يومي) — الانتظار مش هيفيد. جرّب موديل تاني (GEMINI_TTS_MODEL) أو صوت edge-tts أو كمّل بكرة. " + detail)
                wait = (ra or 15 * (attempt + 1)) + 1
                _cooldown(wait)
                log(f"Gemini طلب انتظار {wait:.0f} ثانية (حد الطلبات)…")
                continue
            await asyncio.sleep(2 * (attempt + 1))
        except Exception as e:
            last = e
            await asyncio.sleep(2 * (attempt + 1))
    raise RuntimeError(f"فشل توليد الصوت: {last}")


async def gemini_chunk(chunk, outdir, voice, model, pace, state, results, key, cache_dir):
    texts = [t for _, t in chunk]
    if len(chunk) == 1:
        pcm, rate = await gen_audio(key, model, voice, texts[0], pace, cache_dir, False)
        parts = [(0.0, len(pcm) / 2 / rate)]
    else:
        pcm, rate = await gen_audio(key, model, voice, "\n\n".join(texts), pace, cache_dir, True)
        parts = split_audio_by_silence(pcm, rate, texts)
    for (sc, _), (t0, t1) in zip(chunk, parts):
        b0 = int(t0 * rate) * 2
        b1 = int(t1 * rate) * 2
        with open(os.path.join(outdir, f"{sc['id']}.gem.wav"), "wb") as f:
            f.write(_wav_bytes(pcm[b0:b1], rate))
        results[str(sc["id"])] = {"words": []}
        state["done"] += 1
        log(f"مشهد {state['done']}/{state['total']}")


async def main_async(args):
    if args.provider == "gemini":
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not key:
            log("مفيش مفتاح Gemini — حطه في الإعدادات أو في متغير GEMINI_API_KEY")
            return 4
        with open(args.inp, encoding="utf-8") as f:
            scenes = json.load(f)
        os.makedirs(args.outdir, exist_ok=True)
        user = arabic_speech.load_user_dict(args.root)
        sem = asyncio.Semaphore(2)
        state = {"done": 0, "total": len(scenes)}
        results = {}
        cache_dir = os.path.join(args.root, ".tts_cache")
        os.makedirs(cache_dir, exist_ok=True)
        batch_chars = int(os.environ.get("GEMINI_BATCH_CHARS", "1800"))
        if batch_chars > 0:
            chunks, cur, n = [], [], 0
            for sc in scenes:
                spoken = arabic_speech.spoken_text(arabic_speech.prepare(sc["text"], user, dialect_on=False))
                if cur and n + len(spoken) > batch_chars:
                    chunks.append(cur)
                    cur, n = [], 0
                cur.append((sc, spoken))
                n += len(spoken)
            if cur:
                chunks.append(cur)
            log(f"{len(scenes)} مشهد في {len(chunks)} ريكوست")
            for ch in chunks:
                await gemini_chunk(ch, args.outdir, args.voice, args.gemini_model, args.pace, state, results, key, cache_dir)
            with open(os.path.join(args.outdir, "result.json"), "w", encoding="utf-8") as f:
                json.dump(results, f, ensure_ascii=False)
            return 0
        await asyncio.gather(*[one_gemini(sc, args.outdir, args.voice, args.gemini_model, args.pace, sem, state, results, user, key, cache_dir) for sc in scenes])
        with open(os.path.join(args.outdir, "result.json"), "w", encoding="utf-8") as f:
            json.dump(results, f, ensure_ascii=False)
        return 0
    try:
        import edge_tts
    except Exception as e:
        log(f"مكتبة edge-tts مش متسطبة: {e}\nسطّبها بـ: pip install edge-tts")
        return 3

    with open(args.inp, encoding="utf-8") as f:
        scenes = json.load(f)
    os.makedirs(args.outdir, exist_ok=True)

    user = arabic_speech.load_user_dict(args.root) if args.fix else {}
    sem = asyncio.Semaphore(3)
    state = {"done": 0, "total": len(scenes)}
    results = {}
    await asyncio.gather(*[one(edge_tts, sc, args.outdir, args.voice, args.rate, sem, state, results, args.fix, user) for sc in scenes])

    with open(os.path.join(args.outdir, "result.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False)
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--voice", default="ar-EG-SalmaNeural")
    ap.add_argument("--rate", default="+0%")
    ap.add_argument("--provider", default="edge", choices=["edge", "gemini"])
    ap.add_argument("--gemini-model", dest="gemini_model", default="gemini-3.1-flash-tts-preview")
    ap.add_argument("--pace", default="normal", choices=["slow", "normal", "fast"])
    ap.add_argument("--tone", default="calm", choices=["calm", "excited", "hype"])
    ap.add_argument("--fix", type=int, default=1, help="1 = تحسين النطق (أرقام + عامية مصرية)")
    ap.add_argument("--root", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    args = ap.parse_args()
    global TONE
    TONE = args.tone
    try:
        code = asyncio.run(main_async(args))
    except Exception as e:
        log(str(e))
        code = 1
    sys.exit(code)


if __name__ == "__main__":
    main()
