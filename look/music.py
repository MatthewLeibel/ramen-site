"""The films' own music and sounds. Everything here is made from sums (numpy, scipy), so nobody else's rights are in it.
make(spec) -> (wav, a picture of the sound, what was measured). spec = film.json: bpm, long, cues: { name: [seconds, ...] }, start: the notes of the very first chord,
plan: one [chord, kind, tune] for every bar (kind: quiet, full, high, break, last; tune: a number of TUNE), shift: half tones up"""
import io
import json
import re
import subprocess
import tempfile
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 48000
rng = np.random.default_rng(20261224)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
sec = lambda s: np.arange(int(s * SR)) / SR
noise = lambda t: rng.standard_normal(len(t))


def band(x, lo=0, hi=0, order=2):
    if lo and hi: s = butter(order, [lo, min(hi, SR * .49)], "bandpass", fs=SR, output="sos")
    elif lo: s = butter(order, lo, "highpass", fs=SR, output="sos")
    else: s = butter(order, min(hi, SR * .49), "lowpass", fs=SR, output="sos")
    return sosfilt(s, x)


def loud(x, a, b):
    """how loud it is between two seconds, the way ears weigh it (ITU-R BS.1770)"""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x[:, int(a * SR):int(b * SR)]); y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y)
    return 10 * np.log10(np.sum(np.mean(y ** 2, axis=1)) + 1e-12)


def glide(f0, f1, speed, t): return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * speed)) / SR)


# ------------------------------------------------------------ the instruments
def kick():
    t = sec(.4); return np.tanh(1.9 * glide(170, 47, 34, t) * np.exp(-t * 8.5)) + band(noise(t), 2500) * np.exp(-t * 420) * .22

def clap():
    t = sec(.36); e = sum(np.where(t >= d, np.exp(-(t - d) * 190), 0) for d in (0, .011, .023)) + np.where(t >= .03, np.exp(-(t - .03) * 17), 0) * .55
    return band(noise(t), 850, 6200) * e * .8

def hat(open_=False):
    t = sec(.3 if open_ else .07); return band(noise(t), 7600) * np.exp(-t * (15 if open_ else 85))

def taiko(m=36, hard=1.0):
    t = sec(.9); return (glide(hz(m) * 1.9, hz(m), 26, t) * np.exp(-t * 5.2) + band(noise(t), 0, 900) * np.exp(-t * 34) * .7) * hard

def koto(m, long=1.5, bright=.55, bend=0.0):
    """a plucked string: a short noise runs round a loop and loses its brightness on the way"""
    f = hz(m); n = int(SR / f); t = sec(long); x = np.zeros(int(len(t) * 1.03) + 64); p = rng.uniform(-1, 1, n); p = lfilter([bright], [1, bright - 1], p); x[:n] = p; k = max(1, int(n * .17)); x[k:n + k] -= p * .85
    loss = .9965 if m < 66 else .9945; a = np.zeros(n + 2); a[0] = 1; a[n] = -loss * .5; a[n + 1] = -loss * .5; y = lfilter([1], a, x)
    ratio = f / (SR / (n + .5)); where = np.cumsum(ratio * (1 + bend * np.exp(-t * 9))); y = np.interp(where, np.arange(len(y)), y)
    y = y + band(y, 240, 620) * .5; y *= np.minimum(1, (long - t) / .06); return y / (np.max(np.abs(y)) + 1e-9)

def bell(m, long=1.6, soft=1.0):
    t = sec(long); f = hz(m); return np.sin(2 * np.pi * f * t + 1.9 * soft * np.exp(-t * 7) * np.sin(2 * np.pi * f * 3.51 * t)) * np.exp(-t * 3.6) * np.minimum(1, t * 900)

def bass(m, long):
    t = sec(long); f = hz(m); p = 2 * np.pi * f * t; saw = 2 * ((f * 2 * t) % 1) - 1      # the upper half is for phones, whose speakers know nothing below 200
    y = np.sin(p) * .62 + band(np.tanh(2.6 * np.sin(p + .3 * np.sin(p * 2))), 0, 900) * .5 + band(saw, 150, 1500) * .34 * (.35 + .65 * np.exp(-t * 11))
    return y * np.minimum(1, t * 260) * np.minimum(1, (long - t) / .03) * (.72 + .28 * np.exp(-t * 9))

