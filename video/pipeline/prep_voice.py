"""Prepare the recorded narration parts.

Usage: python3 prep_voice.py <folder with the recordings>
Finds files named like 01.m4a / part-1.wav / 1.mp3 (any audio format ffmpeg reads),
converts each to 48 kHz mono, trims leading and trailing silence, levels it to -16 LUFS,
writes audio/vo/NN.wav and audio/parts.json {id: {duration, file}} for timing.js.
"""
import json, os, re, subprocess, sys

DIR = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1]
os.makedirs(os.path.join(DIR, 'audio', 'vo'), exist_ok=True)

found = {}
for name in sorted(os.listdir(src)):
    m = re.search(r'(\d{1,2})', name)
    if not m or name.startswith('.'):
        continue
    n = int(m.group(1))
    if 1 <= n <= 15 and n not in found:
        found[n] = os.path.join(src, name)
missing = [n for n in range(1, 16) if n not in found]
if missing:
    print('missing parts:', missing)

def run(args):
    return subprocess.run(args, capture_output=True, text=True)

parts = {}
for n, path in sorted(found.items()):
    out = os.path.join(DIR, 'audio', 'vo', f'{n:02d}.wav')
    trim = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,'
            'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse')
    tmp = out + '.tmp.wav'
    r = run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '48000',
             '-af', f'highpass=f=70,{trim}', tmp])
    if r.returncode:
        print(n, 'failed:', r.stderr.strip()); continue
    # two-pass loudness normalisation to -16 LUFS, true peak -1.5 dBTP
    r = run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'])
    js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', tmp, '-af', ln, '-ar', '48000', out])
    os.remove(tmp)
    d = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).stdout)
    parts[str(n)] = {'duration': round(d, 3), 'file': f'audio/vo/{n:02d}.wav'}
    print(f'part {n:2d}: {d:5.2f} s  (input {js["input_i"]} LUFS)')

json.dump(parts, open(os.path.join(DIR, 'audio', 'parts.json'), 'w'), indent=1)
print('total speech', round(sum(p['duration'] for p in parts.values()), 1), 's')
