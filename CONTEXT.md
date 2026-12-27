# Kidase — context for continuing this project

Handoff written 27 Dec 2026. Read this before changing the app. The product is a follow-along for the Ethiopian Orthodox Qidase (Kidase): someone walks into church mid-service and the phone opens the part that is being chanted. The text is Ge'ez. A service runs about 3–4 hours and varies by church, day, fast, feast, and which anaphora is used.

## Decision already made

Do not build Ge'ez dictation. There is no speech-to-text system for chanted Ge'ez. Published Ethiopian models (Ethio-ASR and similar) cover spoken Amharic, Tigrinya, Afaan Oromo, Sidama, and Wolaytta. In those papers “Ge'ez” means the Ethiopic script. Chant is melismatic: one short word can be sung for most of a minute, with choir, congregation, and church reverb. Open transcription will not place a cursor.

The book is already known. The phone should match a few seconds of live audio to a known order of parts and open that part. Spoken Amharic recognition has one later job: if it confidently hears Amharic, the pointer pauses, because that stretch is a sermon or explanation.

Existing apps (Metsihafe Kidase, Kidase Tutor) already hold the text and some learning audio. The gap is that the person still has to search. Do not scrape those apps. Section names and short cues in this repo are identifiers, not the prayers. Do not paste the liturgy into the app.

## What is built

`/Users/ruth/Desktop/Projects/kidase` is a separate repo from the Chapa payments workspace. It is a phone logger, version 0.1.0. It does not listen and it does not follow. It records when each part starts, while a voice memo records the audio. Those pairs are the training data.

