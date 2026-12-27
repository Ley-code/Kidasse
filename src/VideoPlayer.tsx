import { useEffect, useRef } from "react";

type Player = { getCurrentTime?: () => number; destroy: () => void };

type YouTubeApi = {
  Player: new (element: HTMLElement, options: object) => Player;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<YouTubeApi> | null = null;

function loadApi(): Promise<YouTubeApi> {
  api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      script.remove();
      api = null;
      reject(new Error("YouTube did not load"));
    };
    document.head.append(script);
  });
  return api;
}

/** YouTube's own embedded player. Needs a network; nothing is saved on the phone. */
export function VideoPlayer({
  videoId,
  startMs,
  onTime,
}: {
  videoId: string;
  startMs: number;
  /** Position in the video, or null while the player is not ready. */
  onTime: (ms: number | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const start = useRef(startMs);
  const report = useRef(onTime);
  report.current = onTime;

  useEffect(() => {
    let player: Player | null = null;
    let timer = 0;
    let cancelled = false;

    void loadApi().then(
      (youtube) => {
        if (cancelled || !host.current) return;
        const target = document.createElement("div");
        host.current.replaceChildren(target);
        player = new youtube.Player(target, {
          videoId,
          playerVars: { playsinline: 1, start: Math.floor(start.current / 1000) },
          events: {
            onReady: () => {
              timer = window.setInterval(() => {
                const seconds = player?.getCurrentTime?.();
                if (seconds !== undefined) report.current(Math.round(seconds * 1000));
              }, 250);
            },
          },
        });
      },
      () => {
        if (host.current) host.current.textContent = "The video needs a network.";
      },
    );

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      player?.destroy();
      report.current(null);
    };
  }, [videoId]);

  return <div className="video" ref={host} />;
}
