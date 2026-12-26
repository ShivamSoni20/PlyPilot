import { useEffect, useRef, useState } from "react";
import { Mic, Square, Upload } from "lucide-react";
import { convert } from "@/lib/audio";

export default function Voice({
  disabled,
  busy,
  send,
  fail,
}: {
  disabled: boolean;
  busy: (state: string) => void;
  send: (f: File) => Promise<void>;
  fail: (s: string) => void;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [seconds, setSeconds] = useState(0);
  useEffect(
    () => () => {
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  async function processClip(file: Blob) {
    busy("Transcribing");
    try {
      await send(await convert(file));
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to read audio.");
    } finally {
      busy("");
    }
  }
  async function record() {
    if (recorder.current) {
      recorder.current.stop();
      return;
    }
    busy("Microphone");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onerror = () => {
        chunks.length = 0;
        fail("Recording failed. Please try again.");
      };
      r.onstop = () => {
        clearInterval(timer);
        r.stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        setSeconds(0);
        if (chunks.length)
          void processClip(new Blob(chunks, { type: r.mimeType }));
        else busy("");
      };
      r.start();
      recorder.current = r;
      setSeconds(1);
      const start = Date.now();
      const timer = setInterval(() => {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        setSeconds(elapsed + 1);
        if (elapsed >= 28 && r.state === "recording") r.stop();
      }, 250);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail("Allow microphone access on localhost or HTTPS, or upload audio.");
      busy("");
    }
  }
  return (
    <div className="voice-controls">
      <button
        type="button"
        className="record"
        disabled={disabled && !seconds}
        onClick={record}
      >
        <span className="voice-icon">
          {seconds ? (
            <Square size={22} fill="currentColor" />
          ) : (
            <Mic size={25} />
          )}
        </span>
        {seconds ? "Stop recording · " + seconds + "s" : "Speak measurements"}
        <span className="voice-wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => picker.current?.click()}
      >
        <Upload size={16} />
        Upload audio
      </button>
      <input
        ref={picker}
        hidden
        type="file"
        accept=".wav,.mp3,.webm,.ogg,.m4a,.flac"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void processClip(f);
        }}
      />
    </div>
  );
}
