import type { Session } from "./store";

export function sessionFilename(session: Session): string {
  // The phone's own date: a service before 3 a.m. in Ethiopia is still "yesterday" in UTC.
  const day = new Date(session.clockStartedAt ?? session.createdAt);
  const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  // Keep Ge'ez letters; church names are often typed in Amharic.
  const church =
    session.church
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "church";
  return `kidase-${date}-${church}`;
}

export function exportPayload(session: Session) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    session: {
      id: session.id,
      church: session.church,
      city: session.city,
      anaphora: session.anaphora,
      mode: session.mode,
      occasion: session.occasion,
      occasionNote: session.occasionNote,
      notes: session.notes,
      audioLeadMs: session.audioLeadMs,
      videoId: session.videoId ?? null,
      clockStartedAt: session.clockStartedAt,
      endedAt: session.endedAt,
      marks: session.marks.map((mark, index) => {
        const next = session.marks[index + 1];
        return {
          sectionId: mark.sectionId,
          am: mark.am,
          en: mark.en,
          atMs: mark.atMs,
          audioMs: mark.atMs + session.audioLeadMs,
          wallClock: mark.wallClock,
          durationMs: next ? next.atMs - mark.atMs : null,
        };
      }),
    },
  };
}

export function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some phones start the download late; revoking at once can cancel it.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function downloadJson(session: Session) {
  saveFile(`${sessionFilename(session)}.json`, JSON.stringify(exportPayload(session), null, 2));
}
