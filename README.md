# PILAH — Aplikasi Klasifikasi Sampah Berbasis Deep Learning

Proyek Group Project AOL mata kuliah **COSC6051001 — Deep Learning** (BINUS University, Computer Science).

## Anggota Kelompok
- `2902617806` — Jessica Veronica Napitupulu
- `2902588365` — Nathaniel Owen Lim
- `2902594475` — Richardo Imanuel Djari
- `2902594784` — Sean Julian Susanto
- `2902593466` — Wincent

---

## Ringkasan Proyek
**PILAH** adalah aplikasi web klasifikasi 10 kategori sampah (`plastic`, `glass`, `paper`, `metal`, `battery`, `biological`, `cardboard`, `clothes`, `shoes`, `trash`) menggunakan model **YOLO11s-cls** yang dilatih pada dataset *Garbage Classification v2* (`sumn2u/garbage-classification-v2`). Pengguna dapat mengunggah foto atau mengambil gambar langsung dari kamera untuk mendapatkan kategori sampah, tingkat keyakinan model, serta panduan penanganan yang sesuai.

## Struktur Repository
```text
├── backend/              # FastAPI inference API (/health, /predict)
│   ├── app.py
│   └── predictor.py
├── frontend/             # Aplikasi web React + Vite + Tailwind CSS v4
│   ├── index.html
│   ├── package.json
│   └── src/
├── mlops/                # Pipeline training, promotion gate, batch inference & drift monitoring
├── tests/                # Automated tests (API, MLOps pipeline, model/notebook checks)
├── .github/workflows/    # GitHub Actions CI/CD
├── Klasifikasi_Sampah.ipynb
├── requirements.txt
└── requirements-ci.txt
```

---

## Cara Menjalankan Aplikasi

### 1. Menyiapkan Model Terlatih
Backend secara otomatis mencari bobot model terlatih dengan urutan prioritas berikut:
1. Environment variable `MODEL_PATH`
2. Model aktif dari MLOps registry: `artifacts/active.json` → `artifacts/releases/<version>/model.pt`
3. File manual di `models/best.pt`

Untuk melatih model lewat pipeline MLOps:
```bash
pip install -r requirements.txt
python -m mlops.pipeline train --epochs 10
```

### 2. Menjalankan Backend API (FastAPI)
```bash
pip install -r requirements.txt
uvicorn backend.app:app --reload --port 8000
```
Dokumentasi Swagger otomatis tersedia di `http://localhost:8000/docs`.

### 3. Menjalankan Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Aplikasi dapat diakses di `http://localhost:5173`. Jika URL backend berbeda, salin `frontend/.env.example` menjadi `frontend/.env` dan sesuaikan `VITE_API_URL`.

### 4. Menjalankan Automated Tests
```bash
pip install -r requirements-ci.txt
python -m pytest tests/ -v -m "not integration"
```

---

## Ruang Kontribusi Tim (Checklist AOL)
Agar semua anggota berkontribusi secara merata melalui branch & Pull Request di GitHub, berikut bagian yang masih terbuka untuk dikerjakan bersama:

- [ ] **Model & Evaluasi Mendalam (LO4):** Menyimpan bobot fine-tuned terbaik (`models/best.pt`), menambahkan evaluasi *Confusion Matrix, Precision, Recall, F1-Score* per kelas, perbandingan `yolo11n-cls` vs `yolo11s-cls`, dan analisis error.
- [ ] **UI/UX & Frontend Refinement:** Melengkapi peran masing-masing anggota di halaman *Tentang Kami*, memperkaya tampilan hasil/error, dan menambahkan pengujian komponen frontend.
- [ ] **System & User Acceptance Testing (UAT):** Membuat skenario dan dokumentasi hasil pengujian lengkap (Unit, Integration, System, Acceptance).
- [ ] **Project Portfolio / Notion Workspace:** Latar belakang & peluang bisnis (SO7 / L.Obj 7.2), pemilihan SDLC & penjelasan tiap fase, *risk analysis*, dan dokumentasi testing.
- [ ] **Proposal PKM-KC & Presentasi:** Menyusun dokumen proposal PKM-KC, slide/video presentasi, serta mengisi **AI Use Declaration Form**.