def pad(notes, long, hi):
    t = sec(long); L, R = np.zeros(len(t)), np.zeros(len(t))
    for m in notes:
        for k, d in enumerate((-.11, -.05, 0, .06, .1)):
            f = hz(m + d); w = 2 * ((f * t + rng.random()) % 1) - 1; g = .5 + .42 * (k - 2) / 2; L += w * (1 - g); R += w * g
    e = np.minimum(1, t / .05) * np.minimum(1, (long - t) / .12); return np.stack([band(L, 170, hi) * e, band(R, 170, hi) * e]) / (len(notes) * 2.4)

def whoosh(long=.62, up=True):
    t = sec(long); y = 0
    for k, f in enumerate((380, 760, 1500, 2900, 5200)):
        at = long * (.3 + .11 * k if up else .74 - .11 * k); y = y + band(noise(t), f * .62, f * 1.6) * np.exp(-(((t - at) / (long * .17)) ** 2)) * (1 - k * .11)
    pan = t / long; return np.stack([y * np.cos(pan * np.pi / 2), y * np.sin(pan * np.pi / 2)]) * 1.1

def riser(long):
    t = sec(long); k = t / long; y = sum(band(noise(t), f, f * 2.1) * np.clip(1 - np.abs(k - c) * 3.1, 0, 1) for f, c in ((500, .15), (1100, .4), (2400, .65), (5000, .92))); return y * k ** 1.7 + glide(130, 620, -1.0 / long * .9, t) * k ** 2 * .16


# ------------------------------------------------------------ what is heard when something happens in the picture
def tap():
    t = sec(.09); return glide(1750, 620, 120, t) * np.exp(-t * 85) * .8 + band(noise(t), 1800, 7000) * np.exp(-t * 420) * .8

def right():
    y = np.zeros(int(1.1 * SR)); a, b = bell(83, .8, .5), bell(88, .95, .5); y[:len(a)] += a * .7; k = int(.075 * SR); y[k:k + len(b)] += b; return y

def no():
    y = np.zeros(int(.42 * SR))
    for at, f in ((0, 156), (.15, 117)):
        t = sec(.2); k = int(at * SR); y[k:k + len(t)] += band(np.sign(np.sin(2 * np.pi * f * t)), 0, 1500) * np.exp(-t * 9) * np.minimum(1, (.2 - t) / .02)
    return y

def key(n):
    t = sec(.06); return band(noise(t), 2100 + 260 * (n % 5), 7600) * np.exp(-t * 330) + np.sin(2 * np.pi * (215 + 17 * (n % 4)) * t) * np.exp(-t * 115) * .55

def land(n):
    t = sec(.3); return glide(250, 118, 45, t) * np.exp(-t * 21) + band(noise(t), 300, 2300) * np.exp(-t * 70) * .7

def plop(n):
    t = sec(.26); return glide(250 + 22 * (n % 5), 860 + 60 * (n % 5), 15, t) * np.exp(-t * 19) * np.minimum(1, t * 500) + glide(170, 70, 40, t) * np.exp(-t * 22) * .9 + band(noise(t), 900, 5200) * np.exp(-t * 34) * .16

def pop(n):
    t = sec(.14); return glide(390 + 60 * (n % 6), 1080 + 110 * (n % 6), 26, t) * np.exp(-t * 24) * np.minimum(1, t * 700)

def boom(n):
    t = sec(1.6); y = glide(95, 41, 14, t) * np.exp(-t * 6) * .8 + band(noise(t), 0, 500) * np.exp(-t * 8) * .8; c = np.zeros(len(t))
    for at in rng.uniform(.12, 1.0, 46): c[int(at * SR)] += rng.uniform(.3, 1) * np.exp(-at * 1.7)
    b = sec(.03); return y + fftconvolve(c, band(noise(b), 3000) * np.exp(-b * 190))[:len(t)] * .5

def hit(n):
    t = sec(2.4); return glide(150, 37, 7, t) * np.exp(-t * 3.4) * .95 + band(noise(t), 3600) * np.exp(-t * 3.0) * .34 + band(noise(t), 200, 1800) * np.exp(-t * 15) * .6


