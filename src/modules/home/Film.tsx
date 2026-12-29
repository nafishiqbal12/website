import { useState, type RefObject } from 'react';
import { Play } from 'lucide-react';

const FILES = `${import.meta.env.BASE_URL}film/`;

export const FILM_LENGTH = '2:33';

/** The film loads only after a click, so the page stays light. Make it again with video/README.md. */
export function Film({ videoRef }: { videoRef: RefObject<HTMLVideoElement> }) {
  const [started, setStarted] = useState(false);
  return (
    <div className="hx-film" data-started={started}>
      <video ref={videoRef} src={`${FILES}blockwavelab.mp4`} poster={`${FILES}poster.jpg`} preload="none" controls={started} playsInline onPlay={() => setStarted(true)} width="1920" height="1080">
        <track kind="captions" src={`${FILES}captions.vtt`} srcLang="en" label="English" />
      </video>
      {started ? null : (
        <button type="button" onClick={() => void videoRef.current?.play()}>
          <span><Play size={28} fill="currentColor" aria-hidden="true" /></span>
          <strong>Watch the film</strong>
          <small>{FILM_LENGTH}, with sound</small>
        </button>
      )}
    </div>
  );
}
