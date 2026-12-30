import { useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

function clock(t: number) {
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}

export function Player() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(224.05);
  async function toggle() {
    const el = audio.current!;
    if (!el.paused) {
      el.pause();
      return;
    }
    if (failed) {
      el.load();
      setFailed(false);
    }
    try {
      await el.play();
    } catch (err) {
      if ((err as Error).name !== "AbortError") setFailed(true);
    }
  }
  return (
    <div
      role="group"
      aria-label="Music player"
      className={"player" + (playing ? " playing" : "")}
    >
      <audio
        ref={audio}
        src="./amour.mp3"
        preload="metadata"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
        onDurationChange={({ currentTarget: el }) => {
          if (Number.isFinite(el.duration) && el.duration > 0)
            setDuration(el.duration);
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
      <span className="record" aria-hidden="true" />
      <div className="track">
        <div className="trackname">
          Amour Plastique <small>Videoclub</small>
        </div>
        <div className="timeline">
          <span>{clock(time)}</span>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={time}
            aria-label="Seek in Amour Plastique"
            aria-valuetext={clock(time) + " of " + clock(duration)}
            style={{
              background:
                "linear-gradient(to right,var(--gold) " +
                (time / duration) * 100 +
                "%,#ffffff42 0) center/100% 2px no-repeat",
            }}
            onChange={(e) => {
              const t = e.target.valueAsNumber;
              audio.current!.currentTime = t;
              setTime(t);
            }}
          />
          <span>{clock(duration)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={
          failed ? "Retry audio" : playing ? "Pause music" : "Play music"
        }
      >
        {failed ? (
          <RotateCcw size={17} />
        ) : playing ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </button>
    </div>
  );
}
