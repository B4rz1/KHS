"""Original ambient music bed for the KHS video (numpy only, no samples, no third-party audio).

Usage: python3 music.py <seconds> <out.wav>
Soft pad chords (D major colour), a low sine bass, a sparse bell arpeggio and an FFT reverb.
"""
import sys, wave
import numpy as np

SR = 48000
dur = float(sys.argv[1]); out = sys.argv[2]
N = int(SR * (dur + 0.5))
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)

# 72 bpm, two bars of 4/4 per chord
BEAT = 60 / 72
CH = 8 * BEAT
# Dmaj9 - Bm9 - Gmaj9 - Asus2/E ; voiced in a calm mid register
CHORDS = [
    [50, 57, 62, 66, 69, 76],   # D A D F# A E
    [47, 54, 61, 62, 66, 73],   # B F# C# D F# C#
    [43, 50, 57, 59, 62, 69],   # G D A B D A
    [45, 52, 57, 59, 64, 71],   # A E A B E B
]

def env(start, length, attack, release):
    e = np.zeros(N)
    i0 = int(start * SR); i1 = min(N, int((start + length + release) * SR))
    if i0 >= N: return e
    tt = (np.arange(i0, i1) / SR) - start
    a = np.clip(tt / attack, 0, 1)
    r = np.clip(1 - (tt - length) / release, 0, 1)
    e[i0:i1] = np.sin(0.5 * np.pi * a) * np.sin(0.5 * np.pi * r)
    return e

L = np.zeros(N); R = np.zeros(N)

# --- pad: additive, soft harmonics, two detuned voices panned left and right
k = 0
start = 0.0
while start < dur + CH:
    notes = CHORDS[k % len(CHORDS)]
    e = env(start, CH, 2.8, 3.2)
    idx = e > 0
    for j, m in enumerate(notes):
        f = hz(m)
        amp = 0.05 if j else 0.035
        for side, det in ((L, -4), (R, 4)):
            ff = f * 2 ** (det / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            tone = np.zeros(idx.sum())
            ti = t[idx]
            for h in range(1, 6):
                tone += np.sin(2 * np.pi * ff * h * ti + ph * h) / h ** 2.2
            # slow shimmer
            tone *= 0.85 + 0.15 * np.sin(2 * np.pi * (0.11 + 0.02 * j) * ti + j)
            side[idx] += amp * e[idx] * tone
    # bass: root an octave down, pure sine
    root = hz(notes[0] - 12)
    eb = env(start, CH, 1.5, 2.5)
    ib = eb > 0
    b = 0.035 * eb[ib] * np.sin(2 * np.pi * root * t[ib])
    L[ib] += b; R[ib] += b
    start += CH; k += 1

# --- bell arpeggio: sparse, quiet, enters after the opening and rests at the end
ARP = [2, 4, 3, 5, 1, 4, 3, 5]
bt = 4 * CH * 0.25  # start after ~6.7 s
step = BEAT
i = 0
while bt < dur - 6:
    ci = int(bt // CH) % len(CHORDS)
    notes = CHORDS[ci]
    m = notes[ARP[i % len(ARP)]] + 12
    if (i % 8) not in (6, 7):  # leave small gaps
        f = hz(m)
        i0 = int(bt * SR); i1 = min(N, i0 + int(2.4 * SR))
        tt = np.arange(i1 - i0) / SR
        bell = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 3)
                + 0.08 * np.sin(2 * np.pi * 3.01 * f * tt) * np.exp(-tt * 5))
        bell *= np.exp(-tt * 1.6) * np.clip(tt / 0.008, 0, 1) * 0.03
        pan = 0.5 + 0.3 * np.sin(i * 0.9)
        L[i0:i1] += bell * (1 - pan) * 1.4; R[i0:i1] += bell * pan * 1.4
    bt += step; i += 1

# --- reverb: exponentially decaying stereo noise, FFT convolution
def reverb(x, seed):
    n_ir = int(2.8 * SR)
    g = np.random.default_rng(seed)
    tt = np.arange(n_ir) / SR
    ir = g.standard_normal(n_ir) * np.exp(-tt * 2.6)
    ir[: int(0.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    n = 1 << int(np.ceil(np.log2(len(x) + n_ir)))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return y

L = 0.72 * L + 0.42 * reverb(L, 1)
R = 0.72 * R + 0.42 * reverb(R, 2)

# gentle high-frequency roll-off (one-pole in the frequency domain)
def soften(x):
    n = 1 << int(np.ceil(np.log2(len(x))))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / np.sqrt(1 + (f / 5000) ** 2)
    X[f < 35] = 0
    return np.fft.irfft(X, n)[: len(x)]

L = soften(L); R = soften(R)

# fades
fade_in = np.clip(t / 2.5, 0, 1)
fade_out = np.clip((dur - t) / 3.5, 0, 1)
L *= fade_in * fade_out; R *= fade_in * fade_out

st = np.stack([L, R], 1)
st /= np.abs(st).max() / 0.5
pcm = (st * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(out, f'{dur:.1f}s')
