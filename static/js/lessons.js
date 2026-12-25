import { fetchLessons, saveVocabItem } from "./api.js?v=4";
import { speakText } from "./speech.js?v=4";

export async function initLessonsAndQuiz({ showToast, onVocabSaved, onSelectDailyPhrase }) {
  const categoryTabsEl = document.getElementById("lessonCategoryTabs");
  const lessonListEl = document.getElementById("lessonList");
  const quizBodyEl = document.getElementById("quizBody");
  const quizScoreEl = document.getElementById("quizScore");
  const quizTotalEl = document.getElementById("quizTotal");
  const dailyPhraseEnEl = document.getElementById("dailyPhraseEn");
  const dailyPhraseIdEl = document.getElementById("dailyPhraseId");
  const dailySpeakBtn = document.getElementById("dailySpeakBtn");
  const dailyUseBtn = document.getElementById("dailyUseBtn");

  let lessons = [];
  let activeCategoryIndex = 0;

  try {
    lessons = await fetchLessons();
  } catch (err) {
    lessonListEl.innerHTML = `<p class="muted">${err.message}</p>`;
    quizBodyEl.innerHTML = `<p class="muted">${err.message}</p>`;
    return { selectCategoryById: () => {} };
  }

  function renderLessons() {
    categoryTabsEl.innerHTML = "";
    lessonListEl.innerHTML = "";

    lessons.forEach((cat, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-pill ${index === activeCategoryIndex ? "active" : ""}`;
      btn.textContent = cat.title;
      btn.addEventListener("click", () => {
        activeCategoryIndex = index;
        renderLessons();
      });
      categoryTabsEl.appendChild(btn);
    });

    const current = lessons[activeCategoryIndex];
    if (!current) return;

    current.phrases.forEach((phrase) => {
      const card = document.createElement("article");
      card.className = "phrase-card";

      const idEl = document.createElement("div");
      idEl.className = "phrase-id";
      idEl.textContent = phrase.id;

      const enEl = document.createElement("div");
      enEl.className = "phrase-en";
      enEl.textContent = phrase.en;

      const tipEl = document.createElement("div");
      tipEl.className = "phrase-tip";
      tipEl.textContent = `💡 ${phrase.tip}`;

      const actionsEl = document.createElement("div");
      actionsEl.className = "phrase-actions";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "btn btn-sm btn-outline";
      speakBtn.textContent = "🔊 Dengarkan";
      speakBtn.addEventListener("click", async () => {
        try {
          await speakText(phrase.en, "en");
        } catch (err) {
          showToast(err.message);
        }
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-sm btn-primary";
      saveBtn.textContent = "⭐ Simpan";
      saveBtn.addEventListener("click", async () => {
        try {
          await saveVocabItem({
            indonesian: phrase.id,
            english: phrase.en,
            note: phrase.tip,
          });
          showToast("Kalimat disimpan ke kosakata!");
          if (onVocabSaved) onVocabSaved();
        } catch (err) {
          showToast(err.message);
        }
      });

      actionsEl.append(speakBtn, saveBtn);
      card.append(idEl, enEl, tipEl, actionsEl);
      lessonListEl.appendChild(card);
    });
  }

  const allPhrases = lessons.flatMap((cat) => cat.phrases || []);

  // Isi Banner Frasa Pilihan Hari Ini
  if (allPhrases.length > 0 && dailyPhraseEnEl && dailyPhraseIdEl) {
    const dayIndex = new Date().getDate() % allPhrases.length;
    const featured = allPhrases[dayIndex];
    dailyPhraseEnEl.textContent = featured.en;
    dailyPhraseIdEl.textContent = featured.id;

    if (dailySpeakBtn) {
      dailySpeakBtn.addEventListener("click", () => {
        speakText(featured.en, "en").catch((err) => showToast(err.message));
      });
    }

    if (dailyUseBtn) {
      dailyUseBtn.addEventListener("click", () => {
        if (onSelectDailyPhrase) onSelectDailyPhrase(featured.id);
      });
    }
  }

  // Kuis acak dari semua frasa materi
  let score = 0;
  let totalAnswered = 0;

  function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderQuizQuestion() {
    if (allPhrases.length < 4) {
      quizBodyEl.innerHTML = `<p class="muted">Tambahkan minimal 4 kalimat di data/lessons.json untuk kuis.</p>`;
      return;
    }

    const picked = shuffle(allPhrases);
    const target = picked[0];
    const options = shuffle(picked.slice(0, 4));
    let answered = false;

    quizBodyEl.innerHTML = "";

    const promptLabel = document.createElement("p");
    promptLabel.className = "muted";
    promptLabel.textContent = "Apa bahasa Inggris dari kalimat ini?";

    const questionEl = document.createElement("div");
    questionEl.className = "quiz-question";
    questionEl.textContent = `"${target.id}"`;

    const optionsEl = document.createElement("div");
    optionsEl.className = "quiz-options";

    const feedbackEl = document.createElement("div");
    feedbackEl.className = "quiz-feedback hidden";

    const feedbackText = document.createElement("span");

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-sm btn-primary";
    nextBtn.textContent = "Soal Berikutnya →";
    nextBtn.addEventListener("click", renderQuizQuestion);

    feedbackEl.append(feedbackText, nextBtn);

    options.forEach((opt) => {
      const optBtn = document.createElement("button");
      optBtn.type = "button";
      optBtn.className = "quiz-option";
      optBtn.textContent = opt.en;

      optBtn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        totalAnswered += 1;

        const isCorrect = opt.en === target.en;
        if (isCorrect) {
          score += 1;
          optBtn.classList.add("correct");
          feedbackText.textContent = "Benar! Bagus sekali.";
        } else {
          optBtn.classList.add("wrong");
          feedbackText.textContent = `Kurang tepat. Jawaban: "${target.en}"`;
          Array.from(optionsEl.children).forEach((btn) => {
            if (btn.textContent === target.en) btn.classList.add("correct");
          });
        }

        quizScoreEl.textContent = String(score);
        quizTotalEl.textContent = String(totalAnswered);
        feedbackEl.classList.remove("hidden");
        speakText(target.en, "en").catch(() => {});
      });

      optionsEl.appendChild(optBtn);
    });

    quizBodyEl.append(promptLabel, questionEl, optionsEl, feedbackEl);
  }

  renderLessons();
  renderQuizQuestion();

  return {
    selectCategoryById(categoryId) {
      const foundIdx = lessons.findIndex((cat) => cat.id === categoryId);
      if (foundIdx >= 0) {
        activeCategoryIndex = foundIdx;
        renderLessons();
      }
    },
  };
}