# ------------------------------------------------------------ the tune
A = {"Am": (33, [57, 60, 64, 67]), "F": (29, [57, 60, 64, 65]), "G": (31, [55, 59, 62, 64]), "C": (36, [55, 60, 64, 67])}
TUNE = {
    2: [(0, 69), (.5, 72), (.75, 76), (1.5, 74), (2, 72), (2.75, 69), (3, 72), (3.5, 74)], 3: [(0, 71), (.5, 74), (.75, 79), (1.5, 76), (2, 74), (2.75, 71), (3, 74), (3.5, 76)],
    4: [(0, 76), (.5, 79), (.75, 81), (1.5, 79), (2, 76), (2.75, 74), (3, 76), (3.5, 79)], 5: [(0, 81), (.5, 79), (.75, 76), (1.5, 72), (2, 74), (2.75, 72), (3, 69), (3.5, 72)],
    6: [(0, 76), (.5, 79), (.75, 84), (1.5, 81), (2, 79), (2.75, 76), (3, 74), (3.5, 76)], 7: [(0, 74), (.5, 76), (.75, 79), (1.5, 83), (2, 81), (2.75, 79), (3, 76), (3.5, 74)],
    8: [(0, 72), (.5, 76), (.75, 81), (1.5, 79), (2, 81), (2.5, 84), (3, 81), (3.5, 79)], 9: [(0, 79), (2, 83), (3, 74), (3.25, 76), (3.5, 79), (3.75, 83)],
    10: [(0, 84), (.5, 79), (.75, 76), (1.5, 79), (2, 81), (2.75, 79), (3, 76), (3.5, 79)], 11: [(0, 84), (.75, 86), (1.5, 88), (2, 84), (2.5, 79), (3, 84)],
}
# "Auld Lang Syne", an old Scottish song (nobody's any more): the verse in 20 to 27 with its last note in 30 or 28, the first line of the chorus in 29. For the turn of the year
TUNE |= {20: [(3, 67)], 21: [(0, 72), (1.5, 72), (2, 72), (3, 76)], 22: [(0, 74), (1.5, 72), (2, 74), (3, 76)], 23: [(0, 72), (1.5, 72), (2, 76), (3, 79)], 24: [(0, 81), (2, 84), (3, 81)], 25: [(0, 79), (1.5, 76), (2, 76), (3, 72)],
         26: [(0, 74), (1.5, 72), (2, 74), (3, 76)], 27: [(0, 72), (1.5, 69), (2, 69), (3, 67)], 28: [(0, 72), (.75, 76), (1.5, 79), (2, 84), (3, 81)], 29: [(0, 79), (1.5, 76), (2, 76), (3, 72)], 30: [(0, 72)]}
PLAN = [["Am", "quiet"], ["Am", "quiet"], ["F", "full", 2], ["G", "full", 3], ["Am", "full", 4], ["F", "full", 5], ["C", "full", 6], ["G", "full", 7], ["F", "full", 8], ["G", "break", 9], ["C", "high", 10], ["C", "last", 11]]


