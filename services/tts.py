import io
from gtts import gTTS


def synthesize_speech(text: str, lang: str = "en") -> bytes:
    """Menghasilkan audio MP3 dari teks menggunakan gTTS."""
    safe_lang = "en" if lang not in ("en", "id") else lang
    tts = gTTS(text=text.strip(), lang=safe_lang, slow=False)
    buffer = io.BytesIO()
    tts.write_to_fp(buffer)
    buffer.seek(0)
    return buffer.read()
