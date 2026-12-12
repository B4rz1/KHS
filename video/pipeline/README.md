# KHS presentation video: pipeline

Scripts that make the government presentation video from the real app, running locally with demo data.
No video, audio or screen recordings are kept in git (see `.gitignore`).

## Steps

1. Build and seed the app (see the repo README), then start it: `./up.sh`
2. Copy the logos and fonts into `assets/`: `./setup-assets.sh`
3. Record the real screens in Chrome with Playwright: `node record.js` (writes `rec/<scene>/`)
4. Prepare the narration recordings 01–15: `python3 prep_voice.py <folder>`
   (trims silence, levels each part to -16 LUFS, writes `audio/parts.json`)
5. Time every scene to the narration: `node timing.js` (writes `timeline.json`; without recordings it estimates)
6. Render: `node render.js video out/video.mp4` (all text is drawn in the browser, so Sorani joins correctly)
7. Mix narration and music and mux: `python3 mix.py out/video.mp4 out/KHS.mp4`
8. Subtitles file: `node srt.js out/KHS.srt`

Checks: `node render.js stills <dir> <t1,t2,...>` renders still frames; `frameat.py` exports a recording frame.

## Files

- `content.json`: narration parts, captions source, scene text, cue phrases, zooms
- `record.js`: the screen recordings (demo patient KH-100234, demo staff accounts). It expects that demo patient
  to be named Bawar Luqman, which is a local-only change to the demo data and is not committed.
- `stage.html`: the 1920x1080 compositor (HTML/CSS), `render.js` screenshots it frame by frame into ffmpeg
- `music.py`: original ambient music bed generated with numpy (no samples)

The script itself is in `../SCRIPT.md`.
