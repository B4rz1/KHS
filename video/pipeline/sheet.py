# Contact sheet of a recording: the frame shown just before each mark and ~1.5 s after it.
import json, subprocess, sys, os
d = sys.argv[1]; out = sys.argv[2]
idx = json.load(open(os.path.join(d, 'index.json')))
fr = idx['frames']
def at(t):
    best = fr[0]
    for f in fr:
        if f['t'] <= t: best = f
    return os.path.join(d, best['file'])
ts = []
for m in idx['marks']:
    ts += [m['t'] + 1.5] if m['name'] != 'end' else [m['t'] - 0.05]
files = [at(t) for t in ts]
w = 300 if idx['device'] == 'phone' else 420
args = ['ffmpeg', '-loglevel', 'error', '-y']
for f in files: args += ['-i', f]
fc = ''.join(f'[{i}]scale={w}:-1[s{i}];' for i in range(len(files))) + ''.join(f'[s{i}]' for i in range(len(files))) + f'hstack={len(files)}'
subprocess.run(args + ['-filter_complex', fc, out], check=True)
print(out, [m['name'] for m in idx['marks']])
