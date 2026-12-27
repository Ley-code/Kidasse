import type { AnaphoraId, Occasion, ZemaMode } from "../liturgy/sections";
import { newId } from "./id";

export type Mark = {
  id: string;
  sectionId: string;
  am: string;
  en: string;
  /** Milliseconds after the clock started. */
  atMs: number;
  wallClock: string;
};

export type Session = {
  id: string;
  createdAt: string;
  church: string;
  city: string;
  anaphora: AnaphoraId;
  mode: ZemaMode;
  occasion: Occasion;
  occasionNote: string;
  notes: string;
  /**
   * How long the voice recording was already running when the clock started.
   * Position in the audio file is atMs + audioLeadMs.
   */
  audioLeadMs: number;
  /** Set when labeling a YouTube video; `atMs` is then the position in that video. */
  videoId?: string;
  clockStartedAt: string | null;
  endedAt: string | null;
  marks: Mark[];
};

const KEY = "kidase.sessions.v1";

function readAll(): Session[] {
  const raw = localStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Session[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(sessions: Session[]) {
  localStorage.setItem(KEY, JSON.stringify(sessions));
}

export function listSessions(): Session[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getSession(id: string): Session | null {
  return readAll().find((session) => session.id === id) ?? null;
}

export function saveSession(session: Session) {
  const sessions = readAll();
  const index = sessions.findIndex((item) => item.id === session.id);
  if (index >= 0) sessions[index] = session;
  else sessions.push(session);
  writeAll(sessions);
}

export function deleteSession(id: string) {
  writeAll(readAll().filter((session) => session.id !== id));
}

export function openSession(): Session | null {
  return (
    listSessions().find((session) => session.clockStartedAt && !session.endedAt) ??
    null
  );
}

export function blankSession(): Session {
  return {
    id: newId(),
    createdAt: new Date().toISOString(),
    church: "",
    city: "",
    anaphora: "apostles",
    mode: "unknown",
    occasion: "ordinary",
    occasionNote: "",
    notes: "",
    audioLeadMs: 0,
    clockStartedAt: null,
    endedAt: null,
    marks: [],
  };
}
