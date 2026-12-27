import { useEffect, useRef } from "react";

type YouTubePlayer = {
  getCurrentTime?: () => number;
  getPlayerState: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  mute: () => void;
  destroy: () => void;
};

type YouTubeApi = {
  Player: new (element: HTMLElement, options: object) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type PlayerHandle = {
  seconds: () => number;
  playing: () => boolean;
  seek: (seconds: number) => void;
  play: () => void;
};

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
  muted = false,
  onTime,
  onReady,
}: {
  videoId: string;
  startMs: number;
  muted?: boolean;
  /** Position in the video, or null while the player is not ready. */
  onTime?: (ms: number | null) => void;
  onReady?: (player: PlayerHandle | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const start = useRef(startMs);
  const callbacks = useRef({ onTime, onReady });
  callbacks.current = { onTime, onReady };

  useEffect(() => {
    let player: YouTubePlayer | null = null;
    let timer = 0;
    let cancelled = false;

    void loadApi().then(
      (youtube) => {
        if (cancelled || !host.current) return;
        const target = document.createElement("div");
        host.current.replaceChildren(target);
        player = new youtube.Player(target, {
          videoId,
          playerVars: {
            playsinline: 1,
            start: Math.floor(start.current / 1000),
            ...(muted ? { mute: 1, autoplay: 1, controls: 0 } : {}),
          },
          events: {
            onReady: () => {
              if (muted) player?.mute();
              callbacks.current.onReady?.({
                seconds: () => player?.getCurrentTime?.() ?? 0,
                playing: () => player?.getPlayerState() === 1,
                seek: (seconds) => player?.seekTo(seconds, true),
                play: () => player?.playVideo(),
              });
              timer = window.setInterval(() => {
                const seconds = player?.getCurrentTime?.();
                if (seconds !== undefined) callbacks.current.onTime?.(Math.round(seconds * 1000));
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
      callbacks.current.onReady?.(null);
      callbacks.current.onTime?.(null);
      player?.destroy();
    };
  }, [videoId, muted]);

  return <div className="video" ref={host} />;
}
