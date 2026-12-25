import { deleteVocabItem, detectBackendMode, fetchSavedVocab } from "./api.js?v=4";
import { initGrammar } from "./grammar.js?v=4";
import { initLessonsAndQuiz } from "./lessons.js?v=4";
import { speakText } from "./speech.js?v=4";
import { initTranslator } from "./translator.js?v=4";

const HISTORY_STORAGE_KEY = "belajaringgris_recent_history_v1";
const STARTER_HISTORY = [
  {
    indonesian: "Saya ingin belajar bahasa Inggris setiap hari.",
    english: "I want to learn English every day.",
  },
  {
    indonesian: "Senang bertemu denganmu hari ini.",
    english: "Nice to meet you today.",
  },
  {
    indonesian: "Di mana kedai kopi terdekat?",
    english: "Where is the nearest coffee shop?",
  },
];

const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2400);
}

// Navigasi Tab
function switchTab(tabName) {
  const navButtons = document.querySelectorAll(".nav-btn[data-tab]");
  const panels = document.querySelectorAll(".tab-panel");
  const targetId = `tab-${tabName}`;

  navButtons.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  panels.forEach((p) => p.classList.toggle("active", p.id === targetId));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn[data-tab]");
  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  const navQuickSpeakBtn = document.getElementById("navQuickSpeakBtn");
  if (navQuickSpeakBtn) {
    navQuickSpeakBtn.addEventListener("click", () => {
      const dailyEn = document.getElementById("dailyPhraseEn")?.textContent || "Hello";
      speakText(dailyEn, "en").catch((err) => showToast(err.message));
    });
  }
}

// Tema gelap / terang
function initTheme() {
  const themeBtn = document.getElementById("themeToggleBtn");
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀️";
  }

  themeBtn.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    themeBtn.textContent = isDark ? "☀️" : "🌙";
    localStorage.setItem("theme", isDark ? "dark" : "light");
  });
}

// Info mode akses (GitHub Pages tanpa IP atau Python Lokal)
async function initAccessBanner() {
  const modeBadge = document.getElementById("modeBadge");
  const urlText = document.getElementById("mobileUrlText");
  const copyBtn = document.getElementById("copyUrlBtn");
  const savedSubtitle = document.getElementById("savedSubtitle");

  const mode = await detectBackendMode();
  if (mode.hasPythonBackend) {
    modeBadge.textContent = "Python Lokal";
    urlText.textContent = mode.mobileUrl;
    savedSubtitle.textContent = "Tersimpan di server Python lokal (sinkron di jaringan yang sama).";
  } else {
    modeBadge.textContent = "Akses HP via GitHub";
    urlText.textContent = window.location.hostname || "GitHub Pages";
    savedSubtitle.textContent = "Tersimpan langsung di browser HP/PC Anda (localStorage).";
  }

  copyBtn.addEventListener("click", async () => {
    try {
      const targetLink = mode.hasPythonBackend ? mode.mobileUrl : window.location.href;
      await navigator.clipboard.writeText(targetLink);
      showToast("Link web berhasil disalin!");
    } catch {
      showToast("Salin link dari address bar browser.");
    }
  });
}

// Riwayat Terjemahan Terbaru ("Aktivitas Terakhir")
function loadRecentHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(STARTER_HISTORY));
      return [...STARTER_HISTORY];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [...STARTER_HISTORY];
  }
}

function addRecentHistory(entry) {
  const items = loadRecentHistory().filter(
    (item) => item.indonesian.toLowerCase() !== entry.indonesian.toLowerCase()
  );
  items.unshift(entry);
  const trimmed = items.slice(0, 6);
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  return trimmed;
}

