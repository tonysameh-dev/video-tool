# video-tool

A script-to-video tool for short educational and medical videos in Arabic. You paste a script, it makes the voice-over, times the captions to the spoken words, picks visuals and animations for each scene, and renders the video.

## What it does

- Arabic text-to-speech with word-level caption timing
- Animated scene types (typography, counters, charts, myth-vs-fact, and more)
- Camera motion, color grades, transitions and sound effects
- Optional "smart director" that reads the script and picks scene types and visuals
- Output sizes for YouTube, 4K, Shorts/Reels and square
- Web UI in `public/ui` for writing the script, reviewing scenes and rendering

## Stack

- Node.js and Express server (`server.js`, `director.js`)
- React and [Remotion](https://www.remotion.dev/) for the video compositions (`src/`)
- Python workers for speech and transcription (`scripts/`): edge-tts, faster-whisper

## Run it

You need Node.js 18+, Python 3.9+ and FFmpeg.

```bash
npm install     # also creates a Python venv and installs requirements
npm start       # open http://localhost:3400
```

Useful commands:

```bash
npm run studio         # Remotion studio
npm run test:visuals   # unit tests
npm run test:flow      # server flow test
```

## Keys

The tool works without any key. These are optional and are never stored in the repo:

- `GROQ_API_KEY` (or paste it in the UI): turns on the smart director. Optional `GROQ_MODEL`.
- `GEMINI_API_KEY` (or paste it in the UI): Gemini text-to-speech instead of the default voice.

Other settings: `PORT`, `FFMPEG_PATH`, `REMOTION_BROWSER_EXECUTABLE`, `WHISPER_MODEL`.

## Notes

- The director guide is in Arabic: `README-DIRECTOR-AR.md`.
- Demo videos are not included. The sound effects in `public/sfx` are small sample files.

Built by Tony Sameh.
