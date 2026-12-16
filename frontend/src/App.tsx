import {
  ChangeEvent,
  DragEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { classify, loadModel } from "./classifier";

type Page = "home" | "classify" | "result" | "guide" | "about";
type PredictionResult = {
  image: string;
  scores: number[];
  inferenceMs: number;
};
type IconName =
  | "arrow"
  | "battery"
  | "camera"
  | "cardboard"
  | "check"
  | "clothes"
  | "close"
  | "glass"
  | "leaf"
  | "metal"
  | "organic"
  | "paper"
  | "plastic"
  | "search"
  | "shoes"
  | "spark"
  | "trash"
  | "upload";

type Category = {
  id: string;
  name: string;
  icon: IconName;
  group: "Daur ulang" | "Organik" | "Khusus" | "Guna ulang" | "Residu";
  short: string;
  description: string;
  examples: string;
  recommendation: string;
  color: string;
};

const categories: Category[] = [
  {
    id: "plastic",
    name: "Plastik",
    icon: "plastic",
    group: "Daur ulang",
    short: "Botol, kantong, dan kemasan",
    description:
      "Material sintetis yang hadir dalam berbagai bentuk dan jenis kemasan sehari-hari.",
    examples: "Botol minuman, kantong belanja, wadah dan kemasan makanan.",
    recommendation:
      "Kosongkan dan bersihkan kemasan sebelum disalurkan ke fasilitas daur ulang yang menerima jenis plastik tersebut.",
    color: "#D6AF55",
  },
  {
    id: "glass",
    name: "Kaca",
    icon: "glass",
    group: "Daur ulang",
    short: "Botol dan wadah kaca",
    description:
      "Material keras dan rapuh yang umum digunakan sebagai wadah makanan atau minuman.",
    examples: "Botol sirup, botol minuman, dan stoples kaca.",
    recommendation:
      "Bilas, lepaskan tutup, dan pisahkan berdasarkan warna jika fasilitas setempat memintanya.",
    color: "#A6B89A",
  },
  {
    id: "paper",
    name: "Kertas",
    icon: "paper",
    group: "Daur ulang",
    short: "Kertas, koran, dan buku",
    description:
      "Material berbasis serat yang dapat diproses kembali selama bersih dan kering.",
    examples: "Koran, buku, lembar cetak, dan kantong kertas.",
    recommendation:
      "Pastikan kertas tetap kering dan tidak terkontaminasi sisa makanan sebelum didaur ulang.",
    color: "#C87955",
  },
  {
    id: "metal",
    name: "Logam",
    icon: "metal",
    group: "Daur ulang",
    short: "Kaleng dan wadah aluminium",
    description:
      "Material kuat seperti aluminium atau baja yang banyak digunakan untuk kemasan.",
    examples: "Kaleng minuman, kaleng makanan, dan wadah aluminium.",
    recommendation:
      "Kosongkan dan bilas sebelum dibuang atau dibawa ke tempat pengumpulan daur ulang.",
    color: "#7F9988",
  },
  {
    id: "battery",
    name: "Baterai",
    icon: "battery",
    group: "Khusus",
    short: "Baterai sekali pakai dan isi ulang",
    description:
      "Limbah khusus yang dapat mengandung bahan berbahaya dan tidak boleh dicampur dengan sampah biasa.",
    examples: "Baterai jam, baterai AA/AAA, dan baterai perangkat elektronik.",
    recommendation:
      "Simpan terpisah dan bawa ke titik pengumpulan limbah elektronik atau limbah berbahaya.",
    color: "#D6AF55",
  },
  {
    id: "biological",
    name: "Organik",
    icon: "organic",
    group: "Organik",
    short: "Sisa makanan dan bahan alami",
    description:
      "Sampah yang berasal dari makhluk hidup dan dapat terurai secara alami.",
    examples: "Sisa sayur, kulit buah, ampas kopi, dan daun kering.",
    recommendation:
      "Pisahkan dari kemasan. Jika memungkinkan, olah menjadi kompos sesuai panduan yang aman.",
    color: "#829B70",
  },
  {
    id: "cardboard",
    name: "Kardus",
    icon: "cardboard",
    group: "Daur ulang",
    short: "Kotak dan kemasan kardus",
    description:
      "Kemasan berbasis serat berlapis yang banyak digunakan untuk pengiriman dan penyimpanan.",
    examples: "Kotak paket, kotak sepatu, dan kemasan produk.",
    recommendation:
      "Lepaskan isi, jaga tetap kering, lalu pipihkan sebelum disalurkan untuk didaur ulang.",
    color: "#C87955",
  },
  {
    id: "clothes",
    name: "Pakaian",
    icon: "clothes",
    group: "Guna ulang",
    short: "Pakaian dan tekstil bekas",
    description:
      "Tekstil yang tidak lagi digunakan tetapi sering kali masih dapat dipakai atau dialihfungsikan.",
    examples: "Kemeja, celana, kain, dan jaket.",
    recommendation:
      "Cuci dan donasikan jika masih layak. Tekstil rusak dapat disalurkan ke pengelola yang menerimanya.",
    color: "#A6B89A",
  },
  {
    id: "shoes",
    name: "Sepatu",
    icon: "shoes",
    group: "Guna ulang",
    short: "Alas kaki yang sudah tak terpakai",
    description:
      "Produk alas kaki yang terdiri dari gabungan tekstil, karet, kulit, atau material lain.",
    examples: "Sepatu olahraga, sandal, dan sepatu harian.",
    recommendation:
      "Bersihkan, gunakan kembali, perbaiki, atau donasikan jika masih memungkinkan.",
    color: "#D6AF55",
  },
  {
    id: "trash",
    name: "Sampah Umum",
    icon: "trash",
    group: "Residu",
    short: "Sampah residu sehari-hari",
    description:
      "Sampah yang tidak termasuk kategori terpilah lain atau sulit diproses kembali.",
    examples: "Tisu kotor, kemasan tercemar, dan residu rumah tangga.",
    recommendation:
      "Bungkus dengan aman dan buang ke tempat sampah residu yang sesuai.",
    color: "#738078",
  },
];

const navItems: { label: string; page: Page }[] = [
  { label: "Beranda", page: "home" },
  { label: "Klasifikasi", page: "classify" },
  { label: "Panduan Sampah", page: "guide" },
  { label: "Tentang Kami", page: "about" },
];

function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const paths: Record<IconName, ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14M14 7l5 5-5 5" />
      </>
    ),
    battery: (
      <>
        <rect x="5" y="7" width="14" height="11" rx="2" />
        <path d="M9 7V5h6v2m-4 4h3m-1.5-1.5v3" />
      </>
    ),
    camera: (
      <>
        <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
        <circle cx="12" cy="13.5" r="3.5" />
      </>
    ),
    cardboard: (
      <>
        <path d="m4 8 8-4 8 4-8 4z" />
        <path d="M4 8v9l8 4 8-4V8m-8 4v9" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clothes: (
      <>
        <path d="m8 5 4 2 4-2 4 3-2.5 4-2-1v9h-7v-9l-2 1L4 8z" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
    glass: (
      <>
        <path d="M8 3h8l-1 17H9z" />
        <path d="M8.5 8h7" />
      </>
    ),
    leaf: (
      <>
        <path d="M19 4C10 4 5 9 5 16c5 1 12-1 14-12Z" />
        <path d="M5 20c2-6 6-9 11-12" />
      </>
    ),
    metal: (
      <>
        <path d="M7 6h10l-1 14H8z" />
        <path d="M8 6V4h8v2M9 10h6" />
      </>
    ),
    organic: (
      <>
        <path d="M12 21V9" />
        <path d="M12 14c-4 0-7-2-7-6 4 0 7 2 7 6Zm0-4c3 0 6-2 6-6-3 0-6 2-6 6Z" />
      </>
    ),
    paper: (
      <>
        <path d="M6 3h9l3 3v15H6z" />
        <path d="M15 3v4h3M9 11h6m-6 4h6" />
      </>
    ),
    plastic: (
      <>
        <path d="M9 3h6v3l2 3v11H7V9l2-3z" />
        <path d="M9 6h6M7 12h10" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    shoes: (
      <>
        <path d="M5 7c2 4 4 6 8 7l5 1c2 .5 2 4 0 4H6c-3 0-3-2-2-5z" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
        <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" />
      </>
    ),
    trash: (
      <>
        <path d="M7 7h10l-1 14H8zM5 7h14M9 7V4h6v3m-4 4v6m3-6v6" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m-4 4 4-4 4 4" />
        <path d="M5 14v6h14v-6" />
      </>
    ),
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function Button({
  children,
  variant = "primary",
  onClick,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "text";
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`btn btn-${variant} ${className}`}
    >
      {children}
    </button>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <span className="brand-mark">
        <Icon name="leaf" size={20} />
      </span>
      <span>PILAH</span>
    </div>
  );
}

function Navbar({
  page,
  navigate,
}: {
  page: Page;
  navigate: (page: Page) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="navbar">
      <button
        className="brand-button"
        onClick={() => navigate("home")}
        aria-label="Ke beranda"
      >
        <Brand />
      </button>
      <nav
        className={`nav-links ${open ? "is-open" : ""}`}
        aria-label="Navigasi utama"
      >
        {navItems.map((item) => (
          <button
            className={page === item.page ? "active" : ""}
            onClick={() => {
              navigate(item.page);
              setOpen(false);
            }}
            key={item.page}
          >
            {item.label}
          </button>
        ))}
        <Button
          onClick={() => {
            navigate("classify");
            setOpen(false);
          }}
        >
          Mulai Pilah <Icon name="arrow" size={18} />
        </Button>
      </nav>
      <button
        className="menu-button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Tutup menu" : "Buka menu"}
        aria-expanded={open}
      >
        {open ? (
          <Icon name="close" />
        ) : (
          <>
            <span />
            <span />
            <span />
          </>
        )}
      </button>
    </header>
  );
}

function Footer({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Brand light />
          <p className="footer-tagline">Kenali. Pilah. Kelola.</p>
          <p className="footer-copy">
            Teknologi yang membantu kita memahami sampah dan mengambil langkah
            kecil yang lebih bertanggung jawab.
          </p>
        </div>
        <div className="footer-nav">
          <span>Jelajahi</span>
          {navItems.map((item) => (
            <button key={item.page} onClick={() => navigate(item.page)}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="footer-note">
          <span>Mulai dari satu benda</span>
          <p>
            Tidak perlu akun. Foto, kenali, lalu temukan cara penanganannya.
          </p>
          <Button onClick={() => navigate("classify")}>Coba PILAH</Button>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 PILAH. Proyek klasifikasi sampah.</span>
        <span>Dibuat untuk kebiasaan yang lebih baik.</span>
      </div>
    </footer>
  );
}

function BinIllustration() {
  return (
    <div className="hero-art" aria-label="Ilustrasi tempat sampah terpilah">
      <div className="sun-shape" />
      <div className="leaf-shape leaf-one" />
      <div className="leaf-shape leaf-two" />
      <div className="art-label">
        Pilah hari ini
        <br />
        untuk esok.
      </div>
      <div className="bins">
        <div className="bin bin-green">
          <span className="bin-lid" />
          <Icon name="organic" size={36} />
          <small>ORGANIK</small>
        </div>
        <div className="bin bin-yellow">
          <span className="bin-lid" />
          <Icon name="plastic" size={36} />
          <small>DAUR ULANG</small>
        </div>
        <div className="bin bin-rust">
          <span className="bin-lid" />
          <Icon name="trash" size={36} />
          <small>RESIDU</small>
        </div>
      </div>
      <svg className="art-stars" viewBox="0 0 100 80" aria-hidden="true">
        <path d="M12 10v15M5 17h14M84 54v18M75 63h18M61 6c0 8-3 12-10 12 7 0 10 4 10 12 0-8 3-12 10-12-7 0-10-4-10-12Z" />
      </svg>
    </div>
  );
}

function CategoryCard({
  category,
  onClick,
  compact = false,
}: {
  category: Category;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      className={`category-card ${compact ? "compact" : ""}`}
      onClick={onClick}
    >
      <span className="category-icon" style={{ background: category.color }}>
        <Icon name={category.icon} size={compact ? 25 : 31} />
      </span>
      <span className="category-meta">
        <span className="category-name">{category.name}</span>
        <span className="category-short">{category.short}</span>
      </span>
      <span className="card-arrow">
        <Icon name="arrow" size={19} />
      </span>
    </button>
  );
}

function Home({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <main>
      <section className="hero section-shell">
        <div className="hero-copy">
          <div className="eyebrow">
            <span>Teknologi untuk bumi</span>
            <i />
          </div>
          <h1>
            Kenali Sampahmu,
            <br />
            <em>Mulai Perubahanmu.</em>
          </h1>
          <p>
            Kenali jenis sampah dengan bantuan AI dan temukan cara memilah serta
            mengelolanya dengan lebih tepat.
          </p>
          <div className="hero-actions">
            <Button onClick={() => navigate("classify")}>
              Mulai Klasifikasi <Icon name="arrow" size={19} />
            </Button>
            <Button variant="secondary" onClick={() => navigate("guide")}>
              Pelajari Jenis Sampah
            </Button>
          </div>
          <div className="hero-footnote">
            <span>
              <Icon name="check" size={16} /> Tanpa registrasi
            </span>
            <span>
              <Icon name="check" size={16} /> Mudah digunakan
            </span>
          </div>
        </div>
        <BinIllustration />
      </section>

      <section className="intro-section">
        <div className="section-shell">
          <div className="section-heading split">
            <div>
              <span className="kicker">Mulai dengan mudah</span>
              <h2>
                Memilah sampah dimulai
                <br />
                dari <em>mengenalinya.</em>
              </h2>
            </div>
            <p>
              Setiap material membutuhkan penanganan berbeda. PILAH membantu
              menjelaskan langkahnya dengan bahasa yang sederhana.
            </p>
          </div>
          <div className="steps">
            {[
              [
                "01",
                "camera",
                "Foto Sampah",
                "Unggah gambar atau ambil foto langsung dengan kamera perangkatmu.",
              ],
              [
                "02",
                "spark",
                "Kenali dengan AI",
                "PILAH menganalisis gambar dan mencari kategori yang paling sesuai.",
              ],
              [
                "03",
                "leaf",
                "Pilah dengan Tepat",
                "Baca panduan praktis untuk menangani sampah tersebut dengan baik.",
              ],
            ].map(([number, icon, title, copy]) => (
              <div className="step" key={number}>
                <span className="step-number">{number}</span>
                <span className="step-icon">
                  <Icon name={icon as IconName} size={28} />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="categories-section section-shell">
        <div className="section-heading split">
          <div>
            <span className="kicker">Panduan kategori</span>
            <h2>
              Kenali 10 Jenis <em>Sampah</em>
            </h2>
          </div>
          <Button variant="secondary" onClick={() => navigate("guide")}>
            Lihat Semua Kategori <Icon name="arrow" size={18} />
          </Button>
        </div>
        <div className="category-grid">
          {categories.map((category) => (
            <CategoryCard
              compact
              key={category.id}
              category={category}
              onClick={() => navigate("guide")}
            />
          ))}
        </div>
      </section>

      <section className="process-section">
        <div className="section-shell">
          <div className="process-intro">
            <span className="kicker light">Di balik satu foto</span>
            <h2>
              Sederhana untukmu,
              <br />
              <em>cerdas di baliknya.</em>
            </h2>
            <p>
              Model klasifikasi YOLO11s membandingkan pola visual pada gambar
              untuk memperkirakan kategori sampah. Hasil ditampilkan bersama
              tingkat keyakinan dan saran penanganan.
            </p>
          </div>
          <div className="process-flow">
            {[
              ["camera", "Gambar masuk", "Foto objek dengan jelas"],
              ["spark", "Analisis AI", "Pola visual dipelajari"],
              ["check", "Hasil kategori", "Prediksi diurutkan"],
              ["leaf", "Rekomendasi", "Langkah praktis diberikan"],
            ].map(([icon, title, copy], i) => (
              <div className="process-item" key={title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div className="process-icon">
                  <Icon name={icon as IconName} size={27} />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta section-shell">
        <div className="cta-spark">
          <Icon name="spark" size={38} />
        </div>
        <span className="kicker">Satu langkah kecil</span>
        <h2>
          Yuk, mulai pilah sampah
          <br />
          dengan <em>lebih bijak!</em>
        </h2>
        <p>Ambil foto sampah di sekitarmu dan kenali kategorinya sekarang.</p>
        <Button onClick={() => navigate("classify")}>
          Mulai Sekarang <Icon name="arrow" size={19} />
        </Button>
      </section>
    </main>
  );
}

function PageHeader({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: ReactNode;
  description: string;
}) {
  return (
    <section className="page-header section-shell">
      <span className="kicker">{kicker}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}

function Classify({
  navigate,
  setResult,
}: {
  navigate: (page: Page) => void;
  setResult: (value: PredictionResult) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [mode, setMode] = useState<"upload" | "camera">("upload");
  const [loading, setLoading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [predictError, setPredictError] = useState("");
  const [live, setLive] = useState("");
  const cameraRequest = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    cameraRequest.current++;
    setLive("");
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  useEffect(() => () => stopCamera(), []);
  // Mulai unduh model saat halaman dibuka supaya prediksi pertama lebih cepat
  useEffect(() => {
    loadModel().catch(() => {});
  }, []);

  // Pasang stream setelah elemen <video> benar-benar ada di halaman
  useEffect(() => {
    const video = videoRef.current;
    if (!cameraOpen || !video) return;
    video.srcObject = streamRef.current;
    video.play().catch(() => {});
  }, [cameraOpen]);

  // Deteksi realtime: proses satu frame sampai selesai, baru ambil frame berikutnya
  useEffect(() => {
    if (!cameraOpen) return;
    let active = true;
    let timer = 0;
    const detect = async () => {
      try {
        const frame = await grabFrame(640);
        if (frame) {
          const { scores } = await classify(frame);
          const top = categories.reduce((best, item) =>
            (scores[item.id] ?? 0) > (scores[best.id] ?? 0) ? item : best,
          );
          if (active)
            setLive(`${top.name} ${((scores[top.id] ?? 0) * 100).toFixed(0)}%`);
        }
      } catch (error) {
        if (active) setLive((error as Error).message);
      }
      if (active) timer = window.setTimeout(detect, 700);
    };
    detect();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cameraOpen]);

  const loadFile = (next: File) => {
    if (!next.type.startsWith("image/")) return;
    setPredictError("");
    setFile(next);
    setPreview(URL.createObjectURL(next));
    stopCamera();
  };

  const openCamera = async () => {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Kamera hanya bisa dipakai lewat HTTPS atau localhost, di browser seperti Chrome atau Safari.",
      );
      return;
    }
    const request = ++cameraRequest.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      // Pengguna sudah pindah tab/halaman saat izin masih diproses
      if (request !== cameraRequest.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      const name = (error as DOMException).name;
      setCameraError(
        name === "NotAllowedError"
          ? "Izin kamera ditolak. Izinkan kamera di pengaturan browser lalu coba lagi."
          : name === "NotFoundError"
            ? "Kamera tidak ditemukan di perangkat ini."
            : name === "NotReadableError"
              ? "Kamera sedang dipakai aplikasi lain."
              : "Kamera tidak dapat diakses. Periksa izin browser atau pilih gambar dari perangkatmu.",
      );
    }
  };

  const grabFrame = (maxSize: number) =>
    new Promise<Blob | null>((resolve) => {
      const video = videoRef.current;
      if (!video || !video.videoWidth) return resolve(null);
      const scale = Math.min(
        1,
        maxSize / Math.max(video.videoWidth, video.videoHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas
        .getContext("2d")
        ?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(resolve, "image/jpeg", 0.9);
    });

  const capture = async () => {
    const blob = await grabFrame(1920);
    if (blob)
      loadFile(new File([blob], "foto-kamera.jpg", { type: "image/jpeg" }));
  };

  const remove = () => {
    if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPredictError("");
    setFile(null);
    setPreview("");
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setPredictError("");
    try {
      const { scores, inferenceMs } = await classify(file);
      setResult({
        image: preview,
        scores: categories.map((category) => scores[category.id]),
        inferenceMs,
      });
      navigate("result");
    } catch (error) {
      setPredictError((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main>
      <PageHeader
        kicker="Klasifikasi sampah"
        title={
          <>
            Kenali <em>Sampahmu</em>
          </>
        }
        description="Unggah foto atau gunakan kamera untuk mengetahui jenis sampah"
      />
      <section className="classifier section-shell">
        <div className="classifier-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={mode === "upload"}
            className={mode === "upload" ? "active" : ""}
            onClick={() => {
              setMode("upload");
              stopCamera();
            }}
          >
            <Icon name="upload" size={21} /> Unggah Gambar
          </button>
          <button
            role="tab"
            aria-selected={mode === "camera"}
            className={mode === "camera" ? "active" : ""}
            onClick={() => {
              setMode("camera");
              if (!loading) remove();
            }}
          >
            <Icon name="camera" size={21} /> Ambil Foto
          </button>
        </div>

        <div className="classifier-body">
          {loading ? (
            <div className="loading-state">
              <div className="scan-illustration">
                <img src={preview} alt="" />
                <span className="scan-line" />
              </div>
              <div className="loader-orbit">
                <Icon name="spark" size={25} />
              </div>
              <h2>Sedang mengenali sampahmu...</h2>
              <p>AI PILAH sedang menganalisis gambar. Mohon tunggu sebentar.</p>
            </div>
          ) : preview ? (
            <div className="preview-state">
              <div className="preview-image-wrap">
                <img src={preview} alt="Gambar sampah yang dipilih" />
                <button onClick={remove} aria-label="Hapus gambar">
                  <Icon name="close" size={19} />
                </button>
                <span>Siap dianalisis</span>
              </div>
              <div className="preview-copy">
                <span className="kicker">Pratinjau gambar</span>
                <h2>Pastikan objek terlihat jelas</h2>
                <p>
                  Gunakan gambar dengan pencahayaan yang cukup dan fokus pada
                  satu jenis sampah agar hasil lebih mudah dipahami.
                </p>
                <div className="file-chip">
                  <Icon name="check" size={17} />
                  <span>
                    <b>{file?.name}</b>
                    <small>
                      {file ? `${(file.size / 1024).toFixed(0)} KB` : ""}
                    </small>
                  </span>
                </div>
                <Button onClick={analyze} className="wide">
                  Identifikasi Sampah <Icon name="spark" size={19} />
                </Button>
                {predictError && (
                  <div className="error-note">{predictError}</div>
                )}
                <button
                  className="change-button"
                  onClick={() => inputRef.current?.click()}
                >
                  Ganti gambar
                </button>
              </div>
            </div>
          ) : mode === "upload" ? (
            <div className="upload-layout">
              <div
                className="dropzone"
                onDragOver={(e: DragEvent) => e.preventDefault()}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  if (e.dataTransfer.files[0])
                    loadFile(e.dataTransfer.files[0]);
                }}
              >
                <div className="upload-icon">
                  <Icon name="upload" size={32} />
                </div>
                <h2>Tarik dan letakkan gambar di sini</h2>
                <p>atau pilih gambar dari perangkatmu.</p>
                <Button onClick={() => inputRef.current?.click()}>
                  Pilih Gambar
                </Button>
                <small>JPG, JPEG, PNG, atau WEBP</small>
              </div>
              <div className="empty-guide">
                <div className="mini-poster">
                  <Icon name="camera" size={52} />
                  <span>?</span>
                </div>
                <div>
                  <h3>Belum ada gambar?</h3>
                  <p>Yuk, unggah foto sampah yang ingin kamu kenali.</p>
                  <ul>
                    <li>
                      <Icon name="check" size={15} /> Fokus pada satu objek
                    </li>
                    <li>
                      <Icon name="check" size={15} /> Gunakan cahaya yang cukup
                    </li>
                    <li>
                      <Icon name="check" size={15} /> Hindari gambar buram
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="camera-layout">
              {cameraOpen ? (
                <div className="camera-live">
                  <video ref={videoRef} autoPlay playsInline muted />
                  <div className="camera-frame" />
                  {live && (
                    <span
                      role="status"
                      style={{
                        position: "absolute",
                        top: 16,
                        maxWidth: "90%",
                        padding: "8px 14px",
                        borderRadius: 8,
                        background: "rgba(0,0,0,.65)",
                        color: "#fff",
                        fontSize: 14,
                      }}
                    >
                      {live}
                    </span>
                  )}
                  <Button onClick={capture}>
                    <Icon name="camera" size={19} /> Ambil Foto
                  </Button>
                </div>
              ) : (
                <div className="camera-placeholder">
                  <div className="camera-rings">
                    <Icon name="camera" size={54} />
                  </div>
                  <h2>Ambil foto langsung</h2>
                  <p>
                    Arahkan kamera ke satu objek sampah dengan pencahayaan yang
                    cukup.
                  </p>
                  <Button onClick={openCamera}>
                    Buka Kamera <Icon name="arrow" size={18} />
                  </Button>
                  {cameraError && (
                    <div className="error-note">{cameraError}</div>
                  )}
                </div>
              )}
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/*"
            hidden
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              e.target.files?.[0] && loadFile(e.target.files[0])
            }
          />
        </div>
        <div className="classifier-note">
          <Icon name="leaf" size={19} />
          <span>
            <b>Privasi tetap terjaga.</b> Foto diproses langsung di browser dan
            tidak dikirim ke server mana pun.
          </span>
        </div>
      </section>
    </main>
  );
}

function Result({
  navigate,
  result,
}: {
  navigate: (page: Page) => void;
  result: PredictionResult | null;
}) {
  if (!result)
    return (
      <main>
        <PageHeader
          kicker="Hasil klasifikasi"
          title={
            <>
              Belum ada <em>hasil</em>
            </>
          }
          description="Unggah gambar terlebih dahulu untuk melihat hasil klasifikasi."
        />
        <div className="center-action">
          <Button onClick={() => navigate("classify")}>
            Mulai Klasifikasi
          </Button>
        </div>
      </main>
    );
  const ranked = categories
    .map((category, i) => ({ category, score: result.scores[i] || 0 }))
    .sort((a, b) => b.score - a.score);
  const top = ranked[0];
  return (
    <main>
      <PageHeader
        kicker="Analisis selesai"
        title={
          <>
            Hasil <em>Identifikasi</em>
          </>
        }
        description="Berikut hasil analisis berdasarkan gambar yang kamu berikan."
      />
      <section className="result-shell section-shell">
        <div className="demo-banner">
          <Icon name="spark" size={19} />
          <span>
            <b>Diprediksi oleh model YOLO11s.</b> Waktu inferensi:{" "}
            {result.inferenceMs} ms.
          </span>
        </div>
        <div className="main-result">
          <div className="result-image">
            <img src={result.image} alt="Sampah yang dianalisis" />
            <span>
              <Icon name="check" size={16} /> Analisis selesai
            </span>
          </div>
          <div className="result-summary">
            <span className="result-label">Jenis sampah teridentifikasi</span>
            <div className="result-title-row">
              <span
                className="result-icon"
                style={{ background: top.category.color }}
              >
                <Icon name={top.category.icon} size={38} />
              </span>
              <div>
                <h2>{top.category.name}</h2>
                <p>{top.category.group}</p>
              </div>
            </div>
            <div className="confidence">
              <div>
                <span>Tingkat keyakinan AI</span>
                <strong>{(top.score * 100).toFixed(2)}%</strong>
              </div>
              <div className="confidence-track">
                <span style={{ width: `${top.score * 100}%` }} />
              </div>
            </div>
            <p className="confidence-note">
              Hasil klasifikasi adalah perkiraan. Selalu periksa kondisi objek
              sebelum menentukan penanganan.
            </p>
          </div>
        </div>
        <div className="result-grid">
          <article className="info-card">
            <span className="card-number">01</span>
            <span className="kicker">Kenali jenis sampah ini</span>
            <h2>{top.category.name}</h2>
            <p>{top.category.description}</p>
            <div className="example-box">
              <b>Contoh umum</b>
              <span>{top.category.examples}</span>
            </div>
          </article>
          <article className="info-card management">
            <span className="card-number">02</span>
            <span className="kicker">Bagaimana mengelolanya?</span>
            <h2>Langkah yang disarankan</h2>
            <p>{top.category.recommendation}</p>
            <div className="management-tip">
              <Icon name="leaf" size={24} />
              <span>
                <b>Ingat</b>Panduan fasilitas pengelolaan di setiap daerah dapat
                berbeda.
              </span>
            </div>
          </article>
        </div>
        <article className="ranking-card">
          <div className="ranking-head">
            <div>
              <span className="kicker">Transparansi prediksi</span>
              <h2>Kemungkinan Kategori Lain</h2>
            </div>
            <p>Diurutkan dari tingkat keyakinan tertinggi.</p>
          </div>
          <div className="ranking-list">
            {ranked.slice(0, 5).map((item, index) => (
              <div className="rank-row" key={item.category.id}>
                <span className="rank-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className="rank-icon"
                  style={{ background: item.category.color }}
                >
                  <Icon name={item.category.icon} size={20} />
                </span>
                <b>{item.category.name}</b>
                <div className="rank-track">
                  <span style={{ width: `${item.score * 100}%` }} />
                </div>
                <strong>{(item.score * 100).toFixed(2)}%</strong>
              </div>
            ))}
          </div>
        </article>
        <div className="result-actions">
          <Button onClick={() => navigate("classify")}>
            Identifikasi Sampah Lain <Icon name="arrow" size={18} />
          </Button>
          <Button variant="secondary" onClick={() => navigate("guide")}>
            Buka Panduan Sampah
          </Button>
          <Button variant="text" onClick={() => navigate("home")}>
            Kembali ke Beranda
          </Button>
        </div>
      </section>
    </main>
  );
}

function Guide() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("Semua");
  const [selected, setSelected] = useState<Category | null>(null);
  const groups = [
    "Semua",
    "Daur ulang",
    "Organik",
    "Khusus",
    "Guna ulang",
    "Residu",
  ];
  const filtered = useMemo(
    () =>
      categories.filter(
        (c) =>
          (group === "Semua" || c.group === group) &&
          `${c.name} ${c.short} ${c.examples}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [group, query],
  );
  return (
    <main>
      <PageHeader
        kicker="Belajar memilah"
        title={
          <>
            Panduan Mengenal <em>Sampah</em>
          </>
        }
        description="Pelajari berbagai jenis sampah dan cara mengelolanya dengan lebih bijak."
      />
      <section className="guide-shell section-shell">
        <div className="guide-tools">
          <label className="search-box">
            <Icon name="search" size={21} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari jenis sampah..."
            />
            <span>{filtered.length} kategori</span>
          </label>
          <div className="filters" aria-label="Filter kategori">
            {groups.map((item) => (
              <button
                key={item}
                className={group === item ? "active" : ""}
                onClick={() => setGroup(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="guide-grid">
          {filtered.map((category, index) => (
            <button
              className="guide-card"
              key={category.id}
              onClick={() => setSelected(category)}
            >
              <span className="guide-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className="guide-icon"
                style={{ background: category.color }}
              >
                <Icon name={category.icon} size={43} />
              </span>
              <span className="group-pill">{category.group}</span>
              <h2>{category.name}</h2>
              <p>{category.description}</p>
              <span className="learn-link">
                Pelajari selengkapnya <Icon name="arrow" size={18} />
              </span>
            </button>
          ))}
        </div>
        {!filtered.length && (
          <div className="no-results">
            <Icon name="search" size={36} />
            <h2>Kategori belum ditemukan</h2>
            <p>Coba gunakan kata kunci atau filter lain.</p>
          </div>
        )}
      </section>
      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelected(null)}
        >
          <div
            className="detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-title"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelected(null)}
              aria-label="Tutup panel"
            >
              <Icon name="close" />
            </button>
            <div className="detail-hero" style={{ background: selected.color }}>
              <span>{selected.group}</span>
              <Icon name={selected.icon} size={76} />
            </div>
            <div className="detail-content">
              <span className="kicker">Panduan kategori</span>
              <h2 id="detail-title">{selected.name}</h2>
              <p className="detail-lead">{selected.description}</p>
              <div className="detail-section">
                <span>01</span>
                <div>
                  <h3>Contoh yang umum</h3>
                  <p>{selected.examples}</p>
                </div>
              </div>
              <div className="detail-section">
                <span>02</span>
                <div>
                  <h3>Cara menangani</h3>
                  <p>{selected.recommendation}</p>
                </div>
              </div>
              <div className="detail-reminder">
                <Icon name="leaf" size={22} />
                <p>
                  Periksa aturan pengelolaan sampah di wilayahmu karena
                  fasilitas yang tersedia dapat berbeda.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function About({ navigate }: { navigate: (page: Page) => void }) {
  const team = [
    ["P1", "Jessica Veronica Napitupulu", "2902617806"],
    ["P2", "Nathaniel Owen Lim", "2902588365"],
    ["P3", "Richardo Imanuel Djari", "2902594475"],
    ["P4", "Sean Julian Susanto", "2902594784"],
    ["P5", "Wincent", "2902593466"],
  ];
  return (
    <main>
      <PageHeader
        kicker="Cerita di balik produk"
        title={
          <>
            Tentang <em>PILAH</em>
          </>
        }
        description="Membuat pengetahuan tentang sampah lebih mudah diakses melalui teknologi yang sederhana."
      />
      <section className="about-intro section-shell">
        <div className="about-poster">
          <div className="poster-orbit">
            <Icon name="leaf" size={72} />
          </div>
          <strong>
            Kenali.
            <br />
            Pilah.
            <br />
            <em>Kelola.</em>
          </strong>
          <small>Langkah kecil, kebiasaan baru.</small>
        </div>
        <div className="about-copy">
          <span className="kicker">Misi kami</span>
          <h2>
            Teknologi seharusnya membantu kita <em>bertindak lebih baik.</em>
          </h2>
          <p>
            PILAH dirancang untuk membuat klasifikasi sampah lebih mudah diakses
            melalui kecerdasan buatan. Platform ini membantu masyarakat
            mengenali kategori sampah dan memahami cara penanganannya tanpa
            istilah yang rumit.
          </p>
          <p>
            Kami percaya perubahan dapat dimulai dari tindakan sederhana:
            melihat, mengenali, lalu memilah dengan lebih tepat.
          </p>
          <Button onClick={() => navigate("classify")}>
            Coba Klasifikasi <Icon name="arrow" size={18} />
          </Button>
        </div>
      </section>
      <section className="objectives">
        <div className="section-shell">
          <div className="section-heading split">
            <div>
              <span className="kicker light">Yang ingin kami capai</span>
              <h2>
                Membantu dari <em>tiga arah.</em>
              </h2>
            </div>
          </div>
          <div className="objective-grid">
            {[
              [
                "01",
                "Sederhana",
                "Membuat klasifikasi dapat digunakan siapa saja, tanpa akun dan tanpa pengetahuan teknis.",
              ],
              [
                "02",
                "Edukatif",
                "Mengubah setiap hasil prediksi menjadi kesempatan untuk mengenal sampah lebih dekat.",
              ],
              [
                "03",
                "Praktis",
                "Memberikan arahan singkat yang dapat diterapkan dalam keseharian.",
              ],
            ].map((item) => (
              <div className="objective-card" key={item[0]}>
                <span>{item[0]}</span>
                <h3>{item[1]}</h3>
                <p>{item[2]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="tech-team section-shell">
        <div className="tech-card">
          <div>
            <span className="kicker">Teknologi</span>
            <h2>Klasifikasi visual dengan YOLO11s</h2>
            <p>
              Model mempelajari pola visual dari gambar dan mengembalikan
              probabilitas untuk sepuluh kategori sampah. PILAH menampilkan
              kategori dengan keyakinan tertinggi beserta urutan prediksi
              lainnya.
            </p>
          </div>
          <div className="tech-diagram">
            <span>
              <Icon name="camera" />
            </span>
            <i />
            <span>
              <Icon name="spark" />
            </span>
            <i />
            <span>
              <Icon name="check" />
            </span>
          </div>
        </div>
        <div className="team-head">
          <span className="kicker">Tim proyek</span>
          <h2>
            Orang-orang di balik <em>PILAH</em>
          </h2>
          <p>Profil berikut dapat diperbarui seiring perkembangan proyek.</p>
        </div>
        <div className="team-grid">
          {team.map(([initials, name, role]) => (
            <div className="team-card" key={name}>
              <span>{initials}</span>
              <div>
                <h3>{name}</h3>
                <p>{role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const navigate = (next: Page) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <div className="app">
      <Navbar page={page} navigate={navigate} />
      {page === "home" && <Home navigate={navigate} />}
      {page === "classify" && (
        <Classify navigate={navigate} setResult={setResult} />
      )}
      {page === "result" && <Result navigate={navigate} result={result} />}
      {page === "guide" && <Guide />}
      {page === "about" && <About navigate={navigate} />}
      <Footer navigate={navigate} />
    </div>
  );
}
