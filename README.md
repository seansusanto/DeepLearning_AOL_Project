# PILAH: Klasifikasi Sampah dengan YOLO11


## Anggota Kelompok Deep Learning
- `2902617806` — Jessica Veronica Napitupulu
- `2902588365` — Nathaniel Owen Lim
- `2902594475` — Richardo Imanuel Djari
- `2902594784` — Sean Julian Susanto
- `2902593466` — Wincent


## Isi Repo
- `Klasifikasi_Sampah.ipynb`: eksperimen di Colab (perbandingan YOLO11n dan YOLO11s)
- `train.py`: melatih model akhir
- `evaluate.py`: menguji model pada data test
- `models/best.pt`: model hasil training
- `results/`: confusion matrix, metrik, dan grafik training
- `frontend/`: website (React), model dijalankan langsung di browser
- `tests/`: tes model dengan 10 foto contoh

## Website yang sudah di deploy
https://deep-learning-aol-project.vercel.app/

## Menjalankan Website (Local)
Butuh Node.js 22+.
```
cd frontend
npm.cmd install
npm.cmd run dev
```
Buka http://localhost:5173 (di Mac/Linux pakai `npm`).

Atau dengan Docker, lalu buka alamat yang sama:
```
docker compose up --build
```

## Cara Kerja Website
Website ini tidak memakai backend. Model `frontend/public/model.onnx` diunduh sekali oleh browser, lalu semua prediksi dihitung di perangkat pengguna (lihat `frontend/src/classifier.ts`). Foto tidak dikirim ke server.

Ada dua cara memakainya:
- **Unggah Gambar**: pilih foto dari perangkat.
- **Ambil Foto**: buka kamera, hasil deteksi muncul langsung di layar, lalu ambil foto untuk hasil lengkap. Kamera hanya bisa dibuka lewat HTTPS atau localhost.

## Menyiapkan Python (untuk training dan testing)
Butuh Python 3.10+. Tidak diperlukan kalau hanya ingin menjalankan website.
```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```
Di Mac/Linux pakai `.venv/bin/python`.

## Model
Dataset: [Garbage Classification v2](https://www.kaggle.com/datasets/sumn2u/garbage-classification-v2), 12.259 gambar, dibagi 80% train, 10% validation, 10% test.

Di notebook kami mencoba 16 kombinasi batch, learning rate, dan dropout, masing-masing 2 epoch. Akurasi validasi terbaik:

| Model | Batch | lr0 | Dropout | Akurasi validasi |
|---|---|---|---|---|
| YOLO11s | 32 | 0.0005 | 0 | 90,6% |
| YOLO11n | 32 | 0.0005 | 0 | 88,2% |

Konfigurasi YOLO11s tersebut dilatih ulang selama 10 epoch. Pada data test akurasinya 93,0% dengan macro F1 0,920.

![Confusion matrix](results/confusion_matrix.png)

Kelas terlemah adalah trash (recall 73%). Jumlah datanya paling sedikit dan bentuknya beragam, sehingga sering tertukar dengan plastic. Latar belakang juga berpengaruh: bungkus kopi di atas kertas (`tests/images/trash.jpg`) ditebak sebagai paper.

Untuk melatih dan menguji ulang:
```
.venv\Scripts\python train.py
.venv\Scripts\python evaluate.py
```

## Testing
Memeriksa `best.pt` dan `model.onnx` dengan foto di `tests/images/`.
```
.venv\Scripts\python -m pytest
```
