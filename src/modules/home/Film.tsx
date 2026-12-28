import { useRef, useState } from 'react';
import { Play } from 'lucide-react';

const FILES = `${import.meta.env.BASE_URL}film/`;

/** The film loads only after a click, so the page stays light. Make it again with video/README.md. */
export function Film() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const play = () => {
    setStarted(true);
    void videoRef.current?.play();
  };
  return (
    <div className="hx-film" data-started={started}>
      <video ref={videoRef} src={`${FILES}blockwavelab.mp4`} poster={`${FILES}poster.jpg`} preload="none" controls={started} playsInline width="1920" height="1080">
        <track kind="captions" src={`${FILES}captions.vtt`} srcLang="en" label="English" />
      </video>
      {started ? null : (
        <button type="button" onClick={play}>
          <span><Play size={28} fill="currentColor" aria-hidden="true" /></span>
          <strong>Watch the film</strong>
          <small>2:33, with sound</small>
        </button>
      )}
    </div>
  );
}
