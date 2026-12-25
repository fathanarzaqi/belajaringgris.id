// Modul pengucapan audio (menggunakan /api/tts di Mode Python, atau Web Speech API di Mode GitHub Pages)
import { detectBackendMode } from "./api.js?v=4";

let currentAudio = null;

export async function speakText(text, lang = "en") {
  const cleanText = (text || "").trim();
  if (!cleanText) return;

  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  const mode = await detectBackendMode();

  if (mode.hasPythonBackend) {
    try {
      const url = `./api/tts?text=${encodeURIComponent(cleanText)}&lang=${encodeURIComponent(lang)}`;
      const audio = new Audio(url);
      currentAudio = audio;
      await audio.play();
      return;
    } catch {
      // Fallback ke Web Speech API jika gagal memutar audio server
    }
  }

  if ("speechSynthesis" in window) {
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === "id" ? "id-ID" : "en-US";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } else {
    throw new Error("Browser tidak mendukung pemutaran suara.");
  }
}