def make(spec):
    long, beat, cues = spec["long"], 60 / spec["bpm"], spec.get("cues", {}); N = int((long + .02) * SR); bar = 4 * beat
    bus = {k: np.zeros((2, N)) for k in ("drum", "low", "pad", "string", "fx", "room")}

    def put(to, at, y, g=1.0, pan=0.0, room=0.0):
        y = np.stack([y, y]) if y.ndim == 1 else y; k = int(round(at * SR)); y = y[:, max(0, -k):]; k = max(0, k); n = min(y.shape[1], N - k)
        if n <= 0: return
        z = y[:, :n] * g * np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]]); bus[to][:, k:k + n] += z
        if room: bus["room"][:, k:k + n] += z * room

    plan, up_by, kicks = spec.get("plan") or PLAN, spec.get("shift", 0), []; kinds = [x[1] for x in plan]; first = kinds.index("full") if "full" in kinds else 0; peak = kinds.index("high") if "high" in kinds else None
    for b, step in enumerate(plan):
        name, kind, tune = step[0], step[1], step[2] if len(step) > 2 else None; at = b * bar; root, notes = A[name][0] + up_by, [m + up_by for m in A[name][1]]; full, high = kind in ("full", "high", "last"), kind in ("high", "last")
        if at >= long: break
        # the chord, dull while nothing can be found, open as soon as the bowl is up
        if full: [put("pad", at + d * beat, pad(notes, l * beat, 2600 if high else 1900), .5, room=.25) for d, l in ((0, 1.45), (1.5, 1.45), (3, .95))]
        else: put("pad", at, pad(notes, bar, 520 if kind == "quiet" else 1500), .62 if kind == "quiet" else .5, room=.3)
        # bass
        if full:
            for d, l, up in ((0, .7, 0), (.75, .7, 0), (1.5, .45, 12), (2, .7, 0), (2.75, .7, 0), (3.5, .45, 7 if name != "G" else 12)): put("low", at + d * beat, bass(root + up, l * beat), .62)
        elif kind == "break": put("low", at, bass(root, 1.9 * beat), .6); put("low", at + 2 * beat, bass(root, 1.6 * beat), .6)
        else: put("low", at, bass(root, 3.6 * beat), .34)
        # drums
        if full:
            last = kind == "last"
            for d in range(3 if last else 4):
                put("drum", at + d * beat, kick(), .95); kicks.append(at + d * beat)
                if d % 2: put("drum", at + d * beat, clap(), .5, room=.16)
                put("drum", at + (d + .5) * beat, hat(True), .2, .15)
                for s in (0, .25, .75): put("drum", at + (d + s) * beat, hat(), .13 if s else .09, -.2 if s == .25 else .2)
            if b % 2 and not last: [put("drum", at + (3 + s) * beat, taiko(41 - int(s * 8), .8), .5, .3 - s, room=.2) for s in (.5, .75)]
        elif kind == "quiet":
            for d in range(8): put("drum", at + d * beat / 2, hat(), .1 if d % 2 else .06, .25 if d % 2 else -.25)
            for d in ((0, 1.5, 2) if b % 2 == 0 else (0, 1)): put("drum", at + d * beat, band(kick(), 0, 260), .75); kicks.append(at + d * beat)
        else:
            for d in (0, 2): put("drum", at + d * beat, taiko(33, 1), .9, room=.3); kicks.append(at + d * beat)
            for s in range(8): put("drum", at + (3 + s / 8) * beat, clap(), .1 + .05 * s, (s % 2 - .5) * .5)
        # the strings sing
        for d, m in [(d, m + up_by) for d, m in TUNE.get(tune, [])]:
            put("string", at + d * beat, koto(m, 1.5, .6, .004 if d % 1 == 0 else 0), .5 if d in (0, 2) else .38, .22 * np.sin(m + d * 3), room=.34)
            if high: put("string", at + d * beat, bell(m + 12, 1.1, .5), .09, -.3, room=.3)
            put("string", at + (d + .75) * beat, koto(m, .8, .3), .1, -.45 if int(d * 4) % 2 else .45, room=.2)      # its echo
            if d == 0: put("string", at, koto(m - 12, 1.6, .45), .26, -.15, room=.2)
    if kinds[0] == "quiet":      # the first thing one hears
        for i, m in enumerate(spec.get("start") or (45, 52, 57, 60, 64, 69)): put("string", i * .028, koto(m + up_by, 2.4, .7), .42, (i - 2.5) * .12, room=.5)
        for d, m in () if spec.get("start") else ((1.5, 64), (1.75, 62), (2.5, 60), (3.25, 57)): put("string", d * beat, koto(m + up_by, 1.4, .4), .3, .2, room=.5)
    if first: put("fx", first * bar - 1.0, riser(1.0), .34, room=.1)
    if peak:
        for i, m in enumerate((48, 55, 60, 64, 67, 72, 76, 79, 84)): put("string", peak * bar + i * .03, koto(m + up_by, 2.6, .65), .26, (i - 4) * .1, room=.4)
        if kinds[peak - 1] == "break": put("fx", peak * bar - 1.0, riser(1.0), .26, room=.1)
    if kinds[-1] == "last": [put("string", long - .5 + i * .02, koto(m + up_by, .5, .6), .3, (i - 2) * .15, room=.3) for i, m in enumerate((60, 67, 72, 76, 84))]

    # what happens in the picture
    SAY = {"tap": (lambda i: tap(), .5, .1), "right": (lambda i: right(), .2, .4), "land": (land, .5, .16), "pop": (pop, .3, .2), "plop": (plop, .5, .22), "whoosh": (lambda i: whoosh(), .34, .1), "key": (key, .36, .08), "no": (lambda i: no(), .34, .12), "hit": (hit, .55, .22), "boom": (boom, .34, .5)}
    for name, times in cues.items():
        f, g, room = SAY[name]
        for i, at in enumerate(times):
            y = f(i); lead = .31 if name == "whoosh" else 0
            put("fx", at - lead, y, g, .4 * np.sin(i * 2.3) if name in ("land", "pop", "plop", "boom", "key") else 0, room)

    # the room, the breathing with the kick, the glue
    t = sec(1.9); tail = np.stack([band(noise(t), 260, 7200) * np.exp(-t * 3.4) for _ in range(2)]); tail[:, :int(.012 * SR)] = 0; tail /= np.sqrt(np.sum(tail ** 2, axis=1, keepdims=True))
    room = np.stack([fftconvolve(bus["room"][k], tail[k])[:N] for k in range(2)])
    duck = np.ones(N)
    for at in kicks:
        k = int(at * SR); u = sec(.3); n = min(len(u), N - k)
        if n > 0: duck[k:k + n] = np.minimum(duck[k:k + n], 1 - .62 * np.exp(-u[:n] * 13))
    bus["low"] *= duck; bus["pad"] *= duck; bus["string"] *= .8 + .2 * duck; bus["room"] = room; a, b = first * bar, long
    LEVEL = {"string": 0, "drum": -2.2, "low": -5.5, "pad": -7.5, "fx": -6.5, "room": -8, **spec.get("level", {})}      # against the strings, which carry the tune
    mix = sum(bus[k] * 10 ** ((v - loud(bus[k], a, b)) / 20) for k, v in LEVEL.items())
    mix = np.stack([band(m, 28) for m in mix]); mix /= np.percentile(np.abs(mix), 99.7) + 1e-9; mix = np.tanh(mix * .92) / np.tanh(1.35)
    fade = np.ones(N); n = int(.12 * SR); fade[-n:] = np.linspace(1, 0, n) ** 1.4; mix = np.clip(mix * fade, -1, 1) * .89
    mix *= min(10 ** ((-14 - loud(mix, 0, long)) / 20), .84 / np.abs(mix).max())      # as loud as TikTok, YouTube and Instagram play things (-14)
    buf = io.BytesIO(); w = wave.open(buf, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes()); w.close(); wav = buf.getvalue()
    return wav, look(mix, long, beat), measure(wav, mix)


