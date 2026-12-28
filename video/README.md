# The BlockWaveLab film

The film on the home page is made by code. The voice is an AI voice (Kokoro, Apache 2.0). The music and effects are made in `sound.py`.

1. `voice.py` reads the text and writes `out/voice.wav` and `out/cues.json`. Change the text here. It needs `pip install kokoro-onnx soundfile` and the two model files from the kokoro-onnx releases page in the folder that `KOKORO` names.
   The voice reads at a calm speed, about 14 letters a second. The scenes follow `timing.json`, so a new voice speed needs no change in `film.ts`.
2. `sound.py` writes `out/mix.wav`.
3. `node video/render.mjs still 5 20` saves single frames, and `node video/render.mjs part 0 4594 film` renders all of them. It needs `puppeteer-core`, Chrome and ffmpeg.
4. Join the picture and the sound with ffmpeg. The file in `public/film` must stay below 25 MB, the limit of Cloudflare Pages.
5. `web.py` writes the captions, and `node video/render.mjs poster 11.3` makes the first picture.

Prices, the website address and the services are written in `film.ts` and `voice.py`. Make the film again when they change.
