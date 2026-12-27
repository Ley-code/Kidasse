# Kidase logger

Phone tool for labeling a live Qidase. It does not follow the service yet. It records *when* each part starts, so a later model can learn to do that from the audio.

The part list is the common order plus the Anaphora of the Apostles: preparation, readings, anaphora, communion, dismissal. Mahlet and the sermon are marked too, and flagged as outside the book. Ge'ez on a part is a short cue, not the prayer.

## Label a Sunday

1. Run `npm run build` and put `dist/` on an **HTTPS** address.
2. On the phone, open that address once and add it to the home screen. Then turn on airplane mode and open it again to check it works with no network.

`npm run preview` over `http://<this-computer>:4173` is only for trying the screens on a phone. Browsers turn off offline mode and the screen wake lock on plain HTTP.
3. At church, start the phone’s voice recorder.
4. Open Kidase, fill in the church, the anaphora, and the zema (ግዕዝ, ዕዝል, or አራራይ).
5. Tap the part that is happening. The clock starts then.
6. For the rest of the service, tap **Next** when the part changes. Use **Jump** if you miss one, and **Undo** if you tap early.
7. At the end, set how many seconds the voice memo was already running, then download the labels. Keep that JSON with the audio file.

Twelve services like this, from a few churches, are enough to test whether a ten-second clip can name the part.

## Label a video

In **New service**, paste a YouTube link. The video plays inside the app and each mark is saved at the video’s time. Play it, tap **Jump** when a part starts, and use **Next** after that. This needs a network. The export has `videoId`, and `audioMs` is the position in the video.

## Follow a recording

1. **Teach.** In **New service**, paste the YouTube link, tap **Teach by ear** and let the video play out loud (no headphones) in a quiet room. The app keeps fingerprints of what it hears, not audio. Teach only the stretch you want, or all of it. Mark the parts while it plays, or later: the follower takes part names from those marks.
2. **Follow.** Go home, tap **ተከተል · Follow**, then **Start listening**, and play the same recording from anywhere you taught. The video picture jumps to that moment, so its on-screen text is your line.

Learning is stored per device. **Save to move to another device** makes a file; **Load a learned recording** reads it. This recognizes that one recording. It does not follow a different choir or a live church service.

## Correct the map

`src/liturgy/sections.ts` is a working order, not a critical text. After the first Sunday with a deacon, fix any part that was hard to recognize.
