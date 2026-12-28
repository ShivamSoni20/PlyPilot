import { useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { summaryText, type SummaryInput } from "@/lib/summary";

export function SpokenSummary({ input }: { input: SummaryInput }) {
  const player = useRef<HTMLAudioElement | null>(null);
  const request = useRef<AbortController | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "ready">(
    "idle",
  );
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      request.current?.abort();
      const audio = player.current;
      if (audio) {
        audio.onended = null;
        audio.pause();
        URL.revokeObjectURL(audio.src);
        player.current = null;
      }
    },
    [],
  );

  function stop() {
    request.current?.abort();
    player.current?.pause();
    setState(player.current ? "ready" : "idle");
  }

  async function play() {
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setState("loading");
    try {
      if (!player.current) {
        const response = await fetch("/api/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(50000),
          ]),
        });
        const data = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!response.ok || !data?.audio)
          throw Error(
            data?.error || "Audio unavailable. Your plan is still visible.",
          );
        const bytes = Uint8Array.from(atob(data.audio), (c) => c.charCodeAt(0));
        const audio = new Audio();
        audio.src = URL.createObjectURL(
          new Blob([bytes], { type: "audio/wav" }),
        );
        audio.onended = () => setState("ready");
        player.current = audio;
      }
      player.current.currentTime = 0;
      await player.current.play();
      if (!controller.signal.aborted) setState("playing");
    } catch (e) {
      if (controller.signal.aborted) return;
      setState(player.current ? "ready" : "idle");
      setError(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : "Playback failed. Try again or read the summary below.",
      );
    }
  }
  const active = state === "loading" || state === "playing";
  return (
    <section className="spoken-summary" aria-label="Confirmed plan summary">
      <div className="flex flex-wrap gap-2">
        <button className="export-button" disabled={active} onClick={play}>
          <Volume2 size={17} />{" "}
          {state === "loading"
            ? "Preparing audio…"
            : state === "ready"
              ? "Replay"
              : "Read plan aloud"}
        </button>
        <button disabled={!active} onClick={stop}>
          <Square size={15} /> Stop
        </button>
      </div>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      <p lang={input.language === "en" ? "en-IN" : "hi-IN"}>
        {summaryText(input)}
      </p>
    </section>
  );
}
