import json, sys, os, shutil
d, t, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
idx = json.load(open(os.path.join(d, 'index.json')))
best = idx['frames'][0]
for f in idx['frames']:
    if f['t'] <= t: best = f
shutil.copy(os.path.join(d, best['file']), out); print(out, best)
