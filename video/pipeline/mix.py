"""Mix narration and music to the timeline and mux with the rendered video.

Usage: python3 mix.py <video.mp4> <out.mp4>
Reads timeline.json (part start times) and audio/parts.json (if present).
Music is ducked by DUCK dB while a part is spoken (ramped), louder in the gaps, intro and closing.
Final loudness -16 LUFS integrated, true peak below -1.5 dBTP.
"""
import json, os, subprocess, sys, wave
import numpy as np

DIR = os.path.dirname(os.path.abspath(__file__))
SR = 48000
DUCK = 10.0       # dB the music drops under the voice (about 17 dB below the speech)
MUSIC_LUFS = -23  # music level where there is no voice (before the final loudness pass)
video, out = sys.argv[1], sys.argv[2]
tl = json.load(open(os.path.join(DIR, 'timeline.json')))
dur = tl['duration']
N = int(SR * dur)

def read_wav(p):
    w = wave.open(p)
    x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    return x.reshape(-1, w.getnchannels()), w.getframerate()

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    line = [l for l in r.stderr.splitlines() if l.strip().startswith('I:')][-1]
    return float(line.split()[1])

def write_wav(p, st):
    with wave.open(p, 'wb') as w:
        w.setnchannels(st.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())

# music, regenerated to the exact length
mus_path = os.path.join(DIR, 'audio', 'music-raw.wav')
subprocess.run(['python3', os.path.join(DIR, 'music.py'), f'{dur:.3f}', mus_path], check=True)
gain = 10 ** ((MUSIC_LUFS - lufs(mus_path)) / 20)
music, _ = read_wav(mus_path)
music = music[:N] * gain
if len(music) < N:
    music = np.vstack([music, np.zeros((N - len(music), 2))])

# voice track and duck envelope
voice = np.zeros(N)
duck = np.zeros(N)
t = np.arange(N) / SR
for P in tl['parts']:
    if P.get('file'):
        v, sr = read_wav(os.path.join(DIR, P['file']))
        v = v.mean(1)
        i0 = int(P['start'] * SR); i1 = min(N, i0 + len(v))
        voice[i0:i1] += v[: i1 - i0]
    # envelope: 0 -> 1 over 0.35 s before the part, 1 -> 0 over 0.6 s after it
    a = np.clip((t - (P['start'] - 0.35)) / 0.35, 0, 1)
    r = np.clip(1 - (t - P['end']) / 0.6, 0, 1)
    duck = np.maximum(duck, np.minimum(a, r))
has_voice = any(P.get('file') for P in tl['parts'])
if not has_voice:
    duck[:] = 0  # music-only preview: no ducking
mgain = 10 ** (-DUCK * duck / 20)
mix = music * mgain[:, None] + voice[:, None]

tmp = os.path.join(DIR, 'audio', 'mix-pre.wav')
write_wav(tmp, mix)
final = os.path.join(DIR, 'audio', 'mix.wav')
if not has_voice:
    # preview: keep the music at its quiet bed level instead of raising it to speech loudness
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', video, '-i', tmp, '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    print('wrote', out, '(music only)'); sys.exit(0)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
      f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', tmp, '-af', ln, '-ar', str(SR), final], check=True)
subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', video, '-i', final, '-map', '0:v', '-map', '1:a',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
print('wrote', out)
