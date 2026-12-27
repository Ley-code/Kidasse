import { useEffect, useMemo, useState } from "react";
import {
  ANAPHORAS,
  GROUP_LABEL,
  MODES,
  OCCASIONS,
  SECTIONS,
  nextInSequence,
  sectionById,
  type AnaphoraId,
  type Occasion,
  type Section,
  type ZemaMode,
} from "./liturgy/sections";
import { downloadJson, saveFile } from "./session/export";
import { newId } from "./session/id";
import { youtubeId } from "./session/youtube";
import { VideoPlayer, type PlayerHandle } from "./VideoPlayer";
import { Follow } from "./follow/Follow";
import { Teach } from "./follow/Teach";
import { useWakeLock } from "./follow/wake";
import { packReference, taughtVideos, unpackReference, type Named } from "./follow/reference";
import {
  blankSession,
  deleteSession,
  listSessions,
  openSession,
  saveSession,
  type Mark,
  type Session,
} from "./session/store";
import { elapsedMs, formatClock, formatWall } from "./session/time";

type Screen =
  | { name: "home" }
  | { name: "setup"; session: Session }
  | { name: "log"; session: Session }
  | { name: "review"; session: Session }
  | { name: "follow"; videoId: string };

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [sessions, setSessions] = useState<Session[]>(() => listSessions());

  const [taught, setTaught] = useState<{ videoId: string; seconds: number }[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (screen.name === "home") void taughtVideos().then(setTaught);
  }, [screen.name, message]);

  /** Part times for a video, from every labeling of it and from imported files. */
  function marksFor(videoId: string): Named[] {
    const own = sessions
      .filter((session) => session.videoId === videoId)
      .flatMap((session) => session.marks.map(({ sectionId, atMs }) => ({ sectionId, atMs })));
    return own.length ? own : importedMarks(videoId);
  }

  async function share(videoId: string) {
    const file = await packReference(videoId, marksFor(videoId));
    saveFile(`kidase-reference-${videoId}.json`, JSON.stringify(file));
  }

  async function receive(file: File) {
    try {
      const { videoId, marks } = await unpackReference(await file.text());
      localStorage.setItem(`kidase.marks.${videoId}`, JSON.stringify(marks));
      setMessage(`Loaded ${file.name}`);
    } catch (reason) {
      setMessage((reason as Error).message);
    }
  }

  function refresh(next: Session) {
    saveSession(next);
    setSessions(listSessions());
    return next;
  }

  if (screen.name === "setup") {
    return (
      <Setup
        session={screen.session}
        onCancel={() => setScreen({ name: "home" })}
        onStart={(session) => {
          refresh(session);
          setScreen({ name: "log", session });
        }}
      />
    );
  }

  if (screen.name === "log") {
    return (
      <Logger
        session={screen.session}
        onChange={(session) => setScreen({ name: "log", session: refresh(session) })}
        onEnd={(session) => setScreen({ name: "review", session: refresh(session) })}
      />
    );
  }

  if (screen.name === "review") {
    return (
      <Review
        session={screen.session}
        onChange={(session) =>
          setScreen({ name: "review", session: refresh(session) })
        }
        onResume={(session) => {
          const reopened = { ...session, endedAt: null };
          setScreen({ name: "log", session: refresh(reopened) });
        }}
        onHome={() => setScreen({ name: "home" })}
        onDelete={(id) => {
          deleteSession(id);
          setSessions(listSessions());
          setScreen({ name: "home" });
        }}
      />
    );
  }

  if (screen.name === "follow") {
    return (
      <Follow
        videoId={screen.videoId}
        marks={marksFor(screen.videoId)}
        onBack={() => setScreen({ name: "home" })}
      />
    );
  }

  const resume = openSession();

  return (
    <main className="app">
      <header className="hero">
        <img src="/art/leaf.jpg" alt="Painted leaf from a 14th-century Ethiopian Gospel book" />
        <h1>ቅዳሴ</h1>
        <p>Kidase · follow the service</p>
      </header>
      <div className="harag" />

      {taught.map((video) => (
        <section className="card stack" key={video.videoId}>
          <p className="eyebrow">Learned by ear · {formatClock(video.seconds * 1000)}</p>
          <button className="primary" onClick={() => setScreen({ name: "follow", videoId: video.videoId })}>
            ተከተል · Follow
            <small>Listens and finds the part and the line</small>
          </button>
          <button className="quiet" onClick={() => void share(video.videoId)}>
            Save to move to another device
          </button>
        </section>
      ))}
      {taught.length === 0 ? (
        <p className="banner">
          To follow a recording, first teach it: New service, paste the YouTube
          link, then Teach by ear.
        </p>
      ) : null}

      {!window.isSecureContext ? (
        <p className="banner">
          This address is not HTTPS. You can mark parts, but the app will not
          open without this computer and the screen will not stay on. Do not
          take it to church like this.
        </p>
      ) : null}

      {resume ? (
        <button
          className="primary"
          onClick={() => setScreen({ name: "log", session: resume })}
        >
          Resume {resume.church || "open service"}
          <small>
            {resume.marks.length} marks
            {resume.clockStartedAt
              ? ` · started ${formatWall(resume.clockStartedAt)}`
              : ""}
          </small>
        </button>
      ) : null}

      <button
        className={resume ? "secondary" : "primary"}
        onClick={() => setScreen({ name: "setup", session: blankSession() })}
      >
        New service
      </button>

      <label className="quiet file">
        Load a learned recording
        <input
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void receive(file);
            event.target.value = "";
          }}
        />
      </label>
      {message ? <p className="faint">{message}</p> : null}

      {sessions.length > 0 ? (
        <section className="stack">
          <h2>Saved</h2>
          <div className="session-list">
            {sessions.map((session) => (
              <button
                key={session.id}
                className="session-card"
                onClick={() => setScreen({ name: "review", session })}
              >
                <strong>{session.church || "Unnamed church"}</strong>
                <span className="muted">
                  {new Date(session.createdAt).toLocaleDateString()} ·{" "}
                  {session.marks.length} marks
                  {session.endedAt ? "" : " · still open"}
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <p className="faint">Art: The Metropolitan Museum of Art, public domain (CC0).</p>
    </main>
  );
}

function Setup({
  session,
  onStart,
  onCancel,
}: {
  session: Session;
  onStart: (session: Session) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(session);
  const [link, setLink] = useState("");
  const videoId = youtubeId(link);

  function patch(partial: Partial<Session>) {
    setDraft({ ...draft, ...partial });
  }

  return (
    <main className="app">
      <header className="stack">
        <p className="eyebrow">Before the service</p>
        <h1>What Sunday is this?</h1>
      </header>

      <label className="field">
        <span>Church</span>
        <input
          value={draft.church}
          onChange={(event) => patch({ church: event.target.value })}
          placeholder="Name of the church"
        />
      </label>
      <label className="field">
        <span>City</span>
        <input
          value={draft.city}
          onChange={(event) => patch({ city: event.target.value })}
        />
      </label>

      <div className="field">
        <span>Anaphora</span>
        <select
          value={draft.anaphora}
          onChange={(event) =>
            patch({ anaphora: event.target.value as AnaphoraId })
          }
        >
          {ANAPHORAS.map((anaphora) => (
            <option key={anaphora.id} value={anaphora.id}>
              {anaphora.am} — {anaphora.en}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <span>Zema</span>
        <div className="choice-row">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className="choice"
              aria-pressed={draft.mode === mode.id}
              onClick={() => patch({ mode: mode.id as ZemaMode })}
            >
              {mode.am}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Day</span>
        <div className="choice-row">
          {OCCASIONS.map((occasion) => (
            <button
              key={occasion.id}
              type="button"
              className="choice"
              aria-pressed={draft.occasion === occasion.id}
              onClick={() => patch({ occasion: occasion.id as Occasion })}
            >
              {occasion.en}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Occasion, if it has a name</span>
        <input
          value={draft.occasionNote}
          onChange={(event) => patch({ occasionNote: event.target.value })}
          placeholder="Timkat, Lent, monthly feast…"
        />
      </label>

      <label className="field">
        <span>YouTube link, only if you are labeling a video</span>
        <input
          inputMode="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://youtu.be/…"
        />
      </label>

      <p className="banner">
        {link.trim() === ""
          ? "Start the phone’s voice recorder first. Then come back and tap the part that is happening. A four-hour recording inside the browser is more likely to be killed than a voice memo."
          : videoId
            ? "Each mark is saved at the video’s time. No voice recorder is needed, but the video needs a network."
            : "That does not look like a YouTube link."}
      </p>

      <button
        className="primary"
        disabled={link.trim() !== "" && !videoId}
        onClick={() => onStart(videoId ? { ...draft, videoId } : draft)}
      >
        Ready to mark
      </button>
      <button className="quiet" onClick={onCancel}>
        Cancel
      </button>
    </main>
  );
}

function Logger({
  session,
  onChange,
  onEnd,
}: {
  session: Session;
  onChange: (session: Session) => void;
  onEnd: (session: Session) => void;
}) {
  const [now, setNow] = useState(Date.now());
  const video = session.videoId;
  const [picking, setPicking] = useState(!video && session.marks.length === 0);
  const [videoMs, setVideoMs] = useState<number | null>(null);
  // When Jump was tapped: the part started then, not when it was found in the list.
  const [jumpMs, setJumpMs] = useState<number | null>(null);
  const [player, setPlayer] = useState<PlayerHandle | null>(null);
  const [lockNext, setLockNext] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  useWakeLock();

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!session.clockStartedAt || session.endedAt) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [session.clockStartedAt, session.endedAt]);

  // With a video, "now" follows the player, so seeking back shows the part there.
  const reached = video
    ? session.marks.filter((mark) => mark.atMs <= (videoMs ?? 0))
    : session.marks;
  const last = reached[reached.length - 1];
  const lastSequence = [...reached]
    .reverse()
    .map((mark) => sectionById(mark.sectionId))
    .find((section) => section?.inSequence);
  const upcoming = nextInSequence(lastSequence?.id ?? null);
  const current = last ? sectionById(last.sectionId) : undefined;
  const clock = video
    ? (videoMs ?? 0)
    : session.clockStartedAt
      ? elapsedMs(session.clockStartedAt, now)
      : 0;

  function markSection(section: Section, at: number | null = videoMs) {
    // A live service ignores `at` and uses the wall clock.
    if (video && at === null) return;
    const wall = new Date();
    const started = session.clockStartedAt ?? wall.toISOString();
    const mark: Mark = {
      id: newId(),
      sectionId: section.id,
      am: section.am,
      en: section.en,
      atMs: video
        ? at!
        : session.clockStartedAt
          ? elapsedMs(started, wall.getTime())
          : 0,
      wallClock: wall.toISOString(),
    };
    onChange({
      ...session,
      clockStartedAt: started,
      marks: [...session.marks, mark].sort((a, b) => a.atMs - b.atMs),
    });
    setPicking(false);
  }

  function advance() {
    if (!upcoming || lockNext) return;
    setLockNext(true);
    markSection(upcoming);
    window.setTimeout(() => setLockNext(false), 700);
  }

  function undo() {
    const marks = session.marks.filter((mark) => mark.id !== last?.id);
    onChange({
      ...session,
      marks,
      clockStartedAt: marks.length === 0 ? null : session.clockStartedAt,
    });
    if (marks.length === 0 && !video) setPicking(true);
  }

  return (
    <div className={video ? "night logger with-video" : "night logger"}>
      <div className="logger-top">
        <div>
          <div className="clock">{formatClock(clock)}</div>
          <div className="faint">
            {session.church || "Church"}
            {session.clockStartedAt ? ` · started ${formatWall(session.clockStartedAt)}` : ""}
          </div>
        </div>
        <button
          className="quiet"
          onClick={() => onEnd({ ...session, endedAt: new Date().toISOString() })}
        >
          End
        </button>
      </div>

      {video ? (
        <VideoPlayer
          videoId={video}
          startMs={session.marks[session.marks.length - 1]?.atMs ?? 0}
          onTime={setVideoMs}
          onReady={setPlayer}
        />
      ) : null}

      {video ? <Teach videoId={video} player={player} /> : null}

      <div className="now">
        {current ? (
          <>
            <p className="eyebrow">Now</p>
            <h1>{current.am}</h1>
            <p className="muted">{current.en}</p>
            {current.cue ? <p className="cue">{current.cue}</p> : null}
            {current.note ? <p className="faint">{current.note}</p> : null}
          </>
        ) : (
          <>
            <p className="eyebrow">Waiting</p>
            <h1>Tap the part that is happening</h1>
            <p className="muted">
              {video
                ? "Play the video. When a part starts, tap Jump and choose it."
                : "The clock starts on the first tap. Start the voice recorder just before that."}
            </p>
          </>
        )}
      </div>

      {session.marks.length > 0 ? (
        <div className="recent">
          {reached.slice(-3).map((mark) => (
            <div key={mark.id}>
              <span>{mark.am}</span>
              <span>{formatClock(mark.atMs)}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="dock">
        {upcoming ? (
          <button
            className="primary"
            onClick={advance}
            disabled={!session.clockStartedAt || (!!video && videoMs === null)}
          >
            Next · {upcoming.am}
            <small>{upcoming.en}</small>
          </button>
        ) : session.clockStartedAt ? (
          <button
            className="primary"
            onClick={() => onEnd({ ...session, endedAt: new Date().toISOString() })}
          >
            Service reached the dismissal
          </button>
        ) : null}
        <div className="dock-row">
          <button className="secondary" onClick={undo} disabled={!last}>
            {video ? "Remove this mark" : "Undo last"}
          </button>
          <button
            className="secondary"
            disabled={!!video && videoMs === null}
            onClick={() => {
              setJumpMs(videoMs);
              setPicking(true);
            }}
          >
            Jump
          </button>
        </div>
      </div>

      {picking ? (
        <Picker
          currentId={current?.id ?? null}
          onClose={() => {
            if (video || session.marks.length > 0) setPicking(false);
          }}
          onPick={(section) => markSection(section, jumpMs)}
          canClose={!!video || session.marks.length > 0}
        />
      ) : null}
    </div>
  );
}

function Picker({
  currentId,
  onPick,
  onClose,
  canClose,
}: {
  currentId: string | null;
  onPick: (section: Section) => void;
  onClose: () => void;
  canClose: boolean;
}) {
  const groups = useMemo(() => {
    const order = ["before", "preparation", "word", "anaphora", "communion", "aside"] as const;
    return order.map((group) => ({
      group,
      sections: SECTIONS.filter((section) => section.group === group),
    }));
  }, []);

  return (
    <div className="sheet">
      <div className="logger-top">
        <h2>Which part is this?</h2>
        {canClose ? (
          <button className="quiet" onClick={onClose}>
            Close
          </button>
        ) : null}
      </div>
      {groups.map(({ group, sections }) => (
        <section key={group}>
          <p className="group-label">
            {GROUP_LABEL[group].am} · {GROUP_LABEL[group].en}
          </p>
          {sections.map((section) => (
            <button
              key={section.id}
              className="section-btn"
              aria-current={section.id === currentId ? "true" : undefined}
              onClick={() => onPick(section)}
            >
              <strong>{section.am}</strong>
              <span className="muted">{section.en}</span>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}

function Review({
  session,
  onChange,
  onResume,
  onHome,
  onDelete,
}: {
  session: Session;
  onChange: (session: Session) => void;
  onResume: (session: Session) => void;
  onHome: () => void;
  onDelete: (id: string) => void;
}) {
  const anaphora = ANAPHORAS.find((item) => item.id === session.anaphora);
  const duration =
    session.marks.length > 0
      ? session.marks[session.marks.length - 1].atMs
      : 0;

  return (
    <main className="app">
      <header className="stack">
        <p className="eyebrow">Labeled service</p>
        <h1>{session.church || "Unnamed church"}</h1>
        <p className="muted">
          {anaphora?.am} · {MODES.find((mode) => mode.id === session.mode)?.am} ·{" "}
          {session.marks.length} marks · {formatClock(duration)}
        </p>
      </header>

      {session.videoId ? (
        <p className="muted">
          Times are positions in{" "}
          <a href={`https://youtu.be/${session.videoId}`}>the video</a>.
        </p>
      ) : (
        <>
      <label className="field">
        <span>Voice memo was already running this many seconds</span>
        <input
          inputMode="numeric"
          value={String(Math.round(session.audioLeadMs / 1000))}
          onChange={(event) => {
            const seconds = Number(event.target.value);
            onChange({
              ...session,
              audioLeadMs: Number.isFinite(seconds) ? Math.max(0, seconds) * 1000 : 0,
            });
          }}
        />
      </label>
      <p className="faint">
        If you pressed record, then tapped the first part three seconds later,
        enter 3. Each mark’s place in the audio file shifts by that much.
      </p>
        </>
      )}

      <label className="field">
        <span>Notes</span>
        <textarea
          value={session.notes}
          onChange={(event) => onChange({ ...session, notes: event.target.value })}
          placeholder="Phone in a pocket, noisy street side, deacon was hard to hear…"
        />
      </label>

      <div className="timeline">
        {session.marks.map((mark, index) => {
          const next = session.marks[index + 1];
          const span = next ? next.atMs - mark.atMs : null;
          return (
            <article key={mark.id}>
              <strong>{formatClock(mark.atMs)}</strong>
              <div>
                <div>{mark.am}</div>
                <div className="faint">
                  {mark.en}
                  {span !== null ? ` · ${formatClock(span)}` : " · through the end"}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <button className="primary" onClick={() => downloadJson(session)}>
        Download labels
      </button>
      <button className="secondary" onClick={() => onResume(session)}>
        Resume marking
      </button>
      <button className="quiet" onClick={onHome}>
        All services
      </button>
      <button
        className="danger"
        onClick={() => {
          if (window.confirm("Delete this labeled service?")) onDelete(session.id);
        }}
      >
        Delete
      </button>
    </main>
  );
}

function importedMarks(videoId: string): Named[] {
  try {
    return JSON.parse(localStorage.getItem(`kidase.marks.${videoId}`) ?? "[]") as Named[];
  } catch {
    return [];
  }
}
