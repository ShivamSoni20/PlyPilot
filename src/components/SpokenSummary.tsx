import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { summaryText, type SummaryInput } from "@/lib/summary";

export function SpokenSummary({ input }: { input: SummaryInput }) {
  const [audio, setAudio] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function generate() {
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(50_000),
        ]),
      });
      const data = await response.json();
      if (!response.ok || typeof data.audio !== "string")
        throw Error(data.error || "Summary unavailable.");
      setAudio("data:audio/wav;base64," + data.audio);
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof Error ? error.message : "Summary unavailable.",
        );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  return (
    <details className="spoken-summary">
      <summary>
        <Volume2 size={17} aria-hidden="true" /> Spoken purchase summary
      </summary>
      <p lang={input.language === "en" ? "en-IN" : "hi-IN"}>
        {summaryText(input)}
      </p>
      {audio ? (
        <audio controls src={audio} aria-label="Purchase summary audio" />
      ) : (
        <button type="button" disabled={loading} onClick={generate}>
          {loading ? "Preparing audio…" : "Generate audio"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
