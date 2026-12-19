"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/ga";

interface YTPlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      host?: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onStateChange?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser only"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-yt-iframe-api="true"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.dataset.ytIframeApi = "true";
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface YouTubeTelemetryPlayerProps {
  videoId: string;
  courseId: number;
  lessonId: number;
}

const MILESTONES = [25, 50, 80] as const;

export function YouTubeTelemetryPlayer({
  videoId,
  courseId,
  lessonId
}: YouTubeTelemetryPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    sentRef.current = new Set();
    let cancelled = false;
    let player: YTPlayer | null = null;
    let pollTimer: number | null = null;

    function clearPoll() {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function sendTelemetry(
      milestone: number,
      percent: number,
      currentTime: number,
      duration: number
    ) {
      void fetch(`/api/lessons/${lessonId}/telemetry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ milestone, percent, currentTime, duration })
      }).catch(() => {});

      if (milestone > 0) {
        trackEvent("video_milestone", {
          course_id: courseId,
          lesson_id: lessonId,
          milestone
        });
      }
    }

    function checkProgress() {
      if (!player) return;
      const duration = player.getDuration?.() ?? 0;
      const currentTime = player.getCurrentTime?.() ?? 0;
      if (!duration || duration <= 0) return;

      const percent = Math.min(100, Math.round((currentTime / duration) * 100));

      for (const milestone of MILESTONES) {
        if (percent >= milestone && !sentRef.current.has(milestone)) {
          sentRef.current.add(milestone);
          sendTelemetry(milestone, percent, currentTime, duration);
        }
      }
    }

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) return;

        // Mount into an inner node so YT.Player can safely replace it with an iframe
        containerRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        mountNode.className = "h-full w-full";
        containerRef.current.appendChild(mountNode);

        player = new YT.Player(mountNode, {
          videoId,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin
          },
          events: {
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                if (!sentRef.current.has(0)) {
                  sentRef.current.add(0);
                  const duration = player?.getDuration?.() ?? 0;
                  const currentTime = player?.getCurrentTime?.() ?? 0;
                  const percent =
                    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;
                  sendTelemetry(0, percent, currentTime, duration);
                }
                checkProgress();
                clearPoll();
                pollTimer = window.setInterval(checkProgress, 2000);
              } else if (event.data === YT.PlayerState.PAUSED) {
                checkProgress();
                clearPoll();
              } else if (event.data === YT.PlayerState.ENDED) {
                clearPoll();
                const duration = player?.getDuration?.() ?? 0;
                const highestUnsent = MILESTONES.filter((m) => !sentRef.current.has(m));
                for (const m of highestUnsent) {
                  sentRef.current.add(m);
                }
                if (highestUnsent.length > 0 || !sentRef.current.has(80)) {
                  sentRef.current.add(80);
                  sendTelemetry(80, 100, duration, duration);
                }
              }
            }
          }
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      clearPoll();
      try {
        player?.destroy();
      } catch {
        // Ignore teardown errors
      }
    };
  }, [videoId, courseId, lessonId]);

  return (
    <div
      ref={containerRef}
      className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-void [&_iframe]:h-full [&_iframe]:w-full"
    />
  );
}
