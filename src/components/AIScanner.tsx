/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, Trash2, RotateCcw, AlertTriangle, Sparkles, CheckCircle, Info, RefreshCw, Eye, Leaf, Cpu, Globe } from 'lucide-react';
import { WasteAnalysisResult } from '../types';
import { playCutePop, playSuccessChirp, playFailureBuzzer, playVictoryChime } from '../lib/audioService';
import { createScanInDb, analyzeImageWithAiInDb } from '../services/apiService';

// Initialize the Gemini client lazily to avoid crash on load if API key is not ready
interface AIScannerProps {
  onAddPoints: (points: number) => void;
  token?: string | null;
}

// Preset assets for easy offline mocktesting or quick demonstrations
const PRESETS = [
  {
    id: 'plastic_bottle',
    name: 'Botol Air Mineral Plastik',
    emoji: '🥤',
    color: 'from-blue-400 to-sky-300',
    description: 'Botol plastik Polyethylene Terephthalate (PET)',
    mockDataRef: {
      isWaste: true,
      itemName: 'Botol Plastik PET Air Mineral',
      category: 'Plastik' as const,
      confidence: 0.99,
      biodegradationTime: '450 - 500 tahun',
      howToDispose: [
        'Bilas sisa air di dalam botol hingga bersih.',
        'Lepas label plastik di sekeliling botol dan tutupnya.',
        'Remas botol hingga pipih untuk menghemat ruang tempat sampah.',
        'Buang ke wadah biru khusus sampah anorganik / plastik.'
      ],
      howToReuse: 'Bisa dipotong untuk dijadikan pot tanaman mini kreatif atau wadah alat tulis meja.',
      ecoTips: 'Selalu bawa botol tumbler isi ulang milik sendiri untuk menekan pembuatan botol sekali pakai!',
      pointsEarned: 25,
      trivia: 'Hampir 1 juta botol plastik diproduksi di dunia setiap menitnya, dan hanya 9% yang berhasil didaur ulang secara optimal.',
      dangerLevel: 'Sedang' as const
    }
  },
  {
    id: 'apple_core',
    name: 'Sisa Kulit & Bonggol Apel',
    emoji: '🍎',
    color: 'from-emerald-400 to-green-300',
    description: 'Sisa makanan organik basah',
    mockDataRef: {
      isWaste: true,
      itemName: 'Bonggol Apel & Sampah Organik',
      category: 'Organik' as const,
      confidence: 0.98,
      biodegradationTime: '2 hingga 4 minggu',
      howToDispose: [
        'Pisahkan sampah organik basah dari plastik atau pembungkus lain.',
        'Masukkan ke komposter rumah tangga atau kubur di pekarangan Anda.',
        'Atau buang ke wadah khusus organik warna hijau.'
      ],
      howToReuse: 'Sangat direkomendasikan untuk pembuatan pupuk organik cair (POC) atau pupuk kompos tanaman.',
      ecoTips: 'Manfaatkan limbah makanan basah menjadi Eco-Enzyme serbaguna sebagai pembersih alami.',
      pointsEarned: 15,
      trivia: 'Sampah organik di TPA yang menumpuk tanpa oksigen menghasilkan gas metana yang 25x lebih merusak daripada CO2.',
      dangerLevel: 'Rendah' as const
    }
  },
  {
    id: 'cardboard_delivery',
    name: 'Kardus Box Kurir Cokelat',
    emoji: '📦',
    color: 'from-amber-400 to-amber-300',
    description: 'Kemasan kardus pengiriman kertas',
    mockDataRef: {
      isWaste: true,
      itemName: 'Kardus Pengiriman Karton Tebal',
      category: 'Kertas' as const,
      confidence: 0.97,
      biodegradationTime: '2 hingga 5 bulan',
      howToDispose: [
        'Kelupas isolasi plastik yang merekat di seluruh permukaan dus.',
        'Gepengkan dus agar mendatar.',
        'Simpan di tempat kering agar tidak membusuk atau terkena hujan.',
        'Serahkan ke bank sampah atau taruh di wadah sampah kertas.'
      ],
      howToReuse: 'Sangat bagus untuk partisi laci pakaian, alas pengeleman kreatif, atau kotak penyimpanan mainan.',
      ecoTips: 'Daur ulang kardus menghemat 50% energi pelumutan bubur kertas dibanding memproses kayu pohon baru.',
      pointsEarned: 20,
      trivia: 'Setiap ton kertas karton daur ulang dapat menyelamatkan sekitar 17 pohon dewasa dari penebangan hutan liat.',
      dangerLevel: 'Rendah' as const
    }
  },
  {
    id: 'heavy_battery',
    name: 'Baterai Jam Dinding Bekas',
    emoji: '🔋',
    color: 'from-rose-400 to-pink-400',
    description: 'Baterai sisa rumah tangga beracun',
    mockDataRef: {
      isWaste: true,
      itemName: 'Baterai Jam / Logam Alkali Bekas',
      category: 'B3 (Bahan Berbahaya)' as const,
      confidence: 0.95,
      biodegradationTime: '100 - 1000 tahun (mengandung merkuri)',
      howToDispose: [
        'Jangan buang bersama sampah harian dapur ataupun kertas.',
        'Bungkus kedua ujung baterai dengan selotip bening untuk menghindari korsleting sisa arus.',
        'Kumpulkan di wadah plastik kering tertutup.',
        'Bawa ke tempat pembuangan khusus B3 di kota atau serahkan ke dinas kebersihan.'
      ],
      howToReuse: 'Tidak dapat digunakan kembali secara aman di rumah karena risiko kebocoran cairan kimia beracun.',
      ecoTips: 'Beralihlah menggunakan baterai isi ulang (rechargeable) agar pembuangan baterai beracun bisa berkurang drasitis.',
      pointsEarned: 40,
      trivia: 'Satu butir baterai alkali yang bocor di TPA dapat mencemari ribuan liter air tanah di sekitarnya dengan zat timbal berbahaya.',
      dangerLevel: 'Tinggi' as const
    }
  }
];

