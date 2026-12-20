import { deleteVocabItem, detectBackendMode, fetchSavedVocab } from "./api.js";
import { initLessonsAndQuiz } from "./lessons.js";
import { speakText } from "./speech.js";
import { initTranslator } from "./translator.js";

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
function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const panels = document.querySelectorAll(".tab-panel");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = `tab-${btn.dataset.tab}`;

      navButtons.forEach((b) => b.classList.toggle("active", b === btn));
      panels.forEach((p) => p.classList.toggle("active", p.id === targetId));
    });
  });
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
    modeBadge.textContent = "Mode Python (Lokal)";
    urlText.textContent = mode.mobileUrl;
    savedSubtitle.textContent = "Tersimpan di server Python lokal (sinkron di jaringan yang sama).";
  } else {
    modeBadge.textContent = "Akses HP via GitHub";
    urlText.textContent = window.location.href;
    savedSubtitle.textContent = "Tersimpan langsung di browser HP/PC Anda (localStorage).";
  }

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(urlText.textContent.trim());
      showToast("Link berhasil disalin!");
    } catch {
      showToast("Salin manual alamat di samping.");
    }
  });
}

// Daftar Kosakata Tersimpan
async function loadAndRenderSavedVocab() {
  const savedListEl = document.getElementById("savedList");
  savedListEl.innerHTML = `<p class="muted">Memuat kosakata tersimpan...</p>`;

  try {
    const items = await fetchSavedVocab();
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

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initTheme();
  initAccessBanner();

  initTranslator({
    showToast,
    onVocabSaved: loadAndRenderSavedVocab,
  });

  initLessonsAndQuiz({
    showToast,
    onVocabSaved: loadAndRenderSavedVocab,
  });

  loadAndRenderSavedVocab();
});
