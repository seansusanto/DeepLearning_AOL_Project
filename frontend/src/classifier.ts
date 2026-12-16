// Menjalankan model YOLO11s (public/model.onnx) langsung di browser
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

const SIZE = 256
// Urutannya harus sama dengan urutan kelas saat training
const CLASSES = ['battery', 'biological', 'cardboard', 'clothes', 'glass', 'metal', 'paper', 'plastic', 'shoes', 'trash']

ort.env.wasm.wasmPaths = { wasm: wasmUrl }
ort.env.wasm.numThreads = 1

let session: Promise<ort.InferenceSession> | null = null

// Model cukup diunduh sekali, lalu dipakai terus
export function loadModel() {
  if (!session) {
    session = ort.InferenceSession.create('/model.onnx')
    // Kalau gagal (misalnya internet putus), percobaan berikutnya mengunduh ulang
    session.catch(() => { session = null })
  }
  return session
}

// Ubah gambar jadi 256x256 dengan bingkai abu-abu, sama seperti dataset training
function toTensor(image: ImageBitmap) {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'rgb(114, 114, 114)'
  ctx.fillRect(0, 0, SIZE, SIZE)
  const scale = SIZE / Math.max(image.width, image.height)
  const width = image.width * scale
  const height = image.height * scale
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, (SIZE - width) / 2, (SIZE - height) / 2, width, height)

  // Canvas menyimpan piksel RGBA 0-255, model butuh R, G, B terpisah dengan nilai 0-1
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data
  const input = new Float32Array(3 * SIZE * SIZE)
  for (let i = 0; i < SIZE * SIZE; i++) {
    input[i] = pixels[i * 4] / 255
    input[i + SIZE * SIZE] = pixels[i * 4 + 1] / 255
    input[i + 2 * SIZE * SIZE] = pixels[i * 4 + 2] / 255
  }
  return new ort.Tensor('float32', input, [1, 3, SIZE, SIZE])
}

export async function classify(photo: Blob) {
  const image = await createImageBitmap(photo).catch(() => {
    throw new Error('File tidak dapat dibaca sebagai gambar.')
  })
  const model = await loadModel().catch(() => {
    throw new Error('Model gagal dimuat. Periksa koneksi internet lalu coba lagi.')
  })
  const input = toTensor(image)
  image.close()
  const start = performance.now()
  const output = await model.run({ images: input })
  const inferenceMs = Math.round(performance.now() - start)
  const probabilities = output.output0.data as Float32Array
  const scores: Record<string, number> = {}
  CLASSES.forEach((name, i) => { scores[name] = probabilities[i] })
  return { scores, inferenceMs }
}
