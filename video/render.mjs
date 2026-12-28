// node video/render.mjs still 3 9.5 ...   saves single frames
// node video/render.mjs part <from> <to> <file>   encodes the frames of one part
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import esbuild from 'esbuild';
const puppeteer = createRequire(process.env.PUPPETEER_FROM ?? import.meta.url)('puppeteer-core');
const here = path.dirname(new URL(import.meta.url).pathname), out = process.env.FILM_OUT ?? path.join(here, 'out'), FPS = 30;
fs.mkdirSync(out, { recursive: true });
const js = (await esbuild.build({ entryPoints: [path.join(here, 'film.ts')], bundle: true, write: false, format: 'iife', target: 'es2022' })).outputFiles[0].text;
const face = fs.readFileSync(path.join(here, '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).toString('base64');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: true });
const page = await browser.newPage();
page.on('pageerror', (error) => { console.error(error); process.exitCode = 1; });
await page.setContent(`<style>@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${face})}</style><canvas width=1920 height=1080></canvas>`);
await page.evaluate(() => Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 40px Archivo`))));
await page.addScriptTag({ content: js });
await page.evaluate((data) => window.setFilm(data[0], data[1]), [path.join(out, 'cues.json'), path.join(here, 'timing.json')].map((file) => JSON.parse(fs.readFileSync(file, 'utf8'))));
const shot = async (t) => Buffer.from(await page.evaluate((t) => { window.frame(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.93).slice(23); }, t), 'base64');
const [mode, ...rest] = process.argv.slice(2);
if (mode === 'poster') { await page.evaluate((t) => window.sceneFrame(t, false), Number(rest[0])); fs.writeFileSync(path.join(here, '../public/film/poster.jpg'), Buffer.from(await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.8).slice(23)), 'base64')); await browser.close(); process.exit(); }
if (mode === 'still') for (const t of rest) fs.writeFileSync(path.join(out, `still-${t}.jpg`), await shot(Number(t)));
else {
  const [from, to, file] = [Number(rest[0]), Number(rest[1]), rest[2]];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '21', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-g', '60', '-video_track_timescale', '15360', path.join(out, `${file}.tmp.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = from; i < to; i += 1) if (!ff.stdin.write(await shot(i / FPS))) await new Promise((r) => ff.stdin.once('drain', r));
  ff.stdin.end();
  if (await new Promise((r) => ff.on('close', r)) === 0) fs.renameSync(path.join(out, `${file}.tmp.mp4`), path.join(out, `${file}.mp4`)); else process.exitCode = 1;
}
await browser.close();
