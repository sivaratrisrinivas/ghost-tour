"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noop = () => () => {};
const supported = () => "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/**
 * R15.1, R15.2: reads one stop's area and its validated Look and Ask text, nothing else.
 * Not rendered on the server or where the Web Speech API is missing. A second tap stops it.
 */
export default function ReadAloud({ area, look, ask }: { area: string; look: string; ask: string }) {
  const ok = useSyncExternalStore(noop, supported, () => false);
  const [speaking, setSpeaking] = useState(false);

  // Leaving the page stops the voice.
  useEffect(() => () => {
    if (supported()) window.speechSynthesis.cancel();
  }, []);

  if (!ok) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    synth.cancel(); // one voice at a time, across stops too
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(`${area}. Look: ${look} Ask: ${ask}`);
    u.lang = "en-US";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      data-print="hide"
      className="press mt-5 -ml-1 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-[15px] font-medium text-accent hover:text-accent-hover"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 10v4h4l5 4V6L8 10H4Z" />
        {speaking ? <path d="M17 9l4 6M21 9l-4 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
      </svg>
      {speaking ? "Stop reading" : "Read this stop"}
    </button>
  );
}
