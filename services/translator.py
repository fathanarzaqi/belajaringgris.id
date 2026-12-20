import html
import re
from typing import Dict, List, Optional
import requests

from config import REQUEST_TIMEOUT

# Kamus mini fallback jika sedang offline / API tidak terjangkau
OFFLINE_PHRASES: Dict[str, str] = {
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
}


def _clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _translate_google_gtx(text: str, source: str, target: str) -> Optional[str]:
    url = "https://translate.googleapis.com/translate_a/single"
    params = {
        "client": "gtx",
        "sl": source,
        "tl": target,
        "dt": "t",
        "q": text,
    }
    resp = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
    resp.raise_for_status()
    data = resp.json()
    if not data or not data[0]:
        return None
    parts = [segment[0] for segment in data[0] if segment and segment[0]]
    result = "".join(parts).strip()
    return result or None


def _translate_mymemory(text: str, source: str, target: str) -> Optional[str]:
    url = "https://api.mymemory.translated.net/get"
    params = {
        "q": text,
        "langpair": f"{source}|{target}",
    }
    resp = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
    resp.raise_for_status()
    data = resp.json()
    translated = data.get("responseData", {}).get("translatedText")
    if not translated:
        return None
    return html.unescape(translated).strip()


def _translate_offline(text: str, source: str, target: str) -> Optional[str]:
    normalized = _clean_text(text).lower().rstrip(".!?")
    if source == "id" and target == "en":
        return OFFLINE_PHRASES.get(normalized)
    if source == "en" and target == "id":
        reverse_map = {v: k for k, v in OFFLINE_PHRASES.items()}
        return reverse_map.get(normalized)
    return None


def _build_learning_tips(source_text: str, translated_text: str, source: str, target: str) -> List[str]:
    """Membuat catatan belajar singkat berdasarkan hasil terjemahan."""
    tips: List[str] = []
    if target != "en":
        return tips

    lower_en = translated_text.lower()
    word_count = len(translated_text.split())

    if "?" in source_text or "?" in translated_text:
        tips.append("Kalimat tanya: perhatikan intonasi naik di akhir kalimat.")
    if any(w in lower_en.split() for w in ["am", "is", "are"]):
        tips.append("Menggunakan to-be present (am/is/are) untuk kondisi atau aktivitas sekarang.")
    if any(w in lower_en.split() for w in ["was", "were", "did", "yesterday"]):
        tips.append("Menggunakan bentuk lampau (Past Tense) untuk kejadian yang sudah berlalu.")
    if any(w in lower_en.split() for w in ["will", "going"]):
        tips.append("Menggunakan penanda masa depan (Future) untuk rencana yang akan datang.")
    if word_count >= 5:
        tips.append("Coba dengarkan audio lalu ulangi pengucapannya per frasa agar lebih natural.")

    if not tips:
        tips.append("Tekan tombol speaker untuk melatih pengucapan, lalu simpan ke daftar kosakata.")
    return tips


def translate_text(text: str, source: str = "id", target: str = "en") -> Dict:
    cleaned = _clean_text(text)
    if not cleaned:
        return {
            "ok": False,
            "error": "Teks tidak boleh kosong.",
        }

    if source not in ("id", "en") or target not in ("id", "en") or source == target:
        return {
            "ok": False,
            "error": "Pasangan bahasa harus antara 'id' dan 'en'.",
        }

    translated = None
    provider = None
    errors: List[str] = []

    for name, fn in (
        ("google", _translate_google_gtx),
        ("mymemory", _translate_mymemory),
    ):
        try:
            translated = fn(cleaned, source, target)
            if translated:
                provider = name
                break
        except Exception as exc:
            errors.append(f"{name}: {exc}")

    if not translated:
        offline_hit = _translate_offline(cleaned, source, target)
        if offline_hit:
            translated = offline_hit
            provider = "offline_dictionary"

    if not translated:
        return {
            "ok": False,
            "error": "Gagal menerjemahkan. Pastikan PC terhubung ke internet.",
            "details": errors,
        }

    return {
        "ok": True,
        "source_text": cleaned,
        "translated_text": translated,
        "source_lang": source,
        "target_lang": target,
        "provider": provider,
        "tips": _build_learning_tips(cleaned, translated, source, target),
    }