def measure(wav, mix):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        f.write(wav); f.flush(); r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f.name, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    find = lambda p: (re.findall(p, r) or ["?"])[-1]; n = mix.shape[1]
    share = lambda lo, hi: (lambda F, q: float(F[(q >= lo) & (q < hi)].sum() / F.sum()))(np.abs(np.fft.rfft(mix.mean(0))) ** 2, np.fft.rfftfreq(n, 1 / SR))
    return json.dumps({"loudness LUFS": find(r"I:\s+(-?[\d.]+) LUFS"), "range LU": find(r"LRA:\s+(-?[\d.]+) LU"), "true peak dB": find(r"Peak:\s+(-?[\d.]+) dBFS"), "samples at the edge": int((np.abs(mix) > .999).sum()), "left and right alike": round(float(np.corrcoef(mix[0], mix[1])[0, 1]), 2),
        "share of the sound": {"below 120 Hz": round(share(20, 120), 2), "120 to 500": round(share(120, 500), 2), "500 to 2000": round(share(500, 2000), 2), "2000 to 6000": round(share(2000, 6000), 3), "above 6000": round(share(6000, 20000), 3)},
        "per octave from 31 Hz": [round(10 * np.log10(share(f / 1.414, f * 1.414) + 1e-9), 1) for f in (31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 15000)],
        "loud per second": [round(float(20 * np.log10(np.sqrt(np.mean(mix[:, i * SR:(i + 1) * SR] ** 2)) + 1e-9)), 1) for i in range(n // SR)]})


def look(mix, long, beat):
    """the wave on top, the pitches below (low at the bottom), a line at every bar"""
    from PIL import Image, ImageDraw
    W, H = 1500, 420; x = mix.mean(0); step = max(1, len(x) // W); win = np.hanning(4096); cols = []
    for i in range(W): s = x[i * step:i * step + 4096]; s = np.pad(s, (0, 4096 - len(s))); cols.append(np.abs(np.fft.rfft(s * win)))
    S = np.array(cols).T; rows = np.geomspace(40, 16000, H)[::-1]; idx = np.clip((rows / (SR / 4096)).astype(int), 0, S.shape[0] - 1); D = np.clip((20 * np.log10(S[idx] + 1e-6) + 40) / 90, 0, 1)
    im = Image.new("RGB", (W, H + 160), (7, 10, 23)); rgb = np.stack([D ** .8 * 255, D ** 1.6 * 200, D ** 2.4 * 120 + (1 - D) * D * 160], -1).clip(0, 255).astype("uint8"); im.paste(Image.fromarray(rgb), (0, 160)); d = ImageDraw.Draw(im)
    for i in range(W): s = x[i * step:(i + 1) * step]; d.line([(i, 80 - float(s.max()) * 76), (i, 80 - float(s.min()) * 76)], fill=(242, 154, 67))
    for k in range(int(long / (beat * 4)) + 1): X = k * beat * 4 / long * W; d.line([(X, 0), (X, H + 160)], fill=(120, 130, 170)); d.text((X + 4, 4), f"{k * beat * 4:g} s", fill=(255, 243, 226))
    b = io.BytesIO(); im.save(b, "JPEG", quality=86); return b.getvalue()
