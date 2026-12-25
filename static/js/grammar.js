import { fetchGrammar, saveVocabItem } from "./api.js?v=4";
import { speakText } from "./speech.js?v=4";

export async function initGrammar({ showToast, onVocabSaved }) {
  const categoryTabsEl = document.getElementById("grammarCategoryTabs");
  const grammarListEl = document.getElementById("grammarList");
  const practiceBodyEl = document.getElementById("grammarPracticeBody");
  const scoreEl = document.getElementById("grammarScore");
  const totalEl = document.getElementById("grammarTotal");

  let topics = [];
  let activeCategory = "Semua";

  try {
    topics = await fetchGrammar();
  } catch (err) {
    grammarListEl.innerHTML = `<p class="muted">${err.message}</p>`;
    practiceBodyEl.innerHTML = `<p class="muted">${err.message}</p>`;
    return;
  }

  const categories = ["Semua", ...new Set(topics.map((t) => t.category))];

  function renderCategoryTabs() {
    categoryTabsEl.innerHTML = "";
    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-pill ${cat === activeCategory ? "active" : ""}`;
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderCategoryTabs();
        renderTopics();
      });
      categoryTabsEl.appendChild(btn);
    });
  }

  function renderTopics() {
    grammarListEl.innerHTML = "";
    const filtered =
      activeCategory === "Semua"
        ? topics
        : topics.filter((t) => t.category === activeCategory);

    filtered.forEach((topic) => {
      const card = document.createElement("article");
      card.className = "card grammar-card";

      // Header judul & level
      const head = document.createElement("div");
      head.className = "grammar-head";

      const titleWrap = document.createElement("div");
      const titleEl = document.createElement("h3");
      titleEl.className = "grammar-title";
      titleEl.textContent = topic.title;

      const summaryEl = document.createElement("p");
      summaryEl.className = "muted";
      summaryEl.style.margin = "0";
      summaryEl.textContent = topic.summary;

      titleWrap.append(titleEl, summaryEl);

      const levelBadge = document.createElement("span");
      levelBadge.className = "level-badge";
      levelBadge.textContent = `${topic.category} • ${topic.level}`;

      head.append(titleWrap, levelBadge);
      card.appendChild(head);

      // Rumus / Pola
      const formulaEl = document.createElement("div");
      formulaEl.className = "grammar-formula";
      formulaEl.textContent = `📐 Pola: ${topic.formula}`;
      card.appendChild(formulaEl);

      // Aturan singkat
      if (topic.rules && topic.rules.length > 0) {
        const rulesList = document.createElement("ul");
        rulesList.className = "grammar-rules";
        topic.rules.forEach((rule) => {
          const li = document.createElement("li");
          li.textContent = rule;
          rulesList.appendChild(li);
        });
        card.appendChild(rulesList);
      }

      // Contoh kalimat
      if (topic.examples && topic.examples.length > 0) {
        const examplesWrap = document.createElement("div");
        examplesWrap.className = "grammar-examples";

        topic.examples.forEach((ex) => {
          const row = document.createElement("div");
          row.className = "grammar-ex-row";

          const textWrap = document.createElement("div");
          const enEl = document.createElement("div");
          enEl.className = "grammar-ex-en";
          enEl.textContent = ex.en;

          const idEl = document.createElement("div");
          idEl.className = "grammar-ex-id";
          idEl.textContent = ex.id;
          textWrap.append(enEl, idEl);

          const actions = document.createElement("div");
          actions.className = "grammar-ex-actions";

          const speakBtn = document.createElement("button");
          speakBtn.type = "button";
          speakBtn.className = "mini-icon-btn";
          speakBtn.title = "Dengarkan";
          speakBtn.textContent = "🔊";
          speakBtn.addEventListener("click", () => {
            speakText(ex.en, "en").catch((err) => showToast(err.message));
          });

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "mini-icon-btn";
          saveBtn.title = "Simpan ke kosakata";
          saveBtn.textContent = "⭐";
          saveBtn.addEventListener("click", async () => {
            try {
              await saveVocabItem({
                indonesian: ex.id,
                english: ex.en,
                note: `Grammar: ${topic.title}`,
              });
              showToast("Contoh kalimat disimpan!");
              if (onVocabSaved) onVocabSaved();
            } catch (err) {
              showToast(err.message);
            }
          });

          actions.append(speakBtn, saveBtn);
          row.append(textWrap, actions);
          examplesWrap.appendChild(row);
        });

        card.appendChild(examplesWrap);
      }

      // Kesalahan umum yang sering terjadi
      if (topic.mistake) {
        const mistakeBox = document.createElement("div");
        mistakeBox.className = "mistake-box";

        const wrongEl = document.createElement("div");
        wrongEl.className = "mistake-wrong";
        wrongEl.textContent = `❌ Salah: ${topic.mistake.wrong}`;

        const rightEl = document.createElement("div");
        rightEl.className = "mistake-right";
        rightEl.textContent = `✅ Benar: ${topic.mistake.right}`;

        const whyEl = document.createElement("div");
        whyEl.className = "muted";
        whyEl.textContent = topic.mistake.why;

        mistakeBox.append(wrongEl, rightEl, whyEl);
        card.appendChild(mistakeBox);
      }

      grammarListEl.appendChild(card);
    });
  }

  // Latihan soal Grammar interaktif
  const allQuestions = topics.flatMap((topic) =>
    (topic.quiz || []).map((q) => ({ ...q, topicTitle: topic.title }))
  );

  let score = 0;
  let totalAnswered = 0;
  let questionIndex = 0;

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let shuffledPool = shuffle(allQuestions);

  function renderPracticeQuestion() {
    if (shuffledPool.length === 0) {
      practiceBodyEl.innerHTML = `<p class="muted">Belum ada soal latihan grammar.</p>`;
      return;
    }

    if (questionIndex >= shuffledPool.length) {
      shuffledPool = shuffle(allQuestions);
      questionIndex = 0;
    }

    const current = shuffledPool[questionIndex];
    questionIndex += 1;
    let answered = false;

    practiceBodyEl.innerHTML = "";

    const topicLabel = document.createElement("p");
    topicLabel.className = "muted";
    topicLabel.textContent = `Topik: ${current.topicTitle}`;

    const qEl = document.createElement("div");
    qEl.className = "quiz-question";
    qEl.textContent = current.question;

    const optionsEl = document.createElement("div");
    optionsEl.className = "quiz-options";

    const explainEl = document.createElement("div");
    explainEl.className = "grammar-explain hidden";

    const feedbackEl = document.createElement("div");
    feedbackEl.className = "quiz-feedback hidden";

    const feedbackText = document.createElement("span");
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-sm btn-primary";
    nextBtn.textContent = "Soal Berikutnya →";
    nextBtn.addEventListener("click", renderPracticeQuestion);

    feedbackEl.append(feedbackText, nextBtn);

    current.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      btn.textContent = opt;

      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        totalAnswered += 1;

        const isCorrect = opt === current.answer;
        if (isCorrect) {
          score += 1;
          btn.classList.add("correct");
          feedbackText.textContent = "Tepat sekali! ✅";
        } else {
          btn.classList.add("wrong");
          feedbackText.textContent = `Jawaban benar: "${current.answer}"`;
          Array.from(optionsEl.children).forEach((child) => {
            if (child.textContent === current.answer) {
              child.classList.add("correct");
            }
          });
        }

        scoreEl.textContent = String(score);
        totalEl.textContent = String(totalAnswered);
        explainEl.textContent = `💡 ${current.explanation}`;
        explainEl.classList.remove("hidden");
        feedbackEl.classList.remove("hidden");

        const fullSentence = current.question.replace("___", current.answer);
        speakText(fullSentence, "en").catch(() => {});
      });

      optionsEl.appendChild(btn);
    });

    practiceBodyEl.append(topicLabel, qEl, optionsEl, explainEl, feedbackEl);
  }

  try {
    renderCategoryTabs();
    renderTopics();
    renderPracticeQuestion();
  } catch (err) {
    grammarListEl.innerHTML = `<p class="muted">Gagal menampilkan materi grammar: ${err.message}</p>`;
    practiceBodyEl.innerHTML = `<p class="muted">Gagal menampilkan latihan grammar: ${err.message}</p>`;
  }
}
