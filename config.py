import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
LESSONS_FILE = os.path.join(DATA_DIR, "lessons.json")
GRAMMAR_FILE = os.path.join(DATA_DIR, "grammar.json")
SAVED_VOCAB_FILE = os.path.join(DATA_DIR, "saved_vocab.json")

HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", 5000))
DEBUG = os.environ.get("FLASK_DEBUG", "true").lower() == "true"

REQUEST_TIMEOUT = 8
