// Prediksi dilakukan oleh backend FastAPI (endpoint POST /predict)
const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export async function classify(image: Blob) {
  const form = new FormData();
  form.append("file", image, "foto.jpg");
  let response: Response;
  try {
    response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      body: form,
    });
  } catch {
    throw new Error(
      "Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.",
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.scores) {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Server gagal memproses gambar. Pastikan backend sudah berjalan.",
    );
  }
  return {
    scores: data.scores as Record<string, number>,
    inferenceMs: data.inference_ms as number,
  };
}