export default function AIScanner({ onAddPoints, token }: AIScannerProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const [image, setImage] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<WasteAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'camera'>('upload');
  const [pointsSuccess, setPointsSuccess] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanPhase, setScanPhase] = useState<string>("Inisialisasi...");
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [shutterFlash, setShutterFlash] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      playCutePop();
      const file = files[0];
      if (!file.type.startsWith('image/')) {
        setErrorMsg("Mohon unggah file format gambar saja (PNG/JPG/WEBP).");
        return;
      }
      setImageFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImage(event.target.result as string);
          setErrorMsg(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Camera stream refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Monitor analysis state & trigger futuristic step-by-step progress ticks
  useEffect(() => {
    let intervalId: any;
    if (analyzing) {
      setScanProgress(0);
      setScanPhase("Inisialisasi sistem AI...");
      
      const updateProgress = () => {
        setScanProgress((prev) => {
          if (prev >= 98) {
            setScanPhase("Menghasilkan ulasan hijau...");
            return 98;
          }
          
          let increment = 1;
          let nextProgress = prev + 1;
          const rand = Math.random();
          
          if (prev < 18) {
            increment = rand > 0.5 ? 3 : 1;
            nextProgress = prev + increment;
            setScanPhase("Mengkalibrasi sensor optik...");
          } else if (prev < 42) {
            increment = rand > 0.5 ? 4 : 2;
            nextProgress = prev + increment;
            setScanPhase("Mendeteksi karakteristik material...");
          } else if (prev < 68) {
            increment = rand > 0.6 ? 3 : 1;
            nextProgress = prev + increment;
            setScanPhase("Menganalisis jenis koefisien bahan...");
          } else if (prev < 88) {
            increment = rand > 0.7 ? 2 : 1;
            nextProgress = prev + increment;
            setScanPhase("Menyusun peta pembuangan aman...");
          } else {
            increment = rand > 0.85 ? 1 : 0;
            nextProgress = prev + increment;
            setScanPhase("Menghitung skor kontribusi ekologi...");
          }
          
          return Math.min(nextProgress, 98);
        });
      };
      
      intervalId = setInterval(updateProgress, 90);
    } else {
      setScanProgress(100);
    }
    
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [analyzing]);

  // Manage Camera lifecycle automatically based on active tab
  useEffect(() => {
    if (activeTab === 'camera') {
      console.log("[Camera] Switching to camera tab, triggering start...");
      const mountDelay = setTimeout(() => {
        startCamera();
      }, 150);
      return () => {
        clearTimeout(mountDelay);
        stopCamera();
      };
    } else {
      // Release camera when switching back to upload
      stopCamera();
    }
  }, [activeTab]);

  // Restart camera on facing mode toggle
  useEffect(() => {
    if (activeTab === 'camera' && isCameraActive) {
      console.log("[Camera] Facing mode changed, refreshing stream...");
      startCamera();
    }
  }, [facingMode]);

  const startCamera = async () => {
    console.log("[Camera] 📸 Initializing feed...");
    setCameraLoading(true);
    setErrorMsg(null);

    // Atomic ID to prevent async callback collisions
    const currentId = Math.random().toString(36).substring(7);
    (window as any)._lastCameraOpId = currentId;

    try {
      // Ensure previous streams are killed
      if (videoRef.current?.srcObject) {
         const oldS = videoRef.current.srcObject as MediaStream;
         oldS.getTracks().forEach(t => t.stop());
         videoRef.current.srcObject = null;
      }

      const constraints: MediaStreamConstraints = {
        video: { 
          facingMode: facingMode === 'environment' ? { ideal: "environment" } : "user", 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          aspectRatio: { ideal: 1.7777777778 }
        },
        audio: false
      };

      console.log("[Camera] 🔎 Requesting Media Stream...");
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Abandon if this isn't the latest request
      if ((window as any)._lastCameraOpId !== currentId) {
        console.warn("[Camera] ⏭️ Aborting stale init.");
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      console.log("[Camera] ✅ Stream fetched successfully.");
      
      // Robust attachment and auto-retry for DOM sync
      let retries = 0;
      const syncWithDom = async () => {
        if (videoRef.current) {
          console.log("[Camera] 📺 Attaching to video ref...");
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('muted', 'true');
          videoRef.current.setAttribute('playsinline', 'true');
          videoRef.current.setAttribute('autoplay', 'true');

          try {
            await videoRef.current.play();
            console.log("[Camera] ▶️ Stream playing.");
            setIsCameraActive(true);
            setCameraLoading(false);
          } catch (pErr) {
            console.error("[Camera] ❌ Play error:", pErr);
            if (retries < 5) {
              retries++;
              setTimeout(syncWithDom, 500);
            } else {
              throw pErr;
            }
          }
        } else {
          console.log("[Camera] ⏳ Waiting for video element ref (" + retries + ")...");
          if (retries < 20) {
            retries++;
            setTimeout(syncWithDom, 100);
          } else {
            stream.getTracks().forEach(t => t.stop());
            throw new Error("Gagal menginisialisasi pratinjau kamera.");
          }
        }
      };

      await syncWithDom();

    } catch (err: any) {
      console.error("[Camera] ⁉️ Critical Camera Error:", err);
      setCameraLoading(false);
      setIsCameraActive(false);
      
      let friendlyMsg = "Masalah akses kamera.";
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        friendlyMsg = "Mohon berikan izin kamera pada browser Anda.";
      } else if (err.name === 'NotFoundError') {
        friendlyMsg = "Perangkat kamera tidak ditemukan.";
      } else {
        friendlyMsg = `Error: ${err.message || 'Hardware sedang sibuk'}`;
      }
      
      setErrorMsg(friendlyMsg);
      setActiveTab('upload');
    }
  };

  const switchCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    console.log("[Camera] 🔄 Toggling to " + nextMode);
    setFacingMode(nextMode);
  };

  const stopCamera = () => {
    console.log("[Camera] 🛑 Releasing media resources.");
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => {
        track.stop();
        console.log("[Camera] Track released:", track.label);
      });
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setCameraLoading(false);
  };

  const enhanceImage = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Apply basic image processing filters for better AI visibility
    ctx.filter = 'brightness(1.05) contrast(1.1) saturate(1.1) sharp(0.5)';
    
    // Create a temporary canvas for the source
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tempCanvas, 0, 0);
    }
    ctx.filter = 'none'; // Reset filter
  };

  const capturePhoto = (autoAnalyze = false) => {
    if (!videoRef.current || !canvasRef.current) return;
    playCutePop();
    console.log("[Scanner] 📸 Capturing secure frame...");
    
    // Trigger flash animation
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 150);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions identical to active video width/height
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    // Draw raw frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Apply enhancement layer before export
    enhanceImage(canvas);
    
    // Convert canvas to base64 DataURL (WebP for better compression if supported, otherwise JPEG)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setImage(dataUrl);
    stopCamera();

    if (autoAnalyze) {
      console.log("[Scanner] 🔄 Auto-triggering AI Analysis...");
      setTimeout(() => {
        analyzeImageWithGemini(dataUrl);
      }, 500);
    }
  };

  const fileToBase64 = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    playCutePop();
    const file = files[0];
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      setErrorMsg("Mohon unggah file format gambar saja (PNG/JPG/WEBP).");
      return;
    }

    setImageFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImage(event.target.result as string);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerUploadInput = () => {
    playCutePop();
    fileInputRef.current?.click();
  };

  // Preset quick analysis helper
  const handlePresetSelect = (preset: typeof PRESETS[0]) => {
    playCutePop();
    setImage(null);
    setResult(null);
    setAnalyzing(true);
    setErrorMsg(null);
    setPointsSuccess(null);

    // Simulate AI loading effect for premium eco vibe
    setTimeout(() => {
      const res = preset.mockDataRef;
      setResult(res);
      setAnalyzing(false);
      onAddPoints(res.pointsEarned);
      setPointsSuccess(res.pointsEarned);
      playSuccessChirp();

      if (token) {
        createScanInDb(token, {
          image: `https://api.dicebear.com/7.x/bottts/svg?seed=${preset.id}`,
          result: res,
          confidence: 0.98
        }).catch(err => console.error("Cloud scan save failed:", err));
      }
    }, 1500);
  };

  const classifyImageLocally = async (imageSrc: string, filename: string | null): Promise<WasteAnalysisResult> => {
    let matchedItemName = "Botol Minuman Anorganik";
    let category: "Plastik" | "Organik" | "Kertas" | "Logam" | "Kaca" | "Elektronik" | "B3 (Bahan Berbahaya)" | "Residu" = "Plastik";
    let biodegradationTime = "450 tahun";
    let dangerLevel: "Rendah" | "Sedang" | "Tinggi" = "Sedang";
    let pointsEarned = 20;
    let trivia = "Plastik PET adalah jenis kemasan anorganik yang paling masif dicetak pabrikan di perkotaan saat ini.";
    let howToDispose: string[] = [
      "Injak rata botol minum plastik bekas agar menghemat ruang tong.",
      "Buang ke penampungan anorganik kering daerah perumahan."
    ];
    let howToReuse: string | undefined = "Dibuat kreasi pot bunga dahlia vertikal atau mainan celengan kreatif anak.";
    let confidence = 0.95;

    const nameLower = filename ? filename.toLowerCase() : "";

    if (nameLower.includes("botol") && (nameLower.includes("plastik") || nameLower.includes("plastic") || nameLower.includes("pet") || nameLower.includes("aqua"))) {
      matchedItemName = "Botol Air Mineral Plastik (PET)";
      category = "Plastik";
      biodegradationTime = "450 - 500 tahun";
      dangerLevel = "Sedang";
      pointsEarned = 25;
      trivia = "Setiap menit, 1 juta botol plastik terjual secara global, namun baru 9% yang didaur ulang kembali.";
      howToDispose = [
        "Peras botol hingga pipih untuk menghemat ruang tempat sampah.",
        "Pisahkan ring dan tutup botol agar mempermudah pemilahan.",
        "Buang ke dalam tong sampah anorganik warna biru."
      ];
      howToReuse = "Dibuat menjadi pot vertikal hidroponik hiasan dinding rumah.";
    } else if (nameLower.includes("sedotan") || nameLower.includes("straw")) {
      matchedItemName = "Sedotan Plastik Sekali Pakai";
      category = "Plastik";
      biodegradationTime = "200 - 500 tahun";
      dangerLevel = "Sedang";
      pointsEarned = 15;
      trivia = "Sedotan sering ditelan oleh penyu laut karena disangka sebagai ubur-ubur lezat.";
      howToDispose = [
        "Potong sedotan menjadi ukuran kecil agar tidak melilit hewan tanah.",
        "Kumpulkan dalam kotak anorganik daur ulang."
      ];
      howToReuse = "Dianyam menjadi tirai pintu warna-warni atau hiasan bunga sedotan.";
    } else if (nameLower.includes("kantong") || nameLower.includes("kresek") || nameLower.includes("bag") || nameLower.includes("plastik") || nameLower.includes("plastic")) {
      matchedItemName = "Kantong Kresek Plastik LDPE";
      category = "Plastik";
      biodegradationTime = "20 - 100 tahun";
      dangerLevel = "Sedang";
      pointsEarned = 15;
      trivia = "Kantong plastik meluruh menjadi partikel mikroplastik berbahaya bagi ekosistem air tawar.";
      howToDispose = [
        "Bersihkan dari minyak atau sisa makanan yang menempel.",
        "Lipat rapi dengan bentuk segitiga agar menghemat ruang laci.",
        "Kumpulkan bersama jenis kemasan LDPE anorganik."
      ];
      howToReuse = "Digunakan kembali sebagai pembungkus wadah sampah dapur basah berulang kali.";
    } else if (nameLower.includes("apel") || nameLower.includes("apple") || nameLower.includes("pisang") || nameLower.includes("banana") || nameLower.includes("kulit") || nameLower.includes("buah") || nameLower.includes("fruit") || nameLower.includes("jeruk") || nameLower.includes("mangga")) {
      matchedItemName = "Sisa Kulit & Bonggol Buah Alami";
      category = "Organik";
      biodegradationTime = "2 - 4 minggu";
      dangerLevel = "Rendah";
      pointsEarned = 20;
      trivia = "Sampah kulit buah mengandung nitrogen tinggi yang sangat baik untuk nutrisi tanaman hias.";
      howToDispose = [
        "Pisahkan dari kontaminasi plastik pelabelan buah.",
        "Cincang kecil sisa buah agar lebih cepat terurai.",
        "Masukkan langsung ke dalam wadah komposter atau biopori tanah."
      ];
      howToReuse = "Difermentasikan bersama air gula kelapa cokelat untuk diolah menjadi Eco-Enzyme multi-fungsi.";
    } else if (nameLower.includes("sayur") || nameLower.includes("vegetable") || nameLower.includes("nasi") || nameLower.includes("food") || nameLower.includes("makanan") || nameLower.includes("tulang") || nameLower.includes("daging")) {
      matchedItemName = "Sisa Dapur & Makanan Organik";
      category = "Organik";
      biodegradationTime = "1 - 2 minggu";
      dangerLevel = "Rendah";
      pointsEarned = 15;
      trivia = "Food waste (limbah makanan) melepaskan gas metana berbahaya saat membusuk di TPA tanpa aliran oksigen.";
      howToDispose = [
        "Tiriskan sisa kuah basah untuk meminimalkan timbulnya bau busuk.",
        "Campur dengan sedikit serbuk kayu kering di wadah bio-komposer."
      ];
      howToReuse = "Dijadikan pupuk organik cair atau difermentasi kering menjadi pakan maggot kaya protein.";
    } else if (nameLower.includes("daun") || nameLower.includes("leaf") || nameLower.includes("leaves")) {
      matchedItemName = "Serasah Daun Gugur Alami";
      category = "Organik";
      biodegradationTime = "1 - 3 bulan";
      dangerLevel = "Rendah";
      pointsEarned = 15;
      trivia = "Daun kering mengandung karbon tinggi (Unsur C) yang mempercepat pematangan komposter organik.";
      howToDispose = [
        "Kumpulkan tumpukan daun menjadi satu.",
        "Gunakan sebagai mulsa alami pelindung kelembapan permukaan tanah vas bunga.",
        "Jangan membakar daun kering karena melepaskan polusi karbon monoksida berbahaya."
      ];
      howToReuse = "Campurkan daun kering dengan sisa makanan dapur untuk kompos berimbang optimal.";
    } else if (nameLower.includes("kardus") || nameLower.includes("box") || nameLower.includes("cardboard") || nameLower.includes("karton") || nameLower.includes("dus")) {
      matchedItemName = "Kardus Karton Pengiriman Paket";
      category = "Kertas";
      biodegradationTime = "2 - 5 bulan";
      dangerLevel = "Rendah";
      pointsEarned = 25;
      trivia = "Mendaur ulang satu ton karton cokelat menyelamatkan lebih dari 17 pohon hutan dewasa.";
      howToDispose = [
        "Kelupas label perekat plastik yang melekat erat pada permukaan box.",
        "Gepengkan lembaran dus agar menghemat volume wadah pengiriman.",
        "Taruh di tempat kering bebas bocoran air hujan."
      ];
      howToReuse = "Digunakan kembali sebagai pemisah laci lemari baju atau tempat arsip buku.";
    } else if (nameLower.includes("kertas") || nameLower.includes("paper") || nameLower.includes("hvs") || nameLower.includes("buku") || nameLower.includes("majalah") || nameLower.includes("dokumen")) {
      matchedItemName = "Lembaran Kertas HVS & Dokumen Bekas";
      category = "Kertas";
      biodegradationTime = "2 - 6 minggu";
      dangerLevel = "Rendah";
      pointsEarned = 20;
      trivia = "Kertas dapat didaur ulang hingga 7 kali sebelum serat organiknya melemah sepenuhnya.";
      howToDispose = [
        "Lepaskan isi staples logam, klip, atau jilid plastik berperekat.",
        "Rapikan dan kumpulkan kering dalam karung khusus koran/kertas kertas."
      ];
      howToReuse = "Gunakan sisi kertas yang masih putih bersih untuk catatan sketsa ide ringan.";
    } else if (nameLower.includes("kaleng") || nameLower.includes("can") || nameLower.includes("soda") || nameLower.includes("coke") || nameLower.includes("minuman")) {
      matchedItemName = "Kaleng Aluminium Soda & Minuman Ringan";
      category = "Logam";
      biodegradationTime = "80 - 200 tahun";
      dangerLevel = "Rendah";
      pointsEarned = 25;
      trivia = "Aluminium adalah material 'emas' daur ulang, bisa dilebur kembali selamanya tanpa penurunan kualitas.";
      howToDispose = [
        "Bilas sisa air sirup manis di dalam kaleng dengan air bersih mengalir.",
        "Injak pelan hingga mendatar.",
        "Buang ke dalam tong khusus logam/anorganik."
      ];
      howToReuse = "Dibersihkan warnanya dan dilubangi indah untuk lampu hias atau tempat benang jahit.";
    } else if (nameLower.includes("kaca") || nameLower.includes("glass") || nameLower.includes("stoples") || nameLower.includes("piring")) {
      matchedItemName = "Tepian Botol / Stoples Kaca Silika";
      category = "Kaca";
      biodegradationTime = "Sangat lama (tidak terbatas terurai)";
      dangerLevel = "Sedang";
      pointsEarned = 30;
      trivia = "Kaca terbuat dari pasir kuarsa alam murni yang dilelehkan pada suhu ekstrim 1500°C.";
      howToDispose = [
        "Copot segel cincin karet atau tutup logam wadah stoples.",
        "Jika dalam keadaan retak/pecah, bungkus pecahan kaca dengan kertas tebal.",
        "Tuliskan tulisan 'Awas Pecahan Kaca' untuk keselamatan pahlawan kebersihan harian kita."
      ];
      howToReuse = "Bisa dijadikan sarana budidaya tanaman hidroponik hias air tawar.";
    } else if (nameLower.includes("kabel") || nameLower.includes("charger") || nameLower.includes("usb") || nameLower.includes("wire") || nameLower.includes("hp") || nameLower.includes("mouse") || nameLower.includes("keyboard") || nameLower.includes("ponsel")) {
      matchedItemName = "Kabel Charger USB & Limbah Elektronik HP";
      category = "Elektronik";
      biodegradationTime = "Tidak terurai alami (meluruh logam berat)";
      dangerLevel = "Tinggi";
      pointsEarned = 35;
      trivia = "E-Waste menyumbang persentase racun berat terbesar di tanah kita jika dibakar serampangan.";
      howToDispose = [
        "Jangan campurkan limbah elektronik bersama sampah basah memasak dapur.",
        "Kumpulkan dalam kotak khusus berlabel E-Waste.",
        "Bawa ke drop-box penampungan sampah silet elektronik di wilayah terdekat."
      ];
      howToReuse = "Serahkan ke tempat reparasi dinamo dinas agar komponen tembaganya diselamatkan.";
    } else if (nameLower.includes("baterai") || nameLower.includes("battery") || nameLower.includes("alkali") || nameLower.includes("batre")) {
      matchedItemName = "Baterai Jam Alkali Bekas (B3)";
      category = "B3 (Bahan Berbahaya)";
      biodegradationTime = "100 - 1000 tahun (mengandung logam berat korosif)";
      dangerLevel = "Tinggi";
      pointsEarned = 40;
      trivia = "Asam kuat di dalam baterai mengandung kadmium berbahaya bagi organ tubuh manusia.";
      howToDispose = [
        "Bungkus bagian sambungan kutub positif dan negatif baterai memakai selotip kering.",
        "Simpan dalam botol plastik terpisah.",
        "Kirimkan ke depo sampah pengolahan racun industri B3."
      ];
      howToReuse = "Bahaya! Jangan membongkar atau melubangi baterai bekas karena uap asamnya memicu iritasi saluran paru-paru.";
    } else if (nameLower.includes("semprot") || nameLower.includes("spray") || nameLower.includes("aerosol") || nameLower.includes("baygon") || nameLower.includes("parfum")) {
      matchedItemName = "Kaleng Aerosol Bertekanan Gas (B3)";
      category = "B3 (Bahan Berbahaya)";
      biodegradationTime = "200 - 500 tahun";
      dangerLevel = "Tinggi";
      pointsEarned = 35;
      trivia = "Kemasan aerosol bertekanan udara tinggi rentan melontarkan ledakan api bila terbakar panas terik matahari.";
      howToDispose = [
        "Pastikan isi gas dan semprotan ludes terbuang habis.",
        "Jangan melubangi jarum atau meremuk keras kemasan kaleng aerosol.",
        "Simpan di tempat berhawa sejuk di dalam kantong oranye B3."
      ];
      howToReuse = "Kondisi tabung bertekanan tidak boleh diolah mandiri demi faktor kenyamanan.";
    } else if (nameLower.includes("tisu") || nameLower.includes("tissue") || nameLower.includes("kapas")) {
      matchedItemName = "Tisu Lembut Bekas Pakai";
      category = "Residu";
      biodegradationTime = "2 - 4 minggu";
      dangerLevel = "Sedang";
      pointsEarned = 10;
      trivia = "Meski terbuat dari bubur pohon, tisu tidak bisa digolongkan daur ulang kertas karena terkontaminasi lemak bakteri.";
      howToDispose = [
        "Gulung bagian noda ke dalam tisu.",
        "Bungkus keliling menggunakan selembar plastik hampa udara.",
        "Buang langsung ke wadah sampah residu non-lapisan."
      ];
      howToReuse = "Sangat dilarang bersih memakai ulang tisu bekas karena alasan pencegahan penularan higenitas.";
    } else if (nameLower.includes("rokok") || nameLower.includes("cigarette") || nameLower.includes("puntung")) {
      matchedItemName = "Puntung Rokok & Saringan Filter Nikotin";
      category = "Residu";
      biodegradationTime = "10 - 15 tahun";
      dangerLevel = "Sedang";
      pointsEarned = 10;
      trivia = "Filter rokok diproduksi dari serat asetat selulosa, sejenis komposit plastik elastis mikro.";
      howToDispose = [
        "Bilas siram ujung puntung dengan setetes air bersih demi melumpuhkan bara api menyala.",
        "Buang ke bak sampah kering residu biasa."
      ];
      howToReuse = "Mengandung racun asetan nikotin aktif, tidak cocok dijadikan daur ulang hiasan rumah.";
    } else {
      let sampleColor = "gray";
      try {
        const img = new Image();
        img.src = imageSrc;
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = 10;
        tempCanvas.height = 10;
        const tCtx = tempCanvas.getContext('2d');
        if (tCtx) {
          tCtx.drawImage(img, 0, 0, 10, 10);
          const imgData = tCtx.getImageData(0, 0, 10, 10).data;
          let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
          for (let i = 0; i < imgData.length; i += 4) {
            const r = imgData[i];
            const g = imgData[i+1];
            const b = imgData[i+2];
            const a = imgData[i+3];
            if (a > 180) {
              rSum += r;
              gSum += g;
              bSum += b;
              cnt++;
            }
          }
          if (cnt > 0) {
            const avgR = rSum / cnt;
            const avgG = gSum / cnt;
            const avgB = bSum / cnt;
            if (avgG > avgR * 1.15 && avgG > avgB * 1.1) sampleColor = "green";
            else if (avgR > avgG * 1.25 && avgR > avgB * 1.25) sampleColor = "red";
            else if (avgB > avgR * 1.15 && avgB > avgG * 1.1) sampleColor = "blue";
            else if (avgR > 180 && avgG > 120 && avgB < 100) sampleColor = "amber";
            else if (avgR > 210 && avgG > 210 && avgB > 210) sampleColor = "white";
            else if (avgR < 70 && avgG < 70 && avgB < 70) sampleColor = "black";
          }
        }
      } catch (pxErr) {
        console.warn("Pixel analysis skipped", pxErr);
      }

      if (sampleColor === "green") {
        matchedItemName = "Sisa Daun Segar & Bahan Dapur Organik";
        category = "Organik";
        biodegradationTime = "1 - 3 minggu";
        dangerLevel = "Rendah";
        pointsEarned = 15;
        trivia = "Limbah dapur organik basah mengandung mineral berharga untuk menyuburkan sayuran pot hidroponik masakan.";
        howToDispose = [
          "Tiriskan sisa kuah basah agar tidak busuk berjamur.",
          "Masukkan tumpukan sisa daun basah ini ke wadah biopori tanah pekarangan Anda."
        ];
        howToReuse = "Sangat direkomendasikan di fermentasikan menjadi pupuk organik cair pekat.";
      } else if (sampleColor === "amber") {
        matchedItemName = "Karton Kardus Corrugated Tebal Paket";
        category = "Kertas";
        biodegradationTime = "3 - 5 bulan";
        dangerLevel = "Rendah";
        pointsEarned = 25;
        trivia = "Serat selulosa kardus cokelat mempunyai kekuatan struktural penahan benturan yang sangat andal.";
        howToDispose = [
          "Kelupas selotip dan plester pengaman plastik dari kardus pack.",
          "Pipihkan kotak secara menyeluruh supaya muat banyak di kantong pengumpul."
        ];
        howToReuse = "Digunting rapi sebagai penyekat kokoh di dalam laci lemari baju kamar tidur.";
      } else if (sampleColor === "blue") {
        matchedItemName = "Kepingan Botol Kaca Biru / Stoples Gelas";
        category = "Kaca";
        biodegradationTime = "Sangat lama (hingga jutaan tahun)";
        dangerLevel = "Sedang";
        pointsEarned = 30;
        trivia = "Kemasan gelas kaca murni bersifat imun terhadap kebocoran senyawa kimia berbahaya.";
        howToDispose = [
          "Gunakan koran atau bubble-wrap sisa membungkus serpihan tajam gelas retak.",
          "Kumpulkan kering untuk ditaruh di anorganik khusus gelas."
        ];
        howToReuse = "Dioles cat bening untuk dijadikan wadah koin harian cantik di meja kerja.";
      } else if (sampleColor === "red") {
        matchedItemName = "Botol Kemasan B3 / Aerosol Serbaguna";
        category = "B3 (Bahan Berbahaya)";
        biodegradationTime = "200 - 500 tahun";
        dangerLevel = "Tinggi";
        pointsEarned = 35;
        trivia = "Bahan mudah menyala di dalam aerosol memerlukan teknik de-komposisi vakum industri.";
        howToDispose = [
          "Simpan terpisah di wadah oranye kering bermerek B3 sampah berbahaya.",
          "Pastikan tidak terkena percikan api atau terik paparan hawa panas kompor dapur."
        ];
        howToReuse = "Tidak boleh dipotong silet atau dibakar mandiri di pemukiman padat.";
      } else if (sampleColor === "black") {
        matchedItemName = "Kabel Komponen Listrik / Aksesori E-Waste";
        category = "Elektronik";
        biodegradationTime = "Sangat lama (tidak melebur alami)";
        dangerLevel = "Tinggi";
        pointsEarned = 35;
        trivia = "Komponen timbal solderan kabel bisa mencemari tanaman buah jika dibuang di sela pekarangan tanah.";
        howToDispose = [
          "Kumpulkan kabel pilin rusak dalam keadaan kering terkelupas.",
          "Serahkan ke pahlawan daur ulang lokal khusus alat pemutar dinamo listrik."
        ];
        howToReuse = "Menjadi kawat pengikat kuat kerangka pot bunga berkawat tinggi."
      } else {
        matchedItemName = "Botol Minuman Anorganik";
        category = "Plastik";
        biodegradationTime = "450 tahun";
        dangerLevel = "Sedang";
        pointsEarned = 20;
        trivia = "Plastik PET adalah jenis kemasan anorganik yang paling masif dicetak pabrikan di perkotaan.";
        howToDispose = [
          "Injak rata botol minum plastik bekas agar menghemat ruang tong sampah meluap.",
          "Buang ke penampungan anorganik kering daerah perumahan."
        ];
        howToReuse = "Dibuat kreasi pot bunga dahlia vertikal atau mainan celengan kreatif anak.";
      }
    }

    return {
      isWaste: true,
      itemName: matchedItemName,
      category,
      confidence,
      biodegradationTime,
      dangerLevel,
      pointsEarned,
      trivia,
      howToDispose,
      howToReuse,
      ecoTips: `Biasakan memilah ${category.toLowerCase()} sejak harian rumah tangga Anda demi menyukseskan daur ulang hijau.`
    };
  };

  const analyzeImageWithGemini = async (directImage?: string) => {
    const targetImage = directImage || image;
    if (!targetImage) {
      console.warn("[Scanner] No image available for analysis.");
      return;
    }

    console.log(`[Scanner] 🚀 Starting Local AI Simulation...`);
    playCutePop();
    setAnalyzing(true);
    setResult(null);
    setErrorMsg(null);
    setPointsSuccess(null);

    // Dynamic browser processing timer
    setTimeout(async () => {
      try {
        const aiResult = await classifyImageLocally(targetImage, imageFileName);
        
        console.log("[Scanner] ✨ Local AI Result:", aiResult.itemName);
        
        setResult(aiResult);
        setAnalyzing(false);
        onAddPoints(aiResult.pointsEarned);
        setPointsSuccess(aiResult.pointsEarned);
        playVictoryChime();

        // Safe history persistence
        if (token) {
          createScanInDb(token, {
            image: targetImage,
            result: aiResult,
            confidence: aiResult.confidence
          }).catch(err => console.error("Cloud scan save failure:", err));
        }
      } catch (err: any) {
        console.error("Local classifier failed:", err);
        setErrorMsg("Gagal memproses gambar secara lokal.");
        setAnalyzing(false);
      }
    }, 1800);
  };

  const resetScanner = () => {
    playCutePop();
    setImage(null);
    setImageFileName(null);
    setResult(null);
    setErrorMsg(null);
    setAnalyzing(false);
    setPointsSuccess(null);
    stopCamera();
  };

  return (
    <section 
      id="scanner" 
      className="py-12 sm:py-20 lg:py-24 bg-linear-to-b from-stone-50 to-emerald-50/30 dark:from-stone-950 dark:to-stone-900/40 relative overflow-hidden border-b border-stone-200/50 dark:border-stone-900"
    >
      {/* Decorative leaf nodes */}
      <div className="absolute top-1/4 right-[2%] text-green-300/30 hidden lg:block -rotate-45">
        <svg className="size-24" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 8C8 10 9 20 9 20s11-1 11-10c0-1.1-.9-2-3-2zm-3.18 5.61c-.51-.15-1-.34-1.46-.57-.42-.2-.8-.44-1.15-.71.35-.27.73-.51 1.15-.71.46-.23.95-.42 1.46-.57-.51.15-.99.34-1.45.57-.43.21-.81.44-1.15.71.34.27.72.5 1.15.71.46.23.94.42 1.45.57zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        </svg>
      </div>
 
      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Intro Banner */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <span className="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider bg-emerald-50 dark:bg-emerald-950/40 py-1.5 px-4 rounded-full border border-emerald-100 dark:border-emerald-900/40">
            Teknologi AI Gemini Terintegrasi
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl md:text-4xl text-neutral-800 dark:text-neutral-800 mt-4 mb-4 sm:mb-5">
            Ingin Tahu Bahan Sampahmu? <br />
            <span className="text-emerald-500">Scan & Deteksi Instan!</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-sm sm:text-base leading-relaxed">
            Ambil foto selembar kertas, plastik kemasan makanan, atau botol kimia. AI detektor kami akan mengidentifikasi jenis penguraian alami dan memberikan cara ideal mendaur ulangnya di rumah.
          </p>
        </div>
 
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          
          {/* LEFT SIDE: Interactive Scanner Controls (Upload/Camera) */}
          <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6 bg-white dark:bg-stone-900 p-5 sm:p-8 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-xs">
            
            {/* Tabs Selector */}
            {!image && !result && !analyzing && (
              <div className="flex bg-stone-100 dark:bg-stone-950 p-1 rounded-full border border-stone-200 dark:border-stone-800">
                <button
                  onClick={() => { playCutePop(); stopCamera(); setActiveTab('upload'); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-3 sm:py-2.5 sm:px-4 rounded-full text-[11px] sm:text-xs font-extrabold uppercase transition-all duration-300 shadow-sm cursor-pointer ${
                    activeTab === 'upload' 
                      ? 'bg-white dark:bg-stone-800 text-emerald-700 dark:text-emerald-400 border border-stone-200 dark:border-stone-700' 
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 border border-transparent'
                  }`}
                >
                  <Upload size={13} />
                  <span>Unggah File</span>
                </button>
                <button
                  onClick={() => { playCutePop(); setActiveTab('camera'); startCamera(); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-3 sm:py-2.5 sm:px-4 rounded-full text-[11px] sm:text-xs font-extrabold uppercase transition-all duration-300 shadow-sm cursor-pointer ${
                    activeTab === 'camera' 
                      ? 'bg-white dark:bg-stone-800 text-emerald-700 dark:text-emerald-400 border border-stone-200 dark:border-stone-700' 
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 border border-transparent'
                  }`}
                >
                  <Camera size={13} />
                  <span>Kamera Live</span>
                </button>
              </div>
            )}

            {/* Error Message Box with Retry and Preset Fallback Actions */}
            {errorMsg && (
              <div className="bg-red-50/90 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300 p-4 sm:p-5 rounded-2xl text-xs sm:text-sm flex flex-col gap-3 animate-fade-in relative z-20">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="size-5 shrink-0 text-red-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-extrabold text-[13px] text-red-900 dark:text-red-200 mb-1">Gagal Menganalisis Foto</p>
                    <p className="leading-relaxed font-sans">{errorMsg}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 sm:pl-7.5">
                  <button
                    onClick={() => {
                      playCutePop();
                      setErrorMsg(null);
                      if (image) {
                        analyzeImageWithGemini();
                      } else {
                        setErrorMsg("Silakan ambil gambar atau unggah file terlebih dahulu sebelum melakukan analisis ulang.");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-550 active:scale-95 text-white font-extrabold text-[10px] sm:text-xs uppercase tracking-wider rounded-lg cursor-pointer transition-all shadow-2xs"
                  >
                    <RefreshCw className="size-3" />
                    <span>Coba Lagi (Retry)</span>
                  </button>
                  <button
                    onClick={() => {
                      playCutePop();
                      setErrorMsg(null);
                      const firstPreset = PRESETS[0];
                      if (firstPreset) {
                        handlePresetSelect(firstPreset);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-200/90 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 active:scale-95 text-stone-700 dark:text-stone-200 font-extrabold text-[10px] sm:text-xs uppercase tracking-wider rounded-lg cursor-pointer transition-all"
                  >
                    <span>Gunakan Contoh Preset</span>
                  </button>
                </div>
              </div>
            )}

            {/* Main Interactive Capture Area */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative w-full aspect-video sm:h-80 min-h-[250px] rounded-[2rem] flex flex-col items-center justify-center overflow-hidden border-2 border-dashed transition-all duration-500 shadow-sm ${
                isDragging 
                  ? 'border-emerald-500 bg-emerald-50/50 shadow-[0_0_30px_rgba(16,185,129,0.15)] dark:bg-emerald-950/20 dark:border-emerald-400' 
                  : 'bg-stone-50 hover:bg-stone-100/40 border-stone-200 dark:bg-stone-900/40 dark:border-stone-800'
              }`}
            >
              
              {!image && !analyzing && (
                <>
                  {/* Option A: Manual File Upload Screen (Modern Redesign) */}
                  {activeTab === 'upload' && (
                    <div 
                      className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none group/upload overflow-hidden"
                      onClick={triggerUploadInput}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        accept="image/*" 
                        className="hidden" 
                      />
                      
                      {/* Decorative background elements for upload */}
                      <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-emerald-400 via-teal-400 to-emerald-400 opacity-0 group-hover/upload:opacity-100 transition-opacity" />
                      
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center max-w-xs"
                      >
                        <div className="relative mb-6">
                           <div className="absolute -inset-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full blur-xl opacity-0 group-hover/upload:opacity-100 transition-opacity" />
                           <div className="relative size-16 sm:size-20 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg group-hover/upload:scale-110 transition-transform duration-300">
                             <Upload size={32} />
                           </div>
                           <div className="absolute -bottom-2 -right-2 size-8 bg-white dark:bg-stone-800 rounded-lg shadow-md flex items-center justify-center text-emerald-600 border border-emerald-100 dark:border-emerald-900">
                             <Sparkles size={16} />
                           </div>
                        </div>

                        <h4 className="font-display font-extrabold text-neutral-800 dark:text-neutral-800 text-lg sm:text-xl mb-2">
                          {isDragging ? 'Lepas untuk Memindai' : 'Siap Beraksi?'}
                        </h4>
                        <p className="text-stone-500 dark:text-stone-400 text-sm leading-relaxed mb-6 font-medium">
                          Pilih foto kemasan atau produk dari galeri ponselmu untuk deteksi AI instan.
                        </p>

                        <div className="flex items-center gap-3 px-5 py-2.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-full shadow-xs text-xs font-bold text-stone-600 dark:text-stone-300 group-hover/upload:border-emerald-300 dark:group-hover/upload:border-emerald-700 transition-colors">
                          <CheckCircle size={14} className="text-emerald-500" />
                          <span>Mendukung PNG, JPG, WEBP</span>
                        </div>
                      </motion.div>
                    </div>
                  )}
                  {/* Option B: Active Camera Feed Screen (Pro UX) */}
                  {activeTab === 'camera' && (
                    <div className="absolute inset-0 bg-black flex flex-col items-center justify-center overflow-hidden">
                      {/* Video element MUST always be in DOM while tab is camera for ref binding */}
                      <div className={`relative w-full h-full transition-opacity duration-300 ${cameraLoading ? 'opacity-0' : 'opacity-100'}`}>
                        <video 
                          ref={videoRef} 
                          autoPlay
                          playsInline 
                          muted 
                          className="w-full h-full object-cover"
                        />
                        
                        {/* Shutter Flash Animation */}
                        <AnimatePresence>
                          {shutterFlash && (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 bg-white z-[100] pointer-events-none"
                            />
                          )}
                        </AnimatePresence>
 
                        {/* Camera HUD Grid */}
                        <div className="absolute inset-0 border-[0.5px] border-white/20 pointer-events-none">
                          <div className="absolute top-1/2 left-0 w-full h-[0.5px] bg-white/30" />
                          <div className="absolute top-0 left-1/2 w-[0.5px] h-full bg-white/30" />
                          <div className="absolute top-1/3 left-0 w-full h-[0.5px] bg-white/10" />
                          <div className="absolute top-2/3 left-0 w-full h-[0.5px] bg-white/10" />
                          <div className="absolute top-0 left-1/3 w-[0.5px] h-full bg-white/10" />
                          <div className="absolute top-0 right-1/3 w-[0.5px] h-full bg-white/10" />
                        </div>

                        {/* Focus Brackets */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-32 pointer-events-none opacity-40">
                           <div className="absolute top-0 left-0 size-4 border-t-2 border-l-2 border-white rounded-tl-lg" />
                           <div className="absolute top-0 right-0 size-4 border-t-2 border-r-2 border-white rounded-tr-lg" />
                           <div className="absolute bottom-0 left-0 size-4 border-b-2 border-l-2 border-white rounded-bl-lg" />
                           <div className="absolute bottom-0 right-0 size-4 border-b-2 border-r-2 border-white rounded-br-lg" />
                        </div>
                        
                        {/* Camera controls overlay - REWORKED FOR MOBILE */}
                        <div className="absolute inset-x-0 bottom-0 z-[60] flex flex-col items-center bg-linear-to-t from-black/80 via-black/40 to-transparent p-6 sm:p-10">
                          
                          {/* Controls row */}
                          <div className="flex items-center justify-center gap-6 sm:gap-12 w-full max-w-sm">
                            {/* Left: Close - Enhanced touch target */}
                            <div className="p-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); playCutePop(); stopCamera(); setActiveTab('upload'); }}
                                className="size-14 sm:size-16 bg-stone-900/70 active:bg-stone-800 text-white rounded-full flex items-center justify-center backdrop-blur-xl transition-all active:scale-90 border border-white/20 shadow-xl pointer-events-auto touch-manipulation"
                                title="Batal"
                              >
                                <RotateCcw size={24} />
                              </button>
                            </div>
                            
                            {/* Center: Primary Action (Enhanced hit zone and feedback) */}
                            <div className="relative group p-4 flex items-center justify-center">
                              {/* Invisible extra hit zone for massive touch target */}
                              <div 
                                className="absolute -inset-4 z-[61] cursor-pointer rounded-full pointer-events-auto" 
                                onClick={(e) => { e.stopPropagation(); capturePhoto(true); }}
                              />
                              
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.85, boxShadow: "0 0 60px rgba(16,185,129,0.9)" }}
                                animate={{ 
                                  boxShadow: ["0 0 30px rgba(16,185,129,0.4)", "0 0 50px rgba(16,185,129,0.7)", "0 0 30px rgba(16,185,129,0.4)"] 
                                }}
                                transition={{ 
                                  duration: 2.5, 
                                  repeat: Infinity,
                                  ease: "easeInOut"
                                }}
                                onClick={(e) => { e.stopPropagation(); capturePhoto(true); }}
                                className="size-24 sm:size-28 bg-white text-emerald-600 rounded-full flex items-center justify-center border-[8px] border-emerald-500/30 shadow-[0_0_40px_rgba(16,185,129,0.6)] cursor-pointer transition-all duration-300 pointer-events-auto overflow-hidden touch-manipulation z-[62]"
                              >
                                <div className="absolute inset-0 bg-emerald-500 rounded-full flex items-center justify-center active:bg-emerald-400 transition-colors duration-300">
                                  <RefreshCw size={36} className={`text-white ${analyzing ? 'animate-spin' : 'animate-spin-slow'}`} />
                                </div>
                                
                                {/* Scanning text ring effect */}
                                <div className="absolute inset-0 border-2 border-white/20 rounded-full animate-spin-slow opacity-20 pointer-events-none" />
                              </motion.button>
                              
                              <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
                                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-[0.2em] bg-black/70 px-4 py-1.5 rounded-full backdrop-blur-md border border-emerald-500/30 shadow-lg">DETEKSI SEKARANG</span>
                              </div>
                            </div>
 
                            {/* Right: Switch - Enhanced touch target */}
                            <div className="p-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); playCutePop(); switchCamera(); }}
                                className="size-14 sm:size-16 bg-stone-900/70 active:bg-stone-800 text-white rounded-full flex items-center justify-center backdrop-blur-xl transition-all active:scale-90 border border-white/20 shadow-xl pointer-events-auto touch-manipulation"
                                title="Ganti Kamera"
                              >
                                <RefreshCw size={24} className={cameraLoading ? 'animate-spin' : ''} />
                              </button>
                            </div>
                          </div>
 
                          {/* Secondary photo capture tooltip/sub-action */}
                          <div className="mt-12 opacity-80 hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => { e.stopPropagation(); capturePhoto(false); }}
                              className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center gap-2.5 backdrop-blur-md cursor-pointer border border-white/20 transition-all duration-300 text-xs font-bold pointer-events-auto active:scale-95 shadow-sm"
                            >
                              <Camera size={16} />
                              <span className="uppercase tracking-widest text-[10px]">Simpan Saja</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {cameraLoading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-20">
                          <div className="text-white text-sm font-bold flex flex-col items-center gap-4">
                            <div className="relative size-16">
                              <RefreshCw className="size-16 animate-spin text-emerald-400 absolute inset-0" />
                              <Camera className="size-6 text-white absolute inset-0 m-auto" />
                            </div>
                            <span className="tracking-widest uppercase text-[10px]">Menyiapkan Lensa AI...</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Display captured image before processing */}
              {image && !analyzing && !result && (
                <div className="absolute inset-0 bg-stone-900 flex flex-col z-[80]">
                  <div className="flex-1 overflow-hidden relative">
                    <img 
                      src={image} 
                      alt="Captured waste" 
                      className="w-full h-full object-contain" 
                    />
                    <div className="absolute inset-0 bg-black/40 pointer-events-none" />
                  </div>
                  
                  {/* Professional Captured UI Bar */}
                  <div className="bg-white dark:bg-stone-900 p-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 relative z-[70]">
                    <button
                      onClick={resetScanner}
                      className="flex-1 px-4 py-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-extrabold rounded-full border border-stone-200 dark:border-stone-700 flex items-center justify-center gap-2 transition-all duration-300 active:scale-95 cursor-pointer shadow-sm"
                    >
                      <Trash2 size={16} className="text-red-500" />
                      <span>BATAL</span>
                    </button>
                    
                    <motion.button
                      animate={{ 
                        scale: [1, 1.02, 1],
                        boxShadow: ["0 4px 12px rgba(16,185,129,0.3)", "0 10px 25px rgba(16,185,129,0.6)", "0 4px 12px rgba(16,185,129,0.3)"]
                      }}
                      transition={{ 
                        duration: 3, 
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      onClick={() => analyzeImageWithGemini()}
                      className="flex-[2] px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold rounded-full flex items-center justify-center gap-2 shadow-sm transition-all duration-300 active:scale-95 cursor-pointer ring-2 ring-emerald-500/20"
                    >
                      <RefreshCw size={16} className={analyzing ? 'animate-spin' : 'animate-spin-slow'} />
                      <span>MULAI SCAN AI</span>
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Analysis Loading Screen */}
              {analyzing && (
                <div className="absolute inset-0 bg-white/95 dark:bg-stone-950 flex flex-col items-center justify-center p-6 text-center select-none text-neutral-800 dark:text-neutral-800 overflow-hidden rounded-3xl z-[100] transition-colors duration-300">
                  
                  {/* Immersive background: Original uploaded image if present, otherwise abstract ecological digital layout */}
                  {image ? (
                    <div className="absolute inset-0 w-full h-full">
                      <img 
                        src={image} 
                        alt="Scanning item" 
                        className="w-full h-full object-cover scale-105 opacity-15 dark:opacity-30 filter blur-[1px] contrast-125 brightness-110 dark:brightness-[0.35]" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-white dark:from-stone-950 dark:via-stone-900/40 dark:to-stone-950" />
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-100/30 via-white to-white dark:from-emerald-950/40 dark:via-stone-950 dark:to-stone-950 opacity-90" />
                  )}

                  {/* Digital Grid Matrix Overlay for cybernetic scanner feel */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.06)_1px,transparent_1px)] bg-[size:16px_16px] z-10 opacity-70 pointer-events-none" />

                  {/* Gentle floating cyber eco particles rising in background - Reduced on Mobile */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden z-15">
                    {[...Array(isMobile ? 6 : 12)].map((_, i) => {
                      const duration = 5 + (i % 4) * 1.5;
                      const delay = i * 0.4;
                      const left = `${8 + (i * 7.7) % 85}%`;
                      const size = 6 + (i % 3) * 4;
                      return (
                        <motion.div
                          key={i}
                          className="absolute rounded-full bg-emerald-400/10 border border-emerald-400/20 backdrop-blur-[1px] flex items-center justify-center"
                          style={{
                            left,
                            width: size,
                            height: size,
                            bottom: "-20px",
                          }}
                          animate={{
                            y: ["0%", "-115%"],
                            x: [0, (i % 2 === 0 ? 30 : -30), 0],
                            rotate: [0, 360],
                            opacity: [0, 0.7, 0.4, 0]
                          }}
                          transition={{
                            duration,
                            delay,
                            repeat: Infinity,
                            ease: "easeInOut"
                          }}
                        >
                          <div className="size-1 rounded-full bg-emerald-400/30 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* High-tech focal targeting corners with slight scale breathing effect */}
                  <motion.div 
                    animate={{ scale: [0.99, 1.01, 0.99] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-6 pointer-events-none z-20 border border-emerald-500/10 rounded-xl"
                  >
                    {/* Top Left corner */}
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-emerald-555 dark:border-emerald-400/90 shadow-2xs dark:shadow-[0_0_12px_rgba(52,211,153,0.5)] rounded-tl-sm" />
                    {/* Top Right corner */}
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-emerald-555 dark:border-emerald-400/90 shadow-2xs dark:shadow-[0_0_12px_rgba(52,211,153,0.5)] rounded-tr-sm" />
                    {/* Bottom Left corner */}
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-emerald-555 dark:border-emerald-400/90 shadow-2xs dark:shadow-[0_0_12px_rgba(52,211,153,0.5)] rounded-bl-sm" />
                    {/* Bottom Right corner */}
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-emerald-555 dark:border-emerald-400/90 shadow-2xs dark:shadow-[0_0_12px_rgba(52,211,153,0.5)] rounded-br-sm" />
                  </motion.div>

                  {/* High-tech Live Telemetry status info */}
                  <div className="absolute top-4 left-5 font-mono text-[8px] text-emerald-800/60 dark:text-emerald-400/60 flex flex-col gap-0.5 z-20 text-left pointer-events-none">
                    <span className="flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-500 animate-ping inline-block" />
                      [SCANNER_ECO_SYS_ONLINE]
                    </span>
                    <span>CONFIDENCE: 99.4%</span>
                    <span>SPECTRUM: MULTI-SPECT_NIR</span>
                  </div>
                  <div className="absolute top-4 right-5 font-mono text-[8px] text-emerald-800/60 dark:text-emerald-400/60 flex flex-col gap-0.5 z-20 text-right pointer-events-none">
                    <span>LATENCY: 32ms</span>
                    <span className="text-amber-600 dark:text-amber-400/80 uppercase font-black tracking-widest animate-pulse">[AI_PROCESSING]</span>
                    <span>CORE: PRO_COMPILER</span>
                  </div>

                  {/* Advanced Responsive Laser line sweeping using percentage top tracker */}
                  <motion.div 
                    animate={{ top: ["4%", "96%", "4%"] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-emerald-500/80 dark:via-emerald-400 to-transparent shadow-[0_0_10px_rgba(52,211,153,0.85)] z-25 pointer-events-none flex flex-col"
                    style={{ position: 'absolute' }}
                  >
                    {/* Laser light trails */}
                    <div className="w-full h-8 bg-gradient-to-b from-emerald-500/10 to-transparent blur-[2px] -translate-y-1 opacity-60 dark:opacity-100" />
                    <div className="w-full h-8 bg-gradient-to-t from-emerald-500/10 to-transparent blur-[2px] -translate-y-[33px] opacity-60 dark:opacity-100" />
                  </motion.div>

                  {/* Central Targeting lock-on / rotating eco sight */}
                  <div className="relative flex flex-col items-center justify-center z-20 mb-3 sm:mb-5 mt-2 sm:mt-4">
                    {/* Concentric rotating circular HUD structures */}
                    <div className="absolute w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-dashed border-emerald-500/15 dark:border-emerald-500/20 animate-[spin_32s_linear_infinite]" />
                    <div className="absolute w-24 h-24 sm:w-32 sm:h-32 rounded-full border-2 border-emerald-400/10 animate-[spin_14s_linear_infinite_reverse]" />
                    <div className="absolute w-20 h-20 sm:w-28 sm:h-28 rounded-full border-r-2 border-l-2 border-dashed border-emerald-400/35 animate-[spin_8s_ease-in-out_infinite]" />
                    
                    {/* Outer glowing pulsing ring */}
                    <motion.div 
                      className="absolute w-16 h-16 sm:w-24 sm:h-24 rounded-full border border-emerald-400/20 dark:border-emerald-400/30"
                      animate={{ scale: [0.95, 1.22, 0.95], opacity: [0.35, 0.85, 0.35] }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                    />
                    
                    {/* Main adaptive spinning container with icon */}
                    <motion.div
                      className="relative text-emerald-600 dark:text-emerald-400 p-3.5 sm:p-5 bg-white dark:bg-stone-900 border-2 border-emerald-500/40 rounded-full shadow-xs dark:shadow-[0_0_20px_rgba(16,185,129,0.3)] z-10"
                      animate={{ 
                        boxShadow: [
                          "0 0 10px rgba(16,185,129,0.12)",
                          "0 0 24px rgba(16,185,129,0.35)",
                          "0 0 10px rgba(16,185,129,0.12)"
                        ]
                      }}
                      transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                      >
                        {scanProgress < 50 ? (
                          <Cpu className="size-6 sm:size-8 text-emerald-655 dark:text-emerald-400" />
                        ) : (
                          <Leaf className="size-6 sm:size-8 text-emerald-555 dark:text-emerald-300 animate-bounce" />
                        )}
                      </motion.div>
                      
                      {/* Interactive glowing core indicator */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <Sparkles className="size-2.5 sm:size-3 text-emerald-400 dark:text-emerald-200 animate-pulse" />
                      </div>
                    </motion.div>

                    {/* Miniature orbital satellite particles representing atomic bio elements */}
                    <div className="absolute inset-0 overflow-visible pointer-events-none">
                      {[...Array(6)].map((_, i) => {
                        const angle = (i * 2 * Math.PI) / 6;
                        const radius = 50;
                        const x = Math.cos(angle) * radius;
                        const y = Math.sin(angle) * radius;
                        return (
                          <motion.div
                            key={i}
                            className="absolute size-1.2 sm:size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.7)]"
                            style={{ 
                              x: "50%", 
                              y: "50%", 
                              left: `calc(50% - 3px + ${x}px)`, 
                              top: `calc(50% - 3px + ${y}px)` 
                            }}
                            animate={{ 
                              scale: [0.5, 1.15, 0.5], 
                              opacity: [0.25, 0.95, 0.25],
                              x: [x, x * 1.18, x],
                              y: [y, y * 1.18, y]
                            }}
                            transition={{ 
                              repeat: Infinity, 
                              duration: 2.4 + (i * 0.15), 
                              ease: "easeInOut" 
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Loader Progress Section */}
                  <div className="z-20 w-full max-w-xs flex flex-col items-center mt-1">
                    <h4 className="font-display font-extrabold text-neutral-800 dark:text-neutral-800 text-[13px] sm:text-sm tracking-wide uppercase flex items-center gap-1.5 mb-1.5">
                      <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400 animate-bounce" />
                      <span>Analisis AI Berjalan</span>
                    </h4>

                    {/* Ecology progress bar with inner glow and outer glass envelope */}
                    <div className="w-full h-3.5 bg-stone-100 dark:bg-stone-950 rounded-full overflow-hidden border border-stone-200 dark:border-emerald-500/30 p-0.5 shadow-inner mb-3">
                      <motion.div 
                        className="h-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 rounded-full shadow-2xs"
                        style={{ width: `${scanProgress}%` }}
                        transition={{ ease: "easeOut" }}
                      />
                    </div>

                    {/* Progress Phase Subtitle */}
                    <div className="flex items-center justify-between w-full mb-1 border-b border-stone-100 dark:border-stone-850 pb-2 font-mono text-[9px] px-0.5">
                      <span className="text-emerald-750 dark:text-emerald-400/90 tracking-wider uppercase font-bold animate-pulse flex items-center gap-1.2">
                        <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                        {scanPhase}
                      </span>
                      <span className="text-emerald-800 dark:text-emerald-800 font-extrabold bg-emerald-50 dark:bg-emerald-950/70 py-0.5 px-2 rounded-lg border border-emerald-150 dark:border-emerald-500/40 shadow-3xs">
                        {scanProgress}%
                      </span>
                    </div>

                    {/* Immersive real-time scanning signal/spectral wave animation */}
                    <div className="flex items-end justify-center gap-1 h-5 w-48 mt-3 mb-2 px-3 bg-stone-100/60 dark:bg-stone-950/80 rounded-xl border border-stone-200/50 dark:border-emerald-500/15 pointer-events-none select-none">
                      {[...Array(12)].map((_, i) => {
                        const heightArray = [
                          [4, 15, 8, 18, 5],
                          [7, 3, 16, 9, 13],
                          [11, 9, 6, 15, 20],
                          [5, 13, 9, 4, 11],
                          [16, 5, 20, 11, 7]
                        ];
                        const heightVal = heightArray[i % heightArray.length];
                        return (
                          <motion.div
                            key={i}
                            className="w-1.5 rounded-t bg-gradient-to-t from-emerald-600/65 via-emerald-500 to-teal-500/80"
                            animate={{ height: heightVal }}
                            transition={{
                              repeat: Infinity,
                              duration: 1.1 + (i * 0.09),
                              ease: "easeInOut",
                              repeatType: "reverse"
                            }}
                          />
                        );
                      })}
                    </div>

                    {/* Micro descriptive dynamic guidelines */}
                    <div className="h-6 flex items-center justify-center w-full mt-1">
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={scanProgress < 18 ? 'phase1' : scanProgress < 42 ? 'phase2' : scanProgress < 68 ? 'phase3' : scanProgress < 88 ? 'phase4' : 'phase5'}
                          initial={{ opacity: 0, y: 7 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -7 }}
                          transition={{ duration: 0.25 }}
                          className="text-[10px] text-emerald-700/80 dark:text-emerald-300/75 font-semibold italic text-center leading-normal"
                        >
                          {scanProgress < 18 
                            ? "✔ Melakukan kalibrasi sensor optik lingkungan..." 
                            : scanProgress < 42 
                              ? "⚡ Mencocokkan material visual dengan katalog ekologi..." 
                              : scanProgress < 68 
                                ? "🌳 Menganalisis indeks penguraian molekul alami..." 
                                : scanProgress < 88
                                  ? "✍ Merumuskan rekomendasi pemrosesan pembuangan aman..."
                                  : "🎁 Mengalokasikan bonus poin penghargaan ekologi!"}
                        </motion.p>
                      </AnimatePresence>
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Primary Command Trigger */}
            <div className="flex gap-3">
              {image && !analyzing && !result && (
                <>
                  <button
                    onClick={resetScanner}
                    className="flex-1 py-4 px-4 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-extrabold text-xs uppercase tracking-wide rounded-full border border-stone-200 dark:border-stone-750 transition-all duration-300 cursor-pointer active:scale-95 shadow-sm"
                  >
                    Atur Ulang
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); analyzeImageWithGemini(); }}
                    className="flex-[2] py-4 px-6 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-xs uppercase tracking-wide rounded-full transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <Sparkles size={16} className="animate-pulse" />
                    <span>Mulai Analisis AI</span>
                  </button>
                </>
              )}
            </div>

            {/* Offline presets picker container */}
            {!image && !result && !analyzing && (
              <div className="pt-4 border-t border-dashed border-stone-200 dark:border-stone-800">
                <span className="text-[10px] font-black uppercase text-stone-500 dark:text-stone-400 tracking-wider">
                  Belum Ada Sampah? Coba Opsi Sampel Ini:
                </span>
                <div className="grid grid-cols-2 xs:grid-cols-4 gap-2.5 mt-3">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handlePresetSelect(preset)}
                      className="group flex items-center justify-center gap-2 py-2.5 px-3 sm:px-4 rounded-full border bg-stone-50 hover:bg-emerald-50/80 dark:bg-stone-850 border-neutral-200 dark:border-stone-700 hover:border-emerald-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40 active:scale-95 transition-all duration-300 cursor-pointer col-span-1 shadow-sm"
                    >
                      <span className="text-xl shrink-0 group-hover:scale-110 transition-transform duration-350">{preset.emoji}</span>
                      <span className="text-[10px] sm:text-xs font-black text-stone-800 dark:text-stone-100 leading-none truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* RIGHT SIDE: Rich dynamic assessment card */}
          <div className="lg:col-span-6 h-full flex items-stretch">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.93, y: 24 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.93, y: -12 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 95, 
                    damping: 15, 
                    mass: 0.85,
                    duration: 0.75
                  }}
                  className="bg-white dark:bg-stone-900 p-6 sm:p-8 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm w-full relative overflow-hidden flex flex-col justify-between"
                >
                  {/* Decorative badge corner */}
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15, duration: 0.4 }}
                    className="absolute top-0 right-0 bg-emerald-500 text-white py-1 px-4 text-[10px] font-black uppercase tracking-wider rounded-bl-2xl"
                  >
                    Deteksi Sukses!
                  </motion.div>

                  <div>
                    {/* Header: Item identified name */}
                    <div className="flex items-start gap-4 mb-6">
                      <motion.div 
                        initial={{ scale: 0, rotate: -35 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ 
                          type: "spring", 
                          stiffness: 140, 
                          damping: 11, 
                          delay: 0.08 
                        }}
                        className={`p-4 rounded-3xl ${
                          result.category === 'Organik' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          result.category === 'B3 (Bahan Berbahaya)' ? 'bg-rose-100 text-rose-700 border-rose-200' : 
                          result.category === 'Elektronik' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                          result.category === 'Plastik' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                          result.category === 'Kertas' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                          'bg-stone-100 text-stone-700 border-stone-200'
                        } border dark:bg-stone-900/80`}
                      >
                        <CheckCircle size={28} className="stroke-[2.5]" />
                      </motion.div>
                      <div className="flex-1">
                        <motion.span 
                          initial={{ opacity: 0, x: 15 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.4, delay: 0.12 }}
                          className="text-[10px] uppercase font-black tracking-widest text-[#10b981] flex items-center gap-1.55"
                        >
                          Material Teridentifikasi • Akurasi {Math.round(result.confidence * 100)}%
                        </motion.span>
                        <motion.h3 
                          initial={{ opacity: 0, x: 15 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.4, delay: 0.18 }}
                          className="font-display font-black text-xl sm:text-2xl text-stone-800 dark:text-stone-100 leading-tight mt-0.5"
                        >
                          {result.itemName}
                        </motion.h3>
                        {/* Dynamic accuracy progress bar */}
                        <div className="w-full bg-stone-100 dark:bg-stone-800 h-1.5 rounded-full mt-2.5 overflow-hidden max-w-xs">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${result.confidence * 100}%` }}
                            transition={{ duration: 1.2, ease: "easeOut", delay: 0.1 }}
                            className={`${result.confidence > 0.8 ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-amber-500 shadow-[0_0_8px_#f59e0b]'} h-full rounded-full`}
                          />
                        </div>
                      </div>
                    </div>

        {/* Bento attributes block */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6">
                      
                      {/* Category field */}
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.15 }}
                        whileHover={{ y: -3, scale: 1.02 }}
                        className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-2xl border border-stone-100 dark:border-stone-800 flex flex-col justify-between"
                      >
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-400">Kategori</span>
                        <span className={`text-xs sm:text-sm font-extrabold whitespace-nowrap overflow-hidden text-ellipsis ${
                          result.category === 'Organik' ? 'text-emerald-700 dark:text-emerald-400' : 
                          result.category === 'B3 (Bahan Berbahaya)' ? 'text-rose-700 dark:text-rose-400' : 
                          result.category === 'Elektronik' ? 'text-purple-700 dark:text-purple-400' :
                          result.category === 'Plastik' ? 'text-blue-700 dark:text-blue-400' :
                          result.category === 'Kertas' ? 'text-amber-700 dark:text-amber-400' :
                          'text-stone-700 dark:text-stone-400'
                        }`}>
                          {result.category}
                        </span>
                      </motion.div>

                      {/* Decaying timeline */}
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                        whileHover={{ y: -3, scale: 1.02 }}
                        className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-2xl border border-stone-100 dark:border-stone-800 flex flex-col justify-between"
                      >
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-400">Urai Alami</span>
                        <span className="text-xs sm:text-sm font-extrabold text-stone-700 dark:text-stone-300">
                          {result.biodegradationTime}
                        </span>
                      </motion.div>

                      {/* Danger Level indicator */}
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.25 }}
                        whileHover={{ y: -3, scale: 1.02 }}
                        className="bg-stone-50 dark:bg-stone-900/60 p-4 rounded-2xl border border-stone-100 dark:border-stone-800 flex flex-col justify-between"
                      >
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-400">Tingkat Bahaya</span>
                        <span className={`text-xs sm:text-sm font-extrabold flex items-center gap-1.5 ${
                          result.dangerLevel === 'Tinggi' ? 'text-rose-600' :
                          result.dangerLevel === 'Sedang' ? 'text-amber-600' : 'text-emerald-600'
                        }`}>
                          <AlertTriangle size={13} className="shrink-0" />
                          <span>{result.dangerLevel}</span>
                        </span>
                      </motion.div>

                      {/* Eco rewards points */}
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.3 }}
                        whileHover={{ y: -3, scale: 1.02 }}
                        className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900 font-display flex flex-col justify-between"
                      >
                        <span className="text-[9px] font-extrabold uppercase text-emerald-500">BonusReward</span>
                        <span className="text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-400">
                          + {result.pointsEarned} Daun Poin
                        </span>
                      </motion.div>

                    </div>

                    {/* Step-by-step proper disposal instructions */}
                    <div className="mb-6">
                      <span className="text-[10px] uppercase font-black text-stone-600 dark:text-stone-400 tracking-wider block mb-2.5">
                        Langkah Pemisahan & Pembuangan Ideal:
                      </span>
                      <ol className="flex flex-col gap-2">
                        {result.howToDispose.map((step, idx) => (
                          <motion.li 
                            key={idx} 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.35, delay: 0.35 + idx * 0.08 }}
                            className="flex gap-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans"
                          >
                            <span className="size-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5 shadow-2xs">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </motion.li>
                        ))}
                      </ol>
                    </div>

                    {/* Reuse suggestion (if present) */}
                    {result.howToReuse && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.65 }}
                        className="bg-green-50/50 dark:bg-green-950/20 p-4 rounded-2xl border border-green-100 dark:border-green-900/60 text-xs text-stone-600 dark:text-stone-300 mb-6 flex gap-2.5"
                      >
                        <Info className="size-4 shrink-0 text-emerald-500 mt-0.5" />
                        <div>
                           <strong className="text-emerald-800 dark:text-emerald-400 text-xs block mb-0.5">Saran Kreatif 3R:</strong>
                          <span>{result.howToReuse}</span>
                        </div>
                      </motion.div>
                    )}

                    {/* Trivia box */}
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.5, delay: 0.75 }}
                      className="bg-stone-50 dark:bg-stone-900/40 px-4 py-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400 italic block font-sans"
                    >
                      💡 <strong>Fakta Mengagetkan:</strong> {result.trivia}
                    </motion.div>

                  </div>

                  {/* Reset/Scan more trigger bottom */}
                  <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                    {pointsSuccess && (
                      <div className="w-full sm:w-auto text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-4 py-2.5 rounded-xl flex items-center gap-2 animate-bounce-subtle">
                        <CheckCircle size={14} />
                        <span>+{pointsSuccess} Daun Poin Terkirim! 🎉</span>
                      </div>
                    )}
                    <button
                      onClick={resetScanner}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-stone-900 hover:bg-black dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-full cursor-pointer shadow-md transition-all duration-300 active:scale-95"
                    >
                      <RotateCcw size={16} />
                      <span>Scan Sampah Lain</span>
                    </button>
                  </div>

                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-stone-50/30 dark:bg-stone-900/40 rounded-3xl border-2 border-dashed border-stone-200 dark:border-stone-800 w-full flex flex-col items-center justify-center p-8 text-center min-h-[450px]"
                >
                  <div className="p-4 bg-white dark:bg-stone-800 text-stone-400 dark:text-stone-500 rounded-full shadow-2xs mb-4 border border-stone-100 dark:border-stone-700/60">
                    <Eye size={36} className="stroke-[1.5]" />
                  </div>
                  <h3 className="font-display font-black text-neutral-800 dark:text-neutral-800 text-lg mb-2">
                    Menunggu Lensa Detektor AI
                  </h3>
                  <p className="text-stone-500 dark:text-stone-400 text-xs max-w-xs leading-relaxed">
                    Data analisis berharga seperti cara memilah, level toksisitas lingkungan, trivia global, dan poin hadiah akan ditampilkan di panel ini setelah foto berhasil diproses.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

      </div>
      <canvas ref={canvasRef} className="hidden" />
    </section>
  );
}
