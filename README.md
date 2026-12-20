# belajaringgris.id

Web belajar bahasa Inggris berbasis **Python (Flask)** dan **JavaScript (ES Modules)** dengan fitur terjemahan otomatis saat mengetik kalimat bahasa Indonesia, pengucapan audio, materi harian, kuis, dan penyimpanan kosakata.

Aplikasi ini mendukung **2 mode otomatis**:
1. **Mode GitHub Pages (Akses HP tanpa IP)**: Cukup upload ke GitHub dan aktifkan GitHub Pages. Semua fitur (auto-translate, audio suara, materi, kuis, simpan kosakata) berjalan langsung di browser HP melalui link `https://<username>.github.io/<nama-repo>/`.
2. **Mode Python Lokal (`python app.py`)**: Menjalankan backend Flask di laptop/PC untuk terjemahan server-side, audio `gTTS`, dan penyimpanan bersama di `data/saved_vocab.json`.

## Struktur Folder (Terpisah & Mudah Diedit di VS Code)

```text
belajaringgris.id/
├── index.html                    # Halaman utama HTML (dipakai GitHub Pages & Flask)
├── .nojekyll                     # Agar GitHub Pages menyajikan semua folder statis langsung
├── .gitignore                    # Mengabaikan cache Python
├── app.py                        # Server utama Flask & routing API
├── config.py                     # Pengaturan host, port, dan path data
├── requirements.txt              # Library Python (Flask, requests, gTTS)
├── services/
│   ├── translator.py             # Logika terjemahan Python & catatan belajar
│   ├── tts.py                    # Pengucapan suara bahasa Inggris (gTTS)
│   └── storage.py                # Baca/simpan materi dan kosakata JSON
├── data/
│   ├── lessons.json              # Daftar materi kalimat harian (bisa ditambah bebas)
│   └── saved_vocab.json          # Kosakata awal / tersimpan
└── static/
    ├── css/
    │   └── style.css             # Tampilan responsif HP & Desktop
    └── js/
        ├── api.js                # Deteksi otomatis Mode Python vs GitHub Pages
        ├── fallback-translator.js# Mesin terjemahan browser untuk GitHub Pages
        ├── speech.js             # Pemutar audio pengucapan
        ├── translator.js         # Fitur auto-translate saat mengetik
        ├── lessons.js            # Materi belajar & kuis interaktif
        └── app.js                # Inisialisasi aplikasi, tab, tema, dan tersimpan
```

## Cara Akses di HP Tanpa IP (Lewat GitHub Pages)

1. Buat repository baru di GitHub (misalnya `belajaringgris.id`), set **Public**.
2. Buka terminal di folder proyek (di VS Code), lalu jalankan:
   ```bash
   git init
   git add .
   git commit -m "Initial commit belajaringgris.id"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/belajaringgris.id.git
   git push -u origin main
   ```
3. Buka repository Anda di browser -> klik tab **Settings** -> menu **Pages** (di sisi kiri).
4. Pada bagian **Build and deployment**:
   - **Source**: pilih `Deploy from a branch`
   - **Branch**: pilih `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu sekitar 1-2 menit hingga muncul link seperti:
   `https://USERNAME_ANDA.github.io/belajaringgris.id/`
6. Buka link tersebut langsung di browser HP Anda (Chrome / Safari) dari mana saja tanpa perlu mengetik IP dan tanpa perlu menyalakan laptop!

## Cara Menjalankan Mode Python di Laptop (Opsional)

```bash
python app.py
```
Lalu buka `http://127.0.0.1:5000` di browser laptop.
