// Modul terjemahan langsung di browser untuk mode statis (GitHub Pages tanpa server Python)

const OFFLINE_PHRASES = {
  "halo": "hello",
  "hai": "hi",
  "selamat pagi": "good morning",
  "selamat siang": "good afternoon",
  "selamat sore": "good evening",
  "selamat malam": "good night",
  "apa kabar": "how are you",
  "saya baik-baik saja": "i am fine",
  "terima kasih": "thank you",
  "sama-sama": "you are welcome",
  "permisi": "excuse me",
  "maaf": "sorry",
  "siapa nama kamu": "what is your name",
  "nama saya": "my name is",
  "saya sedang belajar bahasa inggris": "i am learning english",
  "saya ingin belajar bahasa inggris": "i want to learn english",
  "di mana kamar mandi": "where is the bathroom",
  "berapa harganya": "how much does it cost",
  "saya tidak mengerti": "i do not understand",
  "tolong bantu saya": "please help me",
  "sampai jumpa": "see you later",
};

function cleanText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function buildLearningTips(sourceText, translatedText, target) {
  if (target !== "en") return [];
  const tips = [];
  const lowerWords = translatedText.toLowerCase().split(/\s+/);

  if (sourceText.includes("?") || translatedText.includes("?")) {
    tips.push("Kalimat tanya: perhatikan intonasi naik di akhir kalimat.");
  }
  if (lowerWords.some((w) => ["am", "is", "are"].includes(w))) {
    tips.push("Menggunakan to-be present (am/is/are) untuk kondisi atau aktivitas sekarang.");
  }
  if (lowerWords.some((w) => ["was", "were", "did", "yesterday"].includes(w))) {
    tips.push("Menggunakan bentuk lampau (Past Tense) untuk kejadian yang sudah berlalu.");
  }
  if (lowerWords.some((w) => ["will", "going"].includes(w))) {
    tips.push("Menggunakan penanda masa depan (Future) untuk rencana yang akan datang.");
  }
  if (lowerWords.length >= 5) {
    tips.push("Coba dengarkan audio lalu ulangi pengucapannya per frasa agar lebih natural.");
  }
  if (tips.length === 0) {
    tips.push("Tekan tombol speaker untuk melatih pengucapan, lalu simpan ke daftar kosakata.");
  }
  return tips;
}

async function translateViaGoogleGtx(text, source, target, signal) {
  const url = new URL("https://translate.googleapis.com/translate_a/single");
  url.searchParams.set("client", "gtx");
  url.searchParams.set("sl", source);
  url.searchParams.set("tl", target);
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", text);

  const resp = await fetch(url.toString(), { signal });
  if (!resp.ok) throw new Error("Google GTX HTTP error");
  const data = await resp.json();
  if (!data || !data[0]) return null;
  const translated = data[0].map((seg) => (seg && seg[0] ? seg[0] : "")).join("").trim();
  return translated || null;
}

async function translateViaMyMemory(text, source, target, signal) {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `${source}|${target}`);

  const resp = await fetch(url.toString(), { signal });
  if (!resp.ok) throw new Error("MyMemory HTTP error");
  const data = await resp.json();
  const raw = data?.responseData?.translatedText;
  if (!raw) return null;

  const txt = document.createElement("textarea");
  txt.innerHTML = raw;
  return txt.value.trim() || null;
}

function translateOffline(text, source, target) {
  const normalized = cleanText(text).toLowerCase().replace(/[.!?]+$/, "");
  if (source === "id" && target === "en") {
    return OFFLINE_PHRASES[normalized] || null;
  }
  if (source === "en" && target === "id") {
    const match = Object.entries(OFFLINE_PHRASES).find(([, en]) => en === normalized);
    return match ? match[0] : null;
  }
  return null;
}

export async function translateInBrowser(text, source = "id", target = "en", signal) {
  const cleaned = cleanText(text);
  if (!cleaned) {
    throw new Error("Teks tidak boleh kosong.");
  }

  let translated = null;
  let provider = null;

  for (const [name, fn] of [
    ["google", translateViaGoogleGtx],
    ["mymemory", translateViaMyMemory],
  ]) {
    try {
      translated = await fn(cleaned, source, target, signal);
      if (translated) {
        provider = name;
        break;
      }
    } catch (err) {
      if (err.name === "AbortError") throw err;
    }
  }

  if (!translated) {
    const offlineHit = translateOffline(cleaned, source, target);
    if (offlineHit) {
      translated = offlineHit;
      provider = "offline_dictionary";
    }
  }

  if (!translated) {
    throw new Error("Gagal menerjemahkan. Periksa koneksi internet Anda.");
  }

  return {
    ok: true,
    source_text: cleaned,
    translated_text: translated,
    source_lang: source,
    target_lang: target,
    provider,
    tips: buildLearningTips(cleaned, translated, target),
  };
}
