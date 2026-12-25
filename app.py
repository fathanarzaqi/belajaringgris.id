import io
import socket
from flask import Flask, jsonify, request, send_file, send_from_directory

import config
from services.storage import add_saved_vocab, delete_saved_vocab, load_grammar, load_lessons, load_saved_vocab
from services.translator import translate_text
from services.tts import synthesize_speech

app = Flask(__name__, static_folder="static", static_url_path="/static")


def get_local_ip() -> str:
    """Mendapatkan IP lokal Wi-Fi/LAN agar mudah diakses dari HP."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


@app.route("/")
def index():
    return send_from_directory(config.BASE_DIR, "index.html")


@app.route("/data/<path:filename>")
def serve_data_file(filename: str):
    return send_from_directory(config.DATA_DIR, filename)


@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify({
        "ok": True,
        "app": "belajaringgris.id",
        "mobile_url": f"http://{get_local_ip()}:{config.PORT}",
    })


@app.route("/api/translate", methods=["POST"])
def api_translate():
    payload = request.get_json(silent=True) or {}
    text = payload.get("text", "")
    source = payload.get("source", "id")
    target = payload.get("target", "en")

    result = translate_text(text=text, source=source, target=target)
    status_code = 200 if result.get("ok") else 400
    return jsonify(result), status_code


@app.route("/api/tts", methods=["GET"])
def api_tts():
    text = request.args.get("text", "").strip()
    lang = request.args.get("lang", "en").strip()

    if not text:
        return jsonify({"ok": False, "error": "Parameter text wajib diisi."}), 400
    if len(text) > 500:
        return jsonify({"ok": False, "error": "Teks maksimal 500 karakter untuk audio."}), 400

    try:
        audio_bytes = synthesize_speech(text=text, lang=lang)
        return send_file(
            io.BytesIO(audio_bytes),
            mimetype="audio/mpeg",
            as_attachment=False,
            download_name="pronunciation.mp3",
        )
    except Exception as exc:
        return jsonify({"ok": False, "error": f"Gagal membuat audio: {exc}"}), 500


@app.route("/api/lessons", methods=["GET"])
def api_lessons():
    return jsonify({"ok": True, "lessons": load_lessons()})


@app.route("/api/grammar", methods=["GET"])
def api_grammar():
    return jsonify({"ok": True, "grammar": load_grammar()})


@app.route("/api/vocab", methods=["GET"])
def api_get_vocab():
    return jsonify({"ok": True, "items": load_saved_vocab()})


@app.route("/api/vocab", methods=["POST"])
def api_add_vocab():
    payload = request.get_json(silent=True) or {}
    indonesian = payload.get("indonesian", "")
    english = payload.get("english", "")
    note = payload.get("note", "")

    try:
        item = add_saved_vocab(indonesian=indonesian, english=english, note=note)
        return jsonify({"ok": True, "item": item}), 201
    except ValueError as exc:
        return jsonify({"ok": False, "error": str(exc)}), 400


@app.route("/api/vocab/<item_id>", methods=["DELETE"])
def api_delete_vocab(item_id: str):
    deleted = delete_saved_vocab(item_id)
    if not deleted:
        return jsonify({"ok": False, "error": "Item tidak ditemukan."}), 404
    return jsonify({"ok": True})


if __name__ == "__main__":
    local_ip = get_local_ip()
    print("=" * 55)
    print("  belajaringgris.id - Web Belajar Bahasa Inggris")
    print("=" * 55)
    print(f"  Buka di PC/Laptop : http://127.0.0.1:{config.PORT}")
    print(f"  Buka di HP (Wi-Fi): http://{local_ip}:{config.PORT}")
    print("=" * 55)
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