Stack: Vite 6, React 19, TypeScript, `vite-plugin-pwa`, Noto Sans Ethiopic (bundled so Ge'ez renders offline). No backend. Sessions live in `localStorage` under `kidase.sessions.v1`.

### How to run

```bash
npm run dev      # http://localhost:5173, also on the LAN
npm run build
npm run preview  # phone: http://<this-computer>:4173, then Add to Home Screen
```

The PWA is what makes it usable in church after one online visit, but only when served over HTTPS. On the LAN `http://` address there is no service worker and no wake lock (checked in headless Chrome, 27 Dec 2026). It is hosted at https://kidase.vercel.app (Vercel project `kidase`, deployed by CLI with `npx vercel deploy --prod`; `.vercelignore` keeps this file out of the upload). Microphone-in-the-browser was rejected on purpose: a 3–4 hour `MediaRecorder` session gets killed. The voice memo is the audio. `audioLeadMs` is how many milliseconds that memo was already running when the logger clock started. Position in the audio file is `atMs + audioLeadMs`.

### Environment gotcha on this machine

Homebrew Node (`/opt/homebrew/bin/node`, v26) can abort on launch because `libmerve` wants `libsimdutf.35.dylib` and the installed simdutf is .36. `brew reinstall node` is the fix. A previous session worked around it with Cursor’s Node binary; that workaround is not part of the repo (`.tooling/` is gitignored). `package.json` has `allowScripts` approving `esbuild@0.25.12` so its postinstall can run.

### Screens

All in `src/App.tsx`.

1. Home. New service, resume an open one, list saved ones.
2. Setup. Church, city, anaphora, zema, occasion, optional note.
3. Logger. First tap starts the clock and marks that part. **Next** advances the sequence. **Jump** opens the full list. **Undo** drops the last mark and, if none remain, clears the clock. **End** goes to review. A 700ms lock ignores a double tap on Next. A screen wake lock is requested while this screen is open. Every mark is written to `localStorage` immediately. `beforeunload` warns if a clock is running.
4. Review. Set the voice-memo lead in seconds, notes, timeline with durations, download JSON, resume, delete.

### Labeling from a video (added 27 Dec 2026)

Setup accepts a YouTube link; the session stores `videoId`, the logger embeds YouTube's player (`src/VideoPlayer.tsx`), and `atMs` is the video position. First source: `youtu.be/veHoV4b5qdc`, Janderebaw Media, 3 h 17 m teaching video with the responses as on-screen text. Audio is not downloaded; ask the channel before using its audio for training. It does not replace nave recordings.

### Follower for a known recording (added 27 Dec 2026)

`src/follow/`: landmark fingerprinting of 8 kHz mic audio (`fingerprint.ts`), pieces in IndexedDB (`reference.ts`), `Teach.tsx` (learns while the embedded video plays out loud), `Follow.tsx` (locks on, shows the part from the marks and seeks a muted embed to the moment). No audio is stored or downloaded. Tested only on synthetic chant; 10 s clips were placed within 0.2 s or reported "not sure", with rare wrong hits in heavy noise. Not yet tried with the real video's sound or in a room. It matches the same recording only; following a live church service still needs the section classifier below.

UI art in `public/art/` is from the Met's open-access collection (CC0): objects 477148 (leaf), 318333 (cross).

### Section model

`src/liturgy/sections.ts` is a working map, not a critical text. Order follows the common Ethiopian Qidase plus the Anaphora of the Apostles: preparation, liturgy of the word, anaphora, communion, dismissal. Shape follows Brightman’s Ethiopic liturgy and the parish split into preparation, readings, and anaphora. Correct it with a deacon after the first real Sunday. Do not treat the Ge'ez `cue` strings as the full prayer.

`inSequence: true` parts are what **Next** walks, in file order:

`mahlet`, `preparation`, `thanksgiving`, `litany`, `censing`, `paul`, `catholic`, `acts`, `gospel-procession`, `gospel`, `sermon`, `creed`, `faithful`, `lavabo`, `peace`, `dialogue`, `preface`, `intercession`, `sanctus`, `institution`, `anamnesis`, `epiclesis`, `diptychs`, `our-father`, `inclination`, `fraction`, `communion`, `thanks-after`, `dismissal`.

`pause` and `unsure` are asides (`inSequence: false`). They are only chosen from Jump. Next still offers the part after the last sequence mark.

`inBook: false` means the follower must not search the Qidase here: `mahlet`, `sermon`, `pause`, `unsure`.

After ቅዱስ the names follow the Apostles. On another anaphora, the labeler should still mark ቅዱስ, አቡነ, ቁርባን, and ስንብት, and jump when a name does not match. The anaphora actually used is metadata, not a second section list. The fourteen anaphoras plus “not sure” are `ANAPHORAS`. Zema is `geez` | `ezl` | `araray` | `unknown` (ግዕዝ ordinary, ዕዝል fast, አራራይ feast). Same words, different melody.

### Export

`src/session/export.ts`. Download is `kidase-<date>-<church>.json`, version 1. Each mark has `sectionId`, `am`, `en`, `atMs`, `audioMs`, `wallClock`, and `durationMs` until the next mark (`null` on the last). Names are copied onto the mark so a later rename of the catalog does not orphan a file.

### Verified

On 2 Nov 2026 the flow was clicked through in a browser: setup, start mid-service on Gospel, Next into the sermon, Undo, Jump to communion, End. Saved marks were `gospel`, `sermon`, `communion`, with durations. Noto Sans Ethiopic loads and draws Ge'ez (`document.fonts.check` succeeded). No real church recording exists yet. The test session was deleted.

## What to build next, in order

1. Use the logger on real Sundays. Target for a proof: about 12 full services, roughly 40–50 hours, from about 3 churches and 4 priests, phone in the nave, section taps only. Log date, anaphora, zema, and occasion on every file. Mix ordinary, fast, and feast as the calendar allows. One person who can follow the service does the tapping.
2. After the first Sunday, edit `src/liturgy/sections.ts` wherever a name was hard to recognize. That file is expected to change.
3. Only then train a section matcher: an 8–12 second clip classified against this list, with a forward-only sequence rule, and “outside the book” when confidence is low (sermon, mahlet, announcement). User correction becomes the next label.
4. Line highlight inside a known section comes after section detection is stable. It is alignment against two or three reference recordings of that section in that zema, not transcription. Line-label about 8 anaphoras, not four-hour files.
5. A reliable product is closer to 36 services (about 120–150 hours) across more rooms and at least two zema modes, still Apostles only.

Do not expand to all 14 anaphoras, to mahlet chosen for the saint of the day, or to a cursor on the exact word until Apostles section detection works in more than one church.

## Data that already exists elsewhere, and what it is not

- Metsihafe Kidase apps: full text of the 14 anaphoras in Ge'ez, Amharic, and English. License it or type a structured copy with a church. Do not scrape.
- Zema dataset (Muluneh et al., about 10 hours, 369 clips, Se'atat / the hours, one scholar, word timings, mode labels). Proof that lyric-to-audio alignment is a real task. It is not a Sunday Qidase and not a phone in the nave. Do not train this app on it.
- Kidase Tutor and teaching sites: studio-style learning audio. The user’s microphone is a phone in the congregation, so live nave recordings are the training audio.

## Product rules for later code

- Match live audio to the known section list. Do not add a Ge'ez ASR pipeline as the way to find the page.
- Keep mahlet and sermon out of the book search.
- Default scope stays the Anaphora of the Apostles plus the common order.
- Audio of a liturgy should stay on the device unless someone explicitly chooses to upload it.
- The logger must keep working offline after it is installed. A Sunday morning is a bad time to depend on a server.
- Section ids already stored in exports are a contract. Add ids. Do not rename existing ones without a migration.

## Files

| Path | Role |
| --- | --- |
| `src/App.tsx` | Home, setup, logger, review |
| `src/styles.css` | Phone layout, dark, gold primary button |
| `src/liturgy/sections.ts` | Parts, anaphoras, zema, occasion, `nextInSequence` |
| `src/session/store.ts` | `localStorage` sessions |
| `src/session/export.ts` | JSON download |
| `src/session/time.ts` | Clock formatting |
| `src/main.tsx` | Font imports and root |
| `vite.config.ts` | LAN host, PWA manifest |
| `README.md` | How to label a Sunday |

No git commits were made as part of the initial build. Do not commit unless asked.
