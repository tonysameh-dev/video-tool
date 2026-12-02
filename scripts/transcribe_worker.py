import argparse
import json
import os
import sys
import time

def log(msg):
    sys.stderr.write(f"[transcribe] {msg}\n")
    sys.stderr.flush()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default=os.environ.get("WHISPER_MODEL", "small"))
    ap.add_argument("--lang", default=os.environ.get("WHISPER_LANG", "ar"))
    ap.add_argument("--threads", type=int, default=0)
    args = ap.parse_args()

    try:
        from faster_whisper import WhisperModel
    except Exception as e:
        log(f"مكتبة faster-whisper مش موجودة: {e}")
        sys.exit(3)

    try:
        import av

        major = int(str(getattr(av, "__version__", "0")).split(".")[0] or 0)
        if major >= 19:
            _orig_open = av.open

            def _patched_open(*a, **kw):
                kw.pop("metadata_errors", None)
                kw.pop("metadata_encoding", None)
                return _orig_open(*a, **kw)

            av.open = _patched_open
            log(f"av=={av.__version__}: تمت إزالة metadata_errors/metadata_encoding تلقائيًا للتوافق")
    except Exception as e:
        log(f"تحذير: تعذر فحص/تصحيح نسخة av: {e}")

    cpu = os.cpu_count() or 4
    threads = args.threads or max(1, min(8, cpu - 1))
    log(f"تحميل الموديل {args.model} على {threads} threads")

    t0 = time.time()
    model = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=threads)
    log(f"الموديل اتحمّل في {time.time() - t0:.1f} ثانية")

    segments, info = model.transcribe(
        args.audio,
        language=args.lang,
        beam_size=5,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 350},
        word_timestamps=True,
        condition_on_previous_text=False,
    )
    log(f"اللغة المتوقعة: {info.language} (ثقة {info.language_probability:.2f})")

    words, text = [], []
    last_end = 0.0
    for seg in segments:
        for w in (seg.words or []):
            t = (w.word or "").strip()
            if not t:
                continue
            start = max(0.0, float(w.start))
            end = max(start + 0.05, float(w.end))
            last_end = end
            words.append({"text": t, "start": round(start, 3), "end": round(end, 3)})
        if seg.text.strip():
            text.append(seg.text.strip())
        log(f"مقطع @{seg.start:.1f}s → {len(words)} كلمة")

    out = {
        "words": words,
        "text": " ".join(text),
        "language": info.language,
        "model": args.model,
        "duration": round(last_end, 3),
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    log(f"خلص: {len(words)} كلمة في {time.time() - t0:.1f} ثانية")

if __name__ == "__main__":
    main()
