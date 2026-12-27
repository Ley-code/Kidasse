import { useEffect, useRef, useState } from "react";
import { sectionById, nextInSequence } from "../liturgy/sections";
import { formatClock } from "../session/time";
import { VideoPlayer, type PlayerHandle } from "../VideoPlayer";
import { addToIndex, Fingerprinter, FRAMES_PER_SEC, match, trusted, type Hash, type Index } from "./fingerprint";
import { listen } from "./mic";
import { hashesOf, readPieces, type Named } from "./reference";
import { useWakeLock } from "./wake";

const WINDOW = Math.round(12 * FRAMES_PER_SEC);

type Lock = {
  /** Video seconds at `at`. */
  seconds: number;
  at: number;
};

export function Follow({ videoId, marks, onBack }: { videoId: string; marks: Named[]; onBack: () => void }) {
  const [index, setIndex] = useState<Index | null>(null);
  const [on, setOn] = useState(false);
  const [lock, setLock] = useState<Lock | null>(null);
  const [now, setNow] = useState(performance.now());
  const [error, setError] = useState("");
  const player = useRef<PlayerHandle | null>(null);
  const lockRef = useRef<Lock | null>(null);
  const sought = useRef(-Infinity);
  useWakeLock();

  useEffect(() => {
    void readPieces(videoId).then((pieces) => {
      const next: Index = new Map();
      for (const piece of pieces) addToIndex(next, hashesOf(piece.data));
      setIndex(next);
    });
  }, [videoId]);

  useEffect(() => {
    if (!on || !index) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    const printer = new Fingerprinter();
    let heard: Hash[] = [];
    let samples = 0;
    let checked = 0;
    /** The first place, and any far jump, must be heard twice before the page moves. */
    let jump: number | null = null;

    void listen((chunk) => {
      heard.push(...printer.push(chunk));
      samples += chunk.length;
      if (samples - checked < 8000) return;
      checked = samples;
      const frame = Math.floor(samples / 256);
      heard = heard.filter(([, at]) => at > frame - WINDOW);

      const clock = performance.now();
      const last = lockRef.current;
      const expected = last
        ? Math.round((last.seconds + (clock - last.at) / 1000) * FRAMES_PER_SEC) - frame
        : null;
      const found = match(index, heard, expected);
      if (!found || !trusted(found, expected)) return;
      const far = expected === null || Math.abs(found.offset - expected) > 90;
      if (far && (jump === null || Math.abs(found.offset - jump) > 45)) {
        jump = found.offset;
        return;
      }
      jump = null;
      lockRef.current = { seconds: (found.offset + frame) / FRAMES_PER_SEC, at: clock };
      setLock(lockRef.current);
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
    };
  }, [on, index]);

  // Between hearings the recording keeps going, but only for a little while.
  const quiet = lock ? (now - lock.at) / 1000 : 0;
  const position = lock ? lock.seconds + Math.min(quiet, 15) : null;
  const sure = lock !== null && quiet < 6;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(performance.now());
      const current = lockRef.current;
      const video = player.current;
      if (!current || !video) return;
      const target = current.seconds + Math.min((performance.now() - current.at) / 1000, 15);
      // Give a seek time to load: seeking again while it buffers never finishes.
      if (Math.abs(video.seconds() - target) > 2 && performance.now() - sought.current > 6000) {
        sought.current = performance.now();
        video.seek(target + 1);
      }
      if (!video.playing()) video.play();
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const ordered = [...marks].sort((a, b) => a.atMs - b.atMs);
  const at = position === null ? -1 : ordered.filter((mark) => mark.atMs <= position * 1000).length - 1;
  const section = at >= 0 ? sectionById(ordered[at].sectionId) : undefined;
  const upcoming = ordered[at + 1] && at >= 0 ? sectionById(ordered[at + 1].sectionId) : nextInSequence(section?.id ?? null);
  const empty = index !== null && index.size === 0;

  return (
    <div className="night follow">
      <div className="logger-top">
        <button className="quiet" onClick={onBack}>
          ← Back
        </button>
        <span className={sure ? "status sure" : "status"}>
          {!on ? "Not listening" : sure ? "Following" : lock ? "Holding…" : "Listening…"}
        </span>
      </div>

      <div className="now">
        {position === null ? (
          <>
            <img className="medallion" src="/art/cross.jpg" alt="Ethiopian liturgical cross" />
            <h1>{on ? "እየሰማሁ ነው" : "ቅዳሴውን ተከተል"}</h1>
            <p className="muted">
              {empty
                ? "Nothing learned yet. Open the video under Label a video and use Teach by ear first."
                : on
                  ? "Listening. It usually takes about ten seconds."
                  : "Play the recording, then start listening."}
            </p>
          </>
        ) : (
          <>
            <p className="eyebrow">{formatClock(position * 1000)}</p>
            <h1>{section?.am ?? "—"}</h1>
            <p className="muted">{section?.en ?? "No part has been marked at this time yet."}</p>
            {section?.cue ? <p className="cue">{section.cue}</p> : null}
          </>
        )}
      </div>

      {/* Mounted once the place is known, so the video loads there and not at the start. */}
      {on && position !== null ? (
        <div className="frame">
          <VideoPlayer
            videoId={videoId}
            startMs={(position ?? 0) * 1000}
            muted
            onReady={(handle) => {
              player.current = handle;
              sought.current = -Infinity;
            }}
          />
        </div>
      ) : null}
      {position !== null ? (
        <a className="faint" href={`https://youtu.be/${videoId}?t=${Math.floor(position)}`} target="_blank" rel="noreferrer">
          Open this moment on YouTube
        </a>
      ) : null}
      {position !== null && upcoming ? (
        <p className="faint">
          Next: {upcoming.am} · {upcoming.en}
        </p>
      ) : null}
      {error ? <p className="banner">{error}</p> : null}

      <button className="primary" disabled={!index || empty} onClick={() => setOn(!on)}>
        {on ? "Stop" : "Start listening"}
      </button>
    </div>
  );
}
