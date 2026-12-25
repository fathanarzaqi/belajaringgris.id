// Modul komunikasi API (otomatis mendeteksi Mode Server Python atau Mode GitHub Pages Statis)
import { translateInBrowser } from "./fallback-translator.js?v=4";

const VOCAB_STORAGE_KEY = "belajaringgris_saved_vocab_v1";
let backendCheckPromise = null;
let cachedBackendInfo = null;

export async function detectBackendMode() {
  if (cachedBackendInfo) return cachedBackendInfo;
  if (backendCheckPromise) return backendCheckPromise;

  backendCheckPromise = (async () => {
    if (window.location.hostname.endsWith("github.io")) {
      cachedBackendInfo = {
        hasPythonBackend: false,
        mobileUrl: window.location.href,
      };
      return cachedBackendInfo;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const resp = await fetch("./api/health", { signal: controller.signal });
      const contentType = resp.headers.get("content-type") || "";
      if (resp.ok && contentType.includes("application/json")) {
        const data = await resp.json();
        if (data && data.ok) {
          cachedBackendInfo = {
            hasPythonBackend: true,
            mobileUrl: data.mobile_url || window.location.href,
          };
          return cachedBackendInfo;
        }
      }
    } catch {
      // Tidak ada server Python (misalnya sedang dibuka di GitHub Pages)
    } finally {
      clearTimeout(timer);
    }

    cachedBackendInfo = {
      hasPythonBackend: false,
      mobileUrl: window.location.href,
    };
    return cachedBackendInfo;
  })();

  return backendCheckPromise;
}

export async function translateSentence(text, source = "id", target = "en", signal) {
  const mode = await detectBackendMode();

  if (mode.hasPythonBackend) {
    const response = await fetch("./api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, source, target }),
      signal,
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Gagal menerjemahkan kalimat.");
    }
    return data;
  }

  return translateInBrowser(text, source, target, signal);
}

export async function fetchLessons() {
  const mode = await detectBackendMode();
  const url = mode.hasPythonBackend ? "./api/lessons" : "./data/lessons.json";
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Gagal memuat materi belajar.");
  }

  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && data.ok && Array.isArray(data.lessons)) return data.lessons;
  throw new Error("Format materi belajar tidak valid.");
}

export async function fetchGrammar() {
  const mode = await detectBackendMode();
  const url = mode.hasPythonBackend ? "./api/grammar" : "./data/grammar.json";
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Gagal memuat materi grammar.");
  }

  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && data.ok && Array.isArray(data.grammar)) return data.grammar;
  throw new Error("Format materi grammar tidak valid.");
}

function readLocalVocab() {
  try {
    const raw = localStorage.getItem(VOCAB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalVocab(items) {
  localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(items));
}

export async function fetchSavedVocab() {
  const mode = await detectBackendMode();
  if (mode.hasPythonBackend) {
    const response = await fetch("./api/vocab");
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error("Gagal memuat daftar kosakata.");
    }
    return data.items;
  }

  let items = readLocalVocab();
  if (items === null) {
    try {
      const seedResp = await fetch("./data/saved_vocab.json");
      items = seedResp.ok ? await seedResp.json() : [];
    } catch {
      items = [];
    }
    writeLocalVocab(items);
  }
  return items;
}

export async function saveVocabItem({ indonesian, english, note = "" }) {
  const mode = await detectBackendMode();
  if (mode.hasPythonBackend) {
    const response = await fetch("./api/vocab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ indonesian, english, note }),
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Gagal menyimpan kosakata.");
    }
    return data.item;
  }

  const idClean = (indonesian || "").trim();
  const enClean = (english || "").trim();
  if (!idClean || !enClean) {
    throw new Error("Kalimat Indonesia dan Inggris wajib diisi.");
  }

  const items = readLocalVocab() || [];
  const existing = items.find(
    (item) =>
      item.indonesian.toLowerCase() === idClean.toLowerCase() &&
      item.english.toLowerCase() === enClean.toLowerCase()
  );
  if (existing) return existing;

  const entry = {
    id: Math.random().toString(36).slice(2, 10),
    indonesian: idClean,
    english: enClean,
    note: (note || "").trim(),
    created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
  };
  items.unshift(entry);
  writeLocalVocab(items);
  return entry;
}

export async function deleteVocabItem(id) {
  const mode = await detectBackendMode();
  if (mode.hasPythonBackend) {
    const response = await fetch(`./api/vocab/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Gagal menghapus kosakata.");
    }
    return;
  }

  const items = readLocalVocab() || [];
  const filtered = items.filter((item) => item.id !== id);
  writeLocalVocab(filtered);
}
