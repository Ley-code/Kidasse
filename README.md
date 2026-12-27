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

## Correct the map

`src/liturgy/sections.ts` is a working order, not a critical text. After the first Sunday with a deacon, fix any part that was hard to recognize.
