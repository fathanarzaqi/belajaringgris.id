import { saveVocabItem, translateSentence } from "./api.js?v=4";
import { speakText } from "./speech.js?v=4";

export function initTranslator({ showToast, onVocabSaved, onTranslated }) {
  const sourceInput = document.getElementById("sourceInput");
  const charCount = document.getElementById("charCount");
  const clearInputBtn = document.getElementById("clearInputBtn");
  const translateNowBtn = document.getElementById("translateNowBtn");
  const swapLangBtn = document.getElementById("swapLangBtn");
  const sourceLangLabel = document.getElementById("sourceLangLabel");
  const targetLangLabel = document.getElementById("targetLangLabel");
  const translateStatus = document.getElementById("translateStatus");
  const translatedOutput = document.getElementById("translatedOutput");
  const speakResultBtn = document.getElementById("speakResultBtn");
  const copyResultBtn = document.getElementById("copyResultBtn");
  const saveVocabBtn = document.getElementById("saveVocabBtn");
  const learningTipsBox = document.getElementById("learningTipsBox");
  const learningTipsList = document.getElementById("learningTipsList");
  const quickChips = document.querySelectorAll(".chip");

  let sourceLang = "id";
  let targetLang = "en";
  let debounceTimer = null;
  let activeController = null;
  let lastResult = null;

  function updateLangLabels() {
    sourceLangLabel.textContent = sourceLang === "id" ? "🇮🇩 Indonesia" : "🇬🇧 Inggris";
    targetLangLabel.textContent = targetLang === "en" ? "🇬🇧 Inggris" : "🇮🇩 Indonesia";
    sourceInput.placeholder =
      sourceLang === "id"
        ? "Ketik kalimat Indonesia di sini... otomatis jadi bahasa Inggris"
        : "Type an English sentence here... automatic Indonesian translation";
  }

  function resetOutput() {
    lastResult = null;
    translatedOutput.textContent =
      targetLang === "en"
        ? "Hasil bahasa Inggris akan muncul otomatis saat Anda mengetik..."
        : "Hasil bahasa Indonesia akan muncul otomatis saat Anda mengetik...";
    translatedOutput.classList.add("placeholder");
    translateStatus.textContent = "Siap";
    speakResultBtn.disabled = true;
    copyResultBtn.disabled = true;
    saveVocabBtn.disabled = true;
    learningTipsBox.classList.add("hidden");
    learningTipsList.innerHTML = "";
  }

  function renderTips(tips) {
    if (!tips || tips.length === 0) {
      learningTipsBox.classList.add("hidden");
      learningTipsList.innerHTML = "";
      return;
    }

    learningTipsList.innerHTML = "";
    tips.forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      learningTipsList.appendChild(li);
    });
    learningTipsBox.classList.remove("hidden");
  }

  async function runTranslate() {
    const text = sourceInput.value.trim();
    if (!text) {
      resetOutput();
      return;
    }

    if (activeController) {
      activeController.abort();
    }
    activeController = new AbortController();
    translateStatus.textContent = "Menerjemahkan...";

    try {
      const data = await translateSentence(text, sourceLang, targetLang, activeController.signal);
      lastResult = data;
      translatedOutput.textContent = data.translated_text;
      translatedOutput.classList.remove("placeholder");
      translateStatus.textContent =
        data.provider === "offline_dictionary" ? "Kamus Offline" : "Otomatis ✓";

      speakResultBtn.disabled = false;
      copyResultBtn.disabled = false;
      saveVocabBtn.disabled = false;
      renderTips(data.tips);

      if (onTranslated) {
        onTranslated({
          indonesian: data.source_lang === "id" ? data.source_text : data.translated_text,
          english: data.target_lang === "en" ? data.translated_text : data.source_text,
        });
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      translateStatus.textContent = "Gagal";
      translatedOutput.textContent = err.message;
      translatedOutput.classList.add("placeholder");
      speakResultBtn.disabled = true;
      copyResultBtn.disabled = true;
      saveVocabBtn.disabled = true;
      learningTipsBox.classList.add("hidden");
    }
  }

  function fillAndTranslate(indonesianText) {
    sourceLang = "id";
    targetLang = "en";
    updateLangLabels();
    sourceInput.value = indonesianText;
    charCount.textContent = `${indonesianText.length} karakter`;
    clearTimeout(debounceTimer);
    runTranslate();
    sourceInput.focus();
  }

  sourceInput.addEventListener("input", () => {
    const len = sourceInput.value.length;
    charCount.textContent = `${len} karakter`;

    clearTimeout(debounceTimer);
    if (!sourceInput.value.trim()) {
      if (activeController) activeController.abort();
      resetOutput();
      return;
    }

    translateStatus.textContent = "Mengetik...";
    debounceTimer = setTimeout(runTranslate, 450);
  });

  translateNowBtn.addEventListener("click", () => {
    clearTimeout(debounceTimer);
    runTranslate();
  });

  clearInputBtn.addEventListener("click", () => {
    clearTimeout(debounceTimer);
    if (activeController) activeController.abort();
    sourceInput.value = "";
    charCount.textContent = "0 karakter";
    resetOutput();
    sourceInput.focus();
  });

  swapLangBtn.addEventListener("click", () => {
    const previousTranslated = lastResult ? lastResult.translated_text : "";
    [sourceLang, targetLang] = [targetLang, sourceLang];
    updateLangLabels();

    if (previousTranslated) {
      sourceInput.value = previousTranslated;
      charCount.textContent = `${previousTranslated.length} karakter`;
      runTranslate();
    } else {
      resetOutput();
    }
  });

  quickChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      fillAndTranslate(chip.dataset.sample || "");
    });
  });

  speakResultBtn.addEventListener("click", async () => {
    if (!lastResult) return;
    try {
      await speakText(lastResult.translated_text, lastResult.target_lang);
    } catch (err) {
      showToast(err.message);
    }
  });

  copyResultBtn.addEventListener("click", async () => {
    if (!lastResult) return;
    try {
      await navigator.clipboard.writeText(lastResult.translated_text);
      showToast("Hasil terjemahan disalin.");
    } catch {
      showToast("Gagal menyalin teks.");
    }
  });

  saveVocabBtn.addEventListener("click", async () => {
    if (!lastResult) return;
    const indonesian =
      lastResult.source_lang === "id" ? lastResult.source_text : lastResult.translated_text;
    const english =
      lastResult.target_lang === "en" ? lastResult.translated_text : lastResult.source_text;
    const note = (lastResult.tips && lastResult.tips[0]) || "";

    try {
      await saveVocabItem({ indonesian, english, note });
      showToast("Tersimpan ke daftar kosakata!");
      if (onVocabSaved) onVocabSaved();
    } catch (err) {
      showToast(err.message);
    }
  });

  updateLangLabels();
  resetOutput();

  return { fillAndTranslate };
}
