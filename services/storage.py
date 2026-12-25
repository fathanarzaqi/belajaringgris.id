import json
import os
import threading
import uuid
from datetime import datetime
from typing import Dict, List

from config import DATA_DIR, GRAMMAR_FILE, LESSONS_FILE, SAVED_VOCAB_FILE

_lock = threading.Lock()


def _ensure_data_dir() -> None:
    os.makedirs(DATA_DIR, exist_ok=True)


def load_lessons() -> List[Dict]:
    if not os.path.exists(LESSONS_FILE):
        return []
    with open(LESSONS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def load_grammar() -> List[Dict]:
    if not os.path.exists(GRAMMAR_FILE):
        return []
    with open(GRAMMAR_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def load_saved_vocab() -> List[Dict]:
    _ensure_data_dir()
    if not os.path.exists(SAVED_VOCAB_FILE):
        return []
    with _lock:
        try:
            with open(SAVED_VOCAB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data if isinstance(data, list) else []
        except (json.JSONDecodeError, OSError):
            return []


def _write_saved_vocab(items: List[Dict]) -> None:
    _ensure_data_dir()
    with open(SAVED_VOCAB_FILE, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)


def add_saved_vocab(indonesian: str, english: str, note: str = "") -> Dict:
    id_clean = indonesian.strip()
    en_clean = english.strip()
    if not id_clean or not en_clean:
        raise ValueError("Kalimat Indonesia dan Inggris wajib diisi.")

    with _lock:
        items = load_saved_vocab_unlocked()
        for existing in items:
            if (
                existing.get("indonesian", "").lower() == id_clean.lower()
                and existing.get("english", "").lower() == en_clean.lower()
            ):
                return existing

        entry = {
            "id": str(uuid.uuid4())[:8],
            "indonesian": id_clean,
            "english": en_clean,
            "note": note.strip(),
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        }
        items.insert(0, entry)
        _write_saved_vocab(items)
        return entry


def load_saved_vocab_unlocked() -> List[Dict]:
    _ensure_data_dir()
    if not os.path.exists(SAVED_VOCAB_FILE):
        return []
    try:
        with open(SAVED_VOCAB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []


def delete_saved_vocab(item_id: str) -> bool:
    with _lock:
        items = load_saved_vocab_unlocked()
        filtered = [item for item in items if item.get("id") != item_id]
        if len(filtered) == len(items):
            return False
        _write_saved_vocab(filtered)
        return True
