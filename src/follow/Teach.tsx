import { useEffect, useRef, useState } from "react";
import type { PlayerHandle } from "../VideoPlayer";
import { formatClock } from "../session/time";
import { Fingerprinter, FRAMES_PER_SEC, RATE, type Hash } from "./fingerprint";
import { listen } from "./mic";
import { coverage, readPieces, Teacher } from "./reference";

/** While the video plays out loud, the app hears it and remembers where each sound is. */
export function Teach({ videoId, player }: { videoId: string; player: PlayerHandle | null }) {
  const [on, setOn] = useState(false);
  const [ranges, setRanges] = useState<[number, number][]>([]);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState("");
  const playerRef = useRef(player);
  playerRef.current = player;

  function refresh() {
    void readPieces(videoId).then((pieces) => setRanges(coverage(pieces.map((piece) => piece.bucket))));
  }
  useEffect(refresh, [videoId]);

  useEffect(() => {
    if (!on) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    const teacher = new Teacher(videoId, refresh);
    let printer = new Fingerprinter();
    let samples = 0;
    /** Video seconds minus seconds of audio fed to the printer. */
    let shift: number | null = null;

    function reset() {
      teacher.flush();
      printer = new Fingerprinter();
      samples = 0;
      shift = null;
    }

    void listen((chunk) => {
      setLevel(Math.sqrt(chunk.reduce((sum, v) => sum + v * v, 0) / (chunk.length || 1)));
      const video = playerRef.current;
      if (!video?.playing()) return reset();
      const now = video.seconds() - (samples + chunk.length) / RATE;
      // A seek or a stall: start over, so old audio is not filed at a new time.
      if (shift !== null && Math.abs(now - shift) > 0.5) reset();
      shift = shift === null ? video.seconds() - chunk.length / RATE : shift * 0.95 + now * 0.05;
      samples += chunk.length;
      const move = Math.round(shift * FRAMES_PER_SEC);
      teacher.add(printer.push(chunk).map(([hash, frame]): Hash => [hash, frame + move]));
    }).then(
      (end) => (cancelled ? end() : (stop = end)),
      (reason: Error) => {
        setError(reason.message);
        setOn(false);
      },
    );

    return () => {
      cancelled = true;
      stop?.();
      teacher.flush();
    };
  }, [on, videoId]);

  return (
    <div className="teach">
      <button
        className={on ? "secondary live" : "secondary"}
        onClick={() => {
          setError("");
          setOn(!on);
          if (!on) player?.play();
        }}
      >
        {on ? "Stop listening" : "Teach by ear"}
        <small>
          {on
            ? level < 0.004
              ? "I hear almost nothing. Speakers up, no headphones."
              : "Hearing the video…"
            : "Play it out loud and the app learns this recording"}
        </small>
      </button>
      {error ? <p className="faint">{error}</p> : null}
      {ranges.length ? (
        <p className="faint">
          Learned: {ranges.map(([a, b]) => `${formatClock(a * 1000)}–${formatClock(b * 1000)}`).join(", ")}
        </p>
      ) : null}
    </div>
  );
}