function renderRecentHistory(onUseHistoryItem) {
  const listEl = document.getElementById("recentHistoryList");
  const statTranslateCountEl = document.getElementById("statTranslateCount");
  const items = loadRecentHistory();

  if (statTranslateCountEl) {
    statTranslateCountEl.textContent = String(items.length);
  }

  listEl.innerHTML = "";
  if (items.length === 0) {
    listEl.innerHTML = `<p class="muted">Belum ada riwayat. Ketik kalimat di atas untuk mulai menerjemahkan.</p>`;
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const avatar = document.createElement("div");
    avatar.className = "history-avatar";
    avatar.textContent = (item.english[0] || "E").toUpperCase();

    const textWrap = document.createElement("div");
    textWrap.className = "history-text";

    const enEl = document.createElement("div");
    enEl.className = "history-en";
    enEl.textContent = item.english;

    const idEl = document.createElement("div");
    idEl.className = "history-id";
    idEl.textContent = item.indonesian;

    textWrap.append(enEl, idEl);

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = "mini-icon-btn";
    speakBtn.title = "Dengarkan";
    speakBtn.textContent = "🔊";
    speakBtn.addEventListener("click", () => {
      speakText(item.english, "en").catch((err) => showToast(err.message));
    });

    const useBtn = document.createElement("button");
    useBtn.type = "button";
    useBtn.className = "mini-icon-btn";
    useBtn.title = "Muat ke penerjemah";
    useBtn.textContent = "↩️";
    useBtn.addEventListener("click", () => {
      if (onUseHistoryItem) onUseHistoryItem(item.indonesian);
    });

    actions.append(speakBtn, useBtn);
    row.append(avatar, textWrap, actions);
    listEl.appendChild(row);
  });
}

// Daftar Kosakata Tersimpan
async function loadAndRenderSavedVocab() {
  const savedListEl = document.getElementById("savedList");
  const statSavedCountEl = document.getElementById("statSavedCount");
  savedListEl.innerHTML = `<p class="muted">Memuat kosakata tersimpan...</p>`;

  try {
    const items = await fetchSavedVocab();
    if (statSavedCountEl) {
      statSavedCountEl.textContent = String(items.length);
    }

    savedListEl.innerHTML = "";
    if (items.length === 0) {
      savedListEl.innerHTML = `<div class="card"><p class="muted">Belum ada kosakata tersimpan. Terjemahkan kalimat lalu tekan tombol <strong>Simpan</strong>.</p></div>`;
      return;
    }

    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "phrase-card";

      const idEl = document.createElement("div");
      idEl.className = "phrase-id";
      idEl.textContent = item.indonesian;

      const enEl = document.createElement("div");
      enEl.className = "phrase-en";
      enEl.textContent = item.english;

      card.append(idEl, enEl);

      if (item.note) {
        const noteEl = document.createElement("div");
        noteEl.className = "phrase-tip";
        noteEl.textContent = `📝 ${item.note}`;
        card.appendChild(noteEl);
      }

      const actionsEl = document.createElement("div");
      actionsEl.className = "phrase-actions";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "btn btn-sm btn-outline";
      speakBtn.textContent = "🔊 Dengarkan";
      speakBtn.addEventListener("click", () => {
        speakText(item.english, "en").catch((err) => showToast(err.message));
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-sm btn-danger";
      deleteBtn.textContent = "Hapus";
      deleteBtn.addEventListener("click", async () => {
        try {
          await deleteVocabItem(item.id);
          showToast("Kosakata dihapus.");
          loadAndRenderSavedVocab();
        } catch (err) {
          showToast(err.message);
        }
      });

      actionsEl.append(speakBtn, deleteBtn);
      card.appendChild(actionsEl);
      savedListEl.appendChild(card);
    });
  } catch (err) {
    savedListEl.innerHTML = `<p class="muted">${err.message}</p>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  initNavigation();
  initTheme();
  initAccessBanner();

  let lessonsApi = null;

  const translatorApi = initTranslator({
    showToast,
    onVocabSaved: loadAndRenderSavedVocab,
    onTranslated: (entry) => {
      addRecentHistory(entry);
      renderRecentHistory((text) => translatorApi.fillAndTranslate(text));
    },
  });

  // Hubungkan Grid Menu Cepat ke Tab & Topik Materi langsung tanpa menunggu fetch selesai
  document.querySelectorAll("[data-goto-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (lessonsApi) lessonsApi.selectCategoryById(btn.dataset.gotoLesson);
      switchTab("lessons");
    });
  });

  document.querySelectorAll("[data-goto-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.gotoTab);
    });
  });

  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener("click", () => {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([]));
      renderRecentHistory((text) => translatorApi.fillAndTranslate(text));
      showToast("Riwayat dibersihkan.");
    });
  }

  renderRecentHistory((text) => translatorApi.fillAndTranslate(text));

  await Promise.allSettled([
    initLessonsAndQuiz({
      showToast,
      onVocabSaved: loadAndRenderSavedVocab,
      onSelectDailyPhrase: (indonesian) => {
        switchTab("translate");
        translatorApi.fillAndTranslate(indonesian);
      },
    }).then((api) => {
      lessonsApi = api;
    }),
    initGrammar({
      showToast,
      onVocabSaved: loadAndRenderSavedVocab,
    }),
    loadAndRenderSavedVocab(),
  ]);
});
