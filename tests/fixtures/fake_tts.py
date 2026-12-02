import sys, json, wave, os
a = sys.argv[1:]
if a[:2] == ['-m', 'pip']: sys.exit(0)
inp = a[a.index('--in') + 1]; out = a[a.index('--outdir') + 1]
scenes = json.load(open(inp, encoding='utf-8'))
res = {}
for sc in scenes:
    n = len(sc['text'].split()); dur = max(1.5, n * 0.35)
    w = wave.open(os.path.join(out, f"{sc['id']}.gem.wav"), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000)
    w.writeframes(b'\x00\x00' * int(24000 * dur)); w.close()
    res[str(sc['id'])] = {'words': []}
json.dump(res, open(os.path.join(out, 'result.json'), 'w', encoding='utf-8'))
