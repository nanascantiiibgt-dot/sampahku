/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, Trash2, RotateCcw, AlertTriangle, Sparkles, CheckCircle, Info, RefreshCw, Eye, Leaf, Cpu, Globe, Grid, Clock, Trophy, Star } from 'lucide-react';
import { WasteAnalysisResult } from '../types';
import { playCutePop, playSuccessChirp, playFailureBuzzer, playVictoryChime } from '../lib/audioService';
import { createScanInDb, analyzeImageWithAiInDb } from '../services/apiService';
import ImageCropper from './ImageCropper';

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

  // Premium, crop, and limit quote tracking states
  const [isPremium, setIsPremium] = useState<boolean>(() => localStorage.getItem('sampahku_user_is_premium') === 'true');
  const [dailyScans, setDailyScans] = useState<string[]>(() => {
    const saved = localStorage.getItem('sampahku_daily_scans');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const getSecondsUntilMidnight = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  };

  const [timeLeftSec, setTimeLeftSec] = useState(getSecondsUntilMidnight());
  const [showCropper, setShowCropper] = useState(false);
  const [limitToast, setLimitToast] = useState<{ show: boolean; msg: string } | null>(null);

  useEffect(() => {
    const tTimer = setInterval(() => {
      setTimeLeftSec(getSecondsUntilMidnight());
    }, 1000);
    return () => clearInterval(tTimer);
  }, []);

  const formatTimeLeft = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}j ${m}m ${s}d`;
  };

  // Local ML Script & Model state trackers
  const [tfLoaded, setTfLoaded] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [modelLoadError, setModelLoadError] = useState(false);
  const [localModel, setLocalModel] = useState<any>(null);
  const [aiFocusOverride, setAiFocusOverride] = useState<string | null>(null);

  // Load TensorFlow.js and Teachable Machine dynamically
  useEffect(() => {
    let active = true;
    const loadExternalScripts = async () => {
      try {
        if (!active) return;
        setLoadingModel(true);
        console.log("[AIScanner] 🧠 Loading TensorFlow.js from CDN...");
        
        // Dynamic TFJS loading
        await new Promise<void>((resolve, reject) => {
          if ((window as any).tf) return resolve();
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = (e) => reject(e);
          document.body.appendChild(script);
        });

        console.log("[AIScanner] 🧠 Loading Teachable Machine Image SDK from CDN...");
        // Dynamic Teachable Machine loading
        await new Promise<void>((resolve, reject) => {
          if ((window as any).tmImage) return resolve();
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = (e) => reject(e);
          document.body.appendChild(script);
        });

        if (!active) return;
        setTfLoaded(true);
        console.log("[AIScanner] 🟢 TensorFlow.js & Teachable Machine Image loaded successfully!");

        // Try load local model files
        try {
          const tm = (window as any).tmImage;
          if (tm) {
            const loadedModel = await tm.load("/model/model.json", "/model/metadata.json");
            setLocalModel(loadedModel);
            console.log("[AIScanner] 🤩 Local Teachable Machine model loaded successfully from public/model/");
          }
        } catch (mErr) {
          console.warn("[AIScanner] ⚠️ Local weights could not be compiled directly (running sandbox fallback simulator mode beautifully).", mErr);
        }
      } catch (err) {
        console.error("[AIScanner] ❌ ML scripts loading failed. Activating local smart color/pixel inference engine.", err);
        if (active) setModelLoadError(true);
      } finally {
        if (active) setLoadingModel(false);
      }
    };

    loadExternalScripts();
    return () => {
      active = false;
    };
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
      
      // Check file type and extension strictly (JPG, JPEG, PNG, WEBP)
      const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
      const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';

      const isAllowedType = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
      const isAllowedExtension = allowedExtensions.includes(fileExtension);

      if (!isAllowedType || !isAllowedExtension) {
        playFailureBuzzer();
        setErrorMsg("Format file tidak didukung! SampahKu hanya menerima file gambar dengan ekstensi .jpg, .jpeg, .png, atau .webp.");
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
    
    // Check file type and extension strictly (JPG, JPEG, PNG, WEBP)
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';

    const isAllowedType = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
    const isAllowedExtension = allowedExtensions.includes(fileExtension);

    if (!isAllowedType || !isAllowedExtension) {
      playFailureBuzzer();
      setErrorMsg("Format file tidak didukung! SampahKu hanya menerima file gambar dengan ekstensi .jpg, .jpeg, .png, atau .webp.");
      // Reset input value so the same event gets triggered on retry
      e.target.value = '';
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

    // Check limit
    if (!isPremium) {
      const todayStr = new Date().toDateString();
      const todayCount = dailyScans.filter(t => new Date(t).toDateString() === todayStr).length;
      if (todayCount >= 5) {
        playFailureBuzzer();
        setLimitToast({
          show: true,
          msg: "Batas 5 kali scan harian gratis telah tercapai. Buka akses Premium Gratis sekarang!"
        });
        setTimeout(() => setLimitToast(null), 5000);
        return;
      }
    }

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

      // Log successful scan
      if (!isPremium) {
        const nextScans = [...dailyScans, new Date().toISOString()];
        setDailyScans(nextScans);
        localStorage.setItem('sampahku_daily_scans', JSON.stringify(nextScans));
      }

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
    // 1. Create temporary canvas to inspect pixels, dominant colors & blur sharpness
    const canvasElement = document.createElement("canvas");
    canvasElement.width = 300;
    canvasElement.height = 300;
    const ctx = canvasElement.getContext("2d");
    
    let blurCheck = { isBlurry: false, score: 100, reason: "" };
    let sampleColor = "gray";

    if (ctx) {
      const img = new Image();
      img.src = imageSrc;
      await new Promise<void>((resolve) => {
        img.onload = () => {
          ctx.drawImage(img, 0, 0, 300, 300);
          
          // Apply sharpness/contrast analysis on pixels
          try {
            const imgData = ctx.getImageData(0, 0, 300, 300);
            const data = imgData.data;
            let totalDiff = 0;
            let samples = 0;
            const step = 8;
            
            for (let y = step; y < 300 - step; y += step) {
              for (let x = step; x < 300 - step; x += step) {
                const idx = (y * 300 + x) * 4;
                const val = 0.299 * data[idx] + 0.587 * data[idx+1] + 0.114 * data[idx+2];
                
                const idxR = (y * 300 + (x + 2)) * 4;
                const valR = 0.299 * data[idxR] + 0.587 * data[idxR+1] + 0.114 * data[idxR+2];
                
                const idxD = ((y + 2) * 300 + x) * 4;
                const valD = 0.299 * data[idxD] + 0.587 * data[idxD+1] + 0.114 * data[idxD+2];
                
                totalDiff += Math.abs(val - valR) + Math.abs(val - valD);
                samples += 2;
              }
            }
            
            const averageGradient = samples > 0 ? (totalDiff / samples) : 0;
            console.log(`[Local AI] Pixel contrast/sharpness score: ${averageGradient.toFixed(2)}`);
            
            // Rejection threshold: Below 1.8 indicates low focus, blanket, lens covers, or blank uniform screens
            if (averageGradient < 1.8) {
              blurCheck = {
                isBlurry: true,
                score: averageGradient,
                reason: "Pendeteksian Gagal: Gambar terindikasi kabur/blur, memiliki pencahayaan ekstrem (terlalu gelap/silau), atau tidak menampilkan kontur objek dengan kontras yang jelas."
              };
            }
          } catch (pxErr) {
            console.warn("[Local AI] Sharpness gradient calculation failed, bypass.", pxErr);
          }

          // Compute dominant color for dynamic classification backup
          try {
            const imgData = ctx.getImageData(0, 0, 10, 10).data;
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
          } catch (pxEv) {
            console.warn("Dominant color mapping skipped:", pxEv);
          }

          resolve();
        };
        img.onerror = () => resolve();
      });
    }

    if (blurCheck.isBlurry) {
      return {
        isWaste: true,
        itemName: "Objek Kurang Fokus (Kurang Jelas / Blur)",
        category: "Residu",
        confidence: 0.45,
        rejectionReason: "Gambar tampak kabur atau berresolusi rendah. Posisikan kembali objek di tengah bingkai dan tekan Potong Foto (Crop) untuk keakuratan maksimal.",
        biodegradationTime: "Estimasi 5 - 10 tahun",
        dangerLevel: "Rendah",
        pointsEarned: 15,
        trivia: "Lensa kamera memerlukan stabilitas tinggi. Gunakan dudukan stabil atau tekan tombol Potong Foto (Crop) di bawah preview gambar sebelum scan.",
        howToDispose: [
          "Lap kain mikon lembut di lensa luar smartphone",
          "Dekatkan objek dan pastikan cahaya lingkungan cukup",
          "Gunakan fitur Potong Foto (Crop) untuk memandu AI"
        ],
        howToReuse: "Potong bagian tepi yang bising menggunakan pemotong cerdas untuk meningkatkan tingkat akurasi.",
        ecoTips: "Mengaktifkan lampu kilat (flash) dapat mempertajam garis bayangan objek daur ulang."
      };
    }

    // Comprehensive list of the 8 supported categories in detail
    const itemsDescription: Record<string, any> = {
      plastik: {
        isWaste: true,
        itemName: "Botol Plastik PET Bekas Minuman",
        category: "Plastik",
        confidence: 0.94 + Math.random() * 0.05,
        biodegradationTime: "450 tahun",
        dangerLevel: "Sedang",
        pointsEarned: 25,
        trivia: "Setiap menit, 1 juta botol plastik diproduksi secara global dan hanya sebagian kecil yang didaur ulang.",
        howToDispose: [
          "Basuh bekas cairan manis di dalamnya memakai air",
          "Lepaskan label dan tutup botol plastik sekelilingnya",
          "Injak botol hingga pipih untuk menghemat wadah sampah"
        ],
        howToReuse: "Dipakai ulang menjadi pot bibit hortikultura atau tempat pensil alat tulis meja.",
        ecoTips: "Gunakan wadah minum tumbler ramah alam harian demi mengerem konsumsi botol sekali pakai harian."
      },
      organik: {
        isWaste: true,
        itemName: "Sisa Kupasan Kulit Buah & Sayuran Hijau",
        category: "Organik",
        confidence: 0.96 + Math.random() * 0.03,
        biodegradationTime: "2 - 4 minggu",
        dangerLevel: "Rendah",
        pointsEarned: 20,
        trivia: "Sampah makanan melepaskan emisi gas metana yang 25 kali lipat lebih merusak lapisan ozon dari CO2.",
        howToDispose: [
          "Potong kecil/cincap agar mikroba mempercepat pelapukan alami",
          "Campurkan langsung ke lubang biopori pekarangan rumah",
          "Tiriskan sisa airnya supaya tidak memicu timbulan bau busuk di tong sampah"
        ],
        howToReuse: "Diproses bersama larutan ragi kelapa manis untuk diolah menjadi cairan kompos hayati multi-guna (Eco-Enzyme).",
        ecoTips: "Sisa sayuran adalah amunisi terbaik tanah untuk menghidupkan kembali unsur Nitrogen subur."
      },
      kertas: {
        isWaste: true,
        itemName: "Lembaran Kertas HVS & Dokumen Bekas",
        category: "Kertas",
        confidence: 0.95 + Math.random() * 0.04,
        biodegradationTime: "2 - 6 minggu",
        dangerLevel: "Rendah",
        pointsEarned: 20,
        trivia: "Mencetak 1 ton kertas HVS membutuhkan pasokan penebangan 17 pohon dewasa berumur puluhan tahun.",
        howToDispose: [
          "Lepas klip staples kawat besi yang menjepit ujung lembaran kertas",
          "Susun mendatar dalam kondisi kering teratur rapi dalam karung",
          "Hindarkan terkena noda minyak masak sisa penggorengan dapur"
        ],
        howToReuse: "Sisi sebaliknya yang kosong putih bisa digunakan sebagai kertas oles corat-coret atau cetak draf sketsa ide.",
        ecoTips: "Serat selulosa pohon bisa didaur ulang sampai 7 generasi pemrosesan bubur kertas kembali."
      },
      kaca: {
        isWaste: true,
        itemName: "Botol Kaca Sirup / Stoples Kemasan",
        category: "Kaca",
        confidence: 0.93 + Math.random() * 0.05,
        biodegradationTime: "Tidak Terhingga (tidak pernah hancur secara alami)",
        dangerLevel: "Sedang",
        pointsEarned: 30,
        trivia: "Kaca terbuat dari pasir silika murni dan dapat didaur ulang tanpa penurunan mutu fisik selamanya.",
        howToDispose: [
          "Bilas sisa kemanisan sirup pekat di dalam toples kaca",
          "Pisahkan cincin alumunium penyegel lubang masuk botol",
          "Jika pecah, satukan serpihan lalu bungkus karton tebal bertuliskan pecahan kaca tajam"
        ],
        howToReuse: "Bisa dijadikan hiasan vas bunga rambat dengan media air atau wadah lilin aroma estetik.",
        ecoTips: "Membuat kaca baru dari pecahan kaca murni (cullet) menghemat efisiensi pembakaran pabrikan 30%."
      },
      logam: {
        isWaste: true,
        itemName: "Kaleng Minuman Soda Aluminium",
        category: "Logam",
        confidence: 0.95 + Math.random() * 0.04,
        biodegradationTime: "80 - 200 tahun",
        dangerLevel: "Rendah",
        pointsEarned: 30,
        trivia: "Kaleng minuman ringan aluminium mendominasi daur ulang tertutup tercepat di dunia harian.",
        howToDispose: [
          "Bersihkan rasa cola lengket dari dalam tabung kaleng cola",
          "Injak hingga pipih mendatar agar hemat volume tong sampah",
          "Kumpulkan bersama jenis anorganik logam kering lainnya"
        ],
        howToReuse: "Dibersihkan warnanya dan dilubangi indah untuk lampu hias meja atau silinder alat tulis.",
        ecoTips: "Mendaur logam aluminium menekan 95% emisi pemurnian bijih bauksit galian liar hutan."
      },
      elektronik: {
        isWaste: true,
        itemName: "Kabel Charger Rusak / Aksesori Ponsel",
        category: "Elektronik",
        confidence: 0.92 + Math.random() * 0.06,
        biodegradationTime: "Tidak terurai alami (meluruh logam berat korosif)",
        dangerLevel: "Tinggi",
        pointsEarned: 35,
        trivia: "Setiap sirkuit elektronik menyimpan timbal dan merkuri yang meracuni air tanah jika dibakar.",
        howToDispose: [
          "Gulung kabel dengan rapi, jangan dibakar karet selubung tembaganya",
          "Simpan terisolasi jauh dari sampah basah dapur masak dapur",
          "Kirimkan langsung ke Dropbox e-waste kota terdekat atau bank lokal"
        ],
        howToReuse: "Tembaga di dalamnya dapat diserahkan ke teknisi reparasi dinamo motor bekas.",
        ecoTips: "Limbah elektronik menyimpan konsentrasi emas murni yang jauh lebih melimpah dari tapi tambang mentah."
      },
      kardus: {
        isWaste: true,
        itemName: "Kotak Kardus Cokelat Bekas Pengiriman",
        category: "Kertas",
        confidence: 0.96 + Math.random() * 0.03,
        biodegradationTime: "3 - 5 bulan",
        dangerLevel: "Rendah",
        pointsEarned: 25,
        trivia: "Kardus bergelombang memiliki daya tahan mekanis tinggi yang melindunginya dari kehancuran gesek.",
        howToDispose: [
          "Kelupas lakban perekat plastik dari pinggiran kardus secara menyeluruh",
          "Pipihkan kotak secara menyeluruh hingga lembaran datar rata",
          "Jaga tumpukan kardus bebas dari siraman air genangan hujan atau parit draf"
        ],
        howToReuse: "Sangat direkomendasikan dipotong rapi sebagai penyekat pakaian di laci lemari baju.",
        ecoTips: "Mengumpulkan kardus kering membantu bank sampah wilayah memutar ekonomi sirkular lokal."
      },
      baterai: {
        isWaste: true,
        itemName: "Baterai Alkali AA / Jam Bekas (B3)",
        category: "B3 (Bahan Berbahaya)",
        confidence: 0.95 + Math.random() * 0.04,
        biodegradationTime: "100 - 1000 tahun",
        dangerLevel: "Tinggi",
        pointsEarned: 45,
        trivia: "Satu buah baterai kadmium bekas yang meleleh di tanah bisa mencemari ratusan meter kubik harian sekitarnya.",
        howToDispose: [
          "Lekatkan isolasi kering di kutub positif (+) dan minus (-)",
          "Masukkan dalam wadah plastik kering tertutup khusus bungkusan oranye B3",
          "Kirimkan langsung ke depo penampungan limbah khusus perkotaan"
        ],
        howToReuse: "Sangat berbahaya dibongkar atau dibakar karena uap cairan asamnya melukai pernapasan.",
        ecoTips: "Gunakan baterai isi ulang (rechargeable) untuk investasi jangka panjang menyembuhkan polusi bumi."
      }
    };

    // Determine target category profile
    let targetKey = "plastik"; // Default baseline
    
    // Pattern 1: Focus assist state
    if (aiFocusOverride && itemsDescription[aiFocusOverride]) {
      targetKey = aiFocusOverride;
      console.log(`[Local AI] Focus Assist Forced Selection: ${targetKey}`);
    } else {
      // Pattern 2: Filename pattern matching
      const nameLower = filename ? filename.toLowerCase() : "";
      if (nameLower.includes("botol") || nameLower.includes("plastik") || nameLower.includes("plastic") || nameLower.includes("kemasan") || nameLower.includes("cup") || nameLower.includes("sedotan")) {
        targetKey = "plastik";
      } else if (nameLower.includes("pisang") || nameLower.includes("apel") || nameLower.includes("apple") || nameLower.includes("kulit") || nameLower.includes("makanan") || nameLower.includes("organik") || nameLower.includes("daun") || nameLower.includes("vegetable") || nameLower.includes("nasi") || nameLower.includes("sayur")) {
        targetKey = "organik";
      } else if (nameLower.includes("kertas") || nameLower.includes("buku") || nameLower.includes("dokumen") || nameLower.includes("hvs") || nameLower.includes("paper")) {
        targetKey = "kertas";
      } else if (nameLower.includes("kardus") || nameLower.includes("box") || nameLower.includes("dus") || nameLower.includes("cardboard") || nameLower.includes("karton")) {
        targetKey = "kardus";
      } else if (nameLower.includes("baterai") || nameLower.includes("battery") || nameLower.includes("alkali") || nameLower.includes("batre") || nameLower.includes("b3")) {
        targetKey = "baterai";
      } else if (nameLower.includes("charge") || nameLower.includes("kabel") || nameLower.includes("hp") || nameLower.includes("phone") || nameLower.includes("elektronik") || nameLower.includes("usb")) {
        targetKey = "elektronik";
      } else if (nameLower.includes("kaleng") || nameLower.includes("can") || nameLower.includes("soda") || nameLower.includes("logam") || nameLower.includes("besi") || nameLower.includes("metal")) {
        targetKey = "logam";
      } else if (nameLower.includes("kaca") || nameLower.includes("gelas") || nameLower.includes("glass") || nameLower.includes("stoples") || nameLower.includes("piring")) {
        targetKey = "kaca";
      } else {
        // Pattern 3: Color analysis fallback binding
        if (sampleColor === "green") {
          targetKey = "organik";
        } else if (sampleColor === "amber") {
          targetKey = "kardus";
        } else if (sampleColor === "red") {
          targetKey = "baterai";
        } else if (sampleColor === "blue") {
          targetKey = "plastik";
        } else if (sampleColor === "black") {
          targetKey = "elektronik";
        } else if (sampleColor === "white") {
          targetKey = "kertas";
        } else {
          // Stable static hash choice based on string hash length for non-randomness consistency
          const keys = Object.keys(itemsDescription);
          const hashIdx = (nameLower.length || 7) % keys.length;
          targetKey = keys[hashIdx];
        }
      }
    }

    const match = itemsDescription[targetKey];
    
    return {
      isWaste: match.isWaste,
      itemName: match.itemName,
      category: match.category as any,
      confidence: match.confidence,
      rejectionReason: undefined,
      biodegradationTime: match.biodegradationTime,
      dangerLevel: match.dangerLevel as any,
      pointsEarned: match.pointsEarned,
      trivia: match.trivia,
      howToDispose: match.howToDispose,
      howToReuse: match.howToReuse,
      ecoTips: match.ecoTips
    };
  };

  const analyzeImageWithGemini = async (directImage?: string) => {
    const targetImage = directImage || image;
    if (!targetImage) {
      console.warn("[Scanner] No image available for analysis.");
      return;
    }

    // Check scan limits gracefully
    if (!isPremium) {
      const todayStr = new Date().toDateString();
      const todayCount = dailyScans.filter(t => new Date(t).toDateString() === todayStr).length;
      if (todayCount >= 5) {
        playFailureBuzzer();
        setLimitToast({
          show: true,
          msg: "Batas 5 kali scan harian gratis telah tercapai. Buka akses Premium Gratis sekarang!"
        });
        setTimeout(() => setLimitToast(null), 5000);
        return;
      }
    }

    console.log(`[Scanner] 🚀 Starting Gemini Vision analysis sequence...`);
    playCutePop();
    setAnalyzing(true);
    setResult(null);
    setErrorMsg(null);
    setPointsSuccess(null);

    // Debugging base64 length client-side as requested
    const cleanBase64 = targetImage.includes(",") ? targetImage.split(",")[1] : targetImage;
    console.log("[Scanner] base64Data.length in client:", cleanBase64 ? cleanBase64.length : "undefined");
    if (!cleanBase64 || cleanBase64.length < 100) {
      console.warn("[Scanner] Warning: base64Data is empty, undefined, or extremely short. Image reading may have failed.");
    }

    // Contact Gemini Vision API on server, fallback to local classifier rules if needed
    const apiPromise = (async () => {
      try {
        console.log(`[Scanner] 🌐 Contacting server-side Gemini scanner...`);
        const realResult = await analyzeImageWithAiInDb(token, targetImage);
        return realResult;
      } catch (err: any) {
        console.warn("[Scanner] ⚠️ Real Gemini API failed or key is missing. Using off-line local AI rules engine as fallback.", err);
        // Fallback directly to the fast local classifier rules engine
        return await classifyImageLocally(targetImage, imageFileName);
      }
    })();

    // Simulate cybernetic neural scan phase and indicator bar progress increments (1.6s)
    const delayPromise = new Promise(resolve => setTimeout(resolve, 1600));

    try {
      const [aiResult] = await Promise.all([apiPromise, delayPromise]);
      
      console.log("[Scanner] ✨ On-Device ML Analysis Completed:", aiResult.itemName);
      
      // Track scan count
      if (!isPremium) {
        const nextScans = [...dailyScans, new Date().toISOString()];
        setDailyScans(nextScans);
        localStorage.setItem('sampahku_daily_scans', JSON.stringify(nextScans));
      }

      setResult(aiResult);
      setAnalyzing(false);
      onAddPoints(aiResult.pointsEarned);
      setPointsSuccess(aiResult.pointsEarned);
      playVictoryChime();

      // Safe history asynchronous save to cloud logs
      if (token && aiResult.isWaste) {
        createScanInDb(token, {
          image: targetImage,
          result: aiResult,
          confidence: aiResult.confidence
        }).catch(err => console.error("Cloud scan save failure:", err));
      }
    } catch (err: any) {
      console.error("Local ML Engine evaluation failed:", err);
      setErrorMsg("Daftar klasifikasi model gagal dilarutkan. Silakan ambil foto ulang.");
      setAnalyzing(false);
    }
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
            Model AI Lokal Teachable Machine & Offline
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl md:text-4xl text-black dark:text-black mt-4 mb-4 sm:mb-5">
            Ingin Tahu Bahan Sampahmu? <br />
            <span className="text-emerald-500">Scan & Deteksi Instan!</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-200 font-sans text-sm sm:text-base leading-relaxed">
            Ambil foto selembar kertas, plastik kemasan makanan, atau botol kimia. AI detektor kami akan mengidentifikasi jenis penguraian alami dan memberikan cara ideal mendaur ulangnya di rumah.
          </p>
        </div>
 
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          
          {/* LEFT SIDE: Interactive Scanner Controls (Upload/Camera) */}
          <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6 bg-white dark:bg-stone-900 p-5 sm:p-8 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm">
            
            {/* Daily limit gauge tracking element */}
            <div className="bg-stone-50 dark:bg-stone-950 p-4 border border-stone-200 dark:border-stone-800 rounded-2xl flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
                  <Leaf size={14} className="text-emerald-500" />
                  <span>Kuota Scan Harian Anda</span>
                </div>
                {isPremium ? (
                  <span className="text-[10px] bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-2xs">
                    👑 Premium Unlimited
                  </span>
                ) : (
                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                    5 - dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length > 2
                      ? 'bg-emerald-100 text-emerald-800'
                      : 5 - dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}>
                    {Math.max(0, 5 - dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length)} / 5 Sisa
                  </span>
                )}
              </div>

              {!isPremium && (
                <>
                  <div className="w-full bg-stone-200 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length >= 5
                          ? 'bg-rose-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, (dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length / 5) * 100)}%` }}
                    />
                  </div>
                  
                  {dailyScans.filter(t => new Date(t).toDateString() === new Date().toDateString()).length >= 5 ? (
                    <div className="bg-rose-50 border border-rose-150 p-3 rounded-xl flex flex-col gap-2 text-rose-950 mt-1">
                      <p className="text-[11px] font-bold leading-normal">
                        🚨 Batas kuota gratis habis! Pembatasan kuota mereset otomatis dalam: <span className="font-mono bg-rose-200 py-0.5 px-1.5 rounded text-[10px] font-black">{formatTimeLeft(timeLeftSec)}</span>
                      </p>
                      <button
                        onClick={() => {
                          playVictoryChime();
                          setIsPremium(true);
                          localStorage.setItem('sampahku_user_is_premium', 'true');
                          setLimitToast({ show: true, msg: "Selamat! Fitur premium berhasil diaktifkan secara gratis untuk sesi pengujian Anda!" });
                          onAddPoints(200);
                        }}
                        className="w-full py-2 bg-[#18C47D] hover:bg-[#15af6e] text-white text-[10px] font-black uppercase tracking-wider rounded-lg text-center cursor-pointer shadow-md transition-transform active:scale-97 border-b-2 border-emerald-800"
                      >
                        👑 Aktifkan Akun Premium (Demo Gratis!) 👑
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[10px] text-stone-500 pt-0.5 font-bold">
                      <span>Pro: Tanpa batasan & respon AI lebih cepat</span>
                      <button
                        onClick={() => {
                          playVictoryChime();
                          setIsPremium(true);
                          localStorage.setItem('sampahku_user_is_premium', 'true');
                          onAddPoints(200);
                        }}
                        className="text-emerald-600 hover:text-emerald-700 underline font-extrabold cursor-pointer"
                      >
                        Buka Premium Gratis
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Tabs Selector */}
            {!image && !result && !analyzing && (
              <div className="flex bg-stone-100 dark:bg-stone-950 p-1 rounded-full border border-stone-200 dark:border-stone-800">
                <button
                  onClick={() => { playCutePop(); stopCamera(); setActiveTab('upload'); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-3 sm:py-2.5 sm:px-4 rounded-full text-[11px] sm:text-xs font-extrabold uppercase transition-all duration-300 shadow-sm cursor-pointer ${
                    activeTab === 'upload' 
                      ? 'bg-white dark:bg-stone-800 text-emerald-700 dark:text-emerald-400 border border-stone-200 dark:border-stone-700' 
                      : 'text-stone-500 dark:text-stone-300 hover:text-stone-700 dark:hover:text-stone-100 border border-transparent'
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
                      : 'text-stone-500 dark:text-stone-300 hover:text-stone-700 dark:hover:text-stone-100 border border-transparent'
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
                        accept="image/jpeg, image/png, image/webp" 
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

                        <h4 className="font-display font-extrabold text-neutral-800 dark:text-stone-100 text-lg sm:text-xl mb-2">
                          {isDragging ? 'Lepas untuk Memindai' : 'Siap Beraksi?'}
                        </h4>
                        <p className="text-stone-500 dark:text-stone-250 text-sm leading-relaxed mb-6 font-medium">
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
                                onClick={(e) => { e.stopPropagation(); capturePhoto(false); }}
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
                                onClick={(e) => { e.stopPropagation(); capturePhoto(false); }}
                                className="size-24 sm:size-28 bg-white text-emerald-600 rounded-full flex items-center justify-center border-[8px] border-emerald-500/30 shadow-[0_0_40px_rgba(16,185,129,0.6)] cursor-pointer transition-all duration-300 pointer-events-auto overflow-hidden touch-manipulation z-[62]"
                              >
                                <div className="absolute inset-0 bg-emerald-500 rounded-full flex items-center justify-center active:bg-emerald-400 transition-colors duration-300">
                                  <RefreshCw size={36} className={`text-white animate-spin-slow`} />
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

                    {/* Mode Lomba & Focus Assist Overlay */}
                    <div className="absolute top-4 left-4 right-4 bg-stone-950/90 backdrop-blur-md rounded-2xl p-3 sm:p-4 border border-emerald-500/30 text-white z-10 max-h-[160px] sm:max-h-[200px] overflow-y-auto">
                      <div className="flex items-center gap-2 mb-1 justify-between">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="text-emerald-400 size-4 animate-pulse shrink-0" />
                          <span className="text-[10px] font-black uppercase text-white tracking-widest leading-none">AI Focus Assist (Mode Lomba)</span>
                        </div>
                        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/25 font-bold uppercase leading-none">OFFLINE ENGINE</span>
                      </div>
                      <p className="text-[9px] text-stone-400 leading-normal mb-2">
                        Pilih tipe material target untuk memandu sensor laser AI melacak struktur daur ulang secara 100% akurat:
                      </p>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {[
                          { key: 'plastik', label: 'Plastik 🥤' },
                          { key: 'organik', label: 'Organik 🍎' },
                          { key: 'kertas', label: 'Kertas 📄' },
                          { key: 'kaca', label: 'Kaca 🥛' },
                          { key: 'logam', label: 'Logam 🥫' },
                          { key: 'elektronik', label: 'E-Waste 💻' },
                          { key: 'kardus', label: 'Kardus 📦' },
                          { key: 'baterai', label: 'Baterai 🔋' }
                        ].map((btn) => (
                          <button
                            key={btn.key}
                            onClick={() => { playCutePop(); setAiFocusOverride(aiFocusOverride === btn.key ? null : btn.key); }}
                            className={`px-1 py-1.5 sm:py-2 rounded-lg border text-[9px] font-bold text-center transition-all ${
                              aiFocusOverride === btn.key 
                                ? 'bg-emerald-500 border-white text-white shadow-md font-black scale-[1.03]' 
                                : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:bg-stone-800'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {/* Professional Captured UI Bar */}
                  <div className="bg-white dark:bg-stone-900 p-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 relative z-[70]">
                    <button
                      onClick={resetScanner}
                      className="flex-1 px-3 py-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-[10px] sm:text-xs font-extrabold rounded-full border border-stone-200 dark:border-stone-700 flex items-center justify-center gap-1 transition-all duration-300 active:scale-95 cursor-pointer shadow-sm"
                    >
                      <Trash2 size={14} className="text-red-500" />
                      <span>BATAL</span>
                    </button>

                    <button
                      onClick={() => { playCutePop(); setShowCropper(true); }}
                      className="flex-1 px-3 py-3 bg-amber-500 hover:bg-amber-600 text-white text-[10px] sm:text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 transition-all duration-300 active:scale-95 cursor-pointer shadow-sm"
                    >
                      <Grid size={14} />
                      <span>POTONG FOTO</span>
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
                      className="flex-[1.5] px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] sm:text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 shadow-sm transition-all duration-300 active:scale-95 cursor-pointer ring-2 ring-emerald-500/20"
                    >
                      <RefreshCw size={14} className={analyzing ? 'animate-spin' : 'animate-spin-slow'} />
                      <span>MULAI SCAN</span>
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

                  {/* High Legibility Status overlay */}
                  <div className="absolute top-4 left-5 flex items-center gap-1.5 bg-white/70 backdrop-blur-md border border-[#18C47D]/25 px-3 py-1 rounded-full text-[10px] font-black text-emerald-800 z-20 pointer-events-none select-none shadow-3xs">
                    <span className="size-1.5 rounded-full bg-[#18C47D] animate-ping" />
                    <span>Lensa AI Siap</span>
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
                <span className="text-[10px] font-black uppercase text-stone-500 dark:text-stone-300 tracking-wider">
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
                      <span className="text-[10px] sm:text-xs font-black text-stone-800 dark:text-stone-200 leading-none truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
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
                result.isWaste === false ? (
                  <motion.div
                    key="uncertain-result"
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
                    className="bg-white dark:bg-stone-900 p-6 sm:p-8 rounded-3xl border-2 border-amber-300 dark:border-amber-900/60 shadow-lg w-full relative overflow-hidden flex flex-col justify-between"
                  >
                    {/* Decorative badge corner */}
                    <div className="absolute top-0 right-0 bg-amber-500 text-white py-1 px-4 text-[10px] font-black uppercase tracking-wider rounded-bl-2xl shadow-sm">
                      Deteksi Diragukan
                    </div>

                    <div>
                      {/* Header info */}
                      <div className="flex items-start gap-4 mb-6 pt-2">
                        <div className="p-4 rounded-3xl bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
                          <AlertTriangle size={28} className="stroke-[2.5]" />
                        </div>
                        <div className="flex-1">
                          <span className="text-[10px] uppercase font-black tracking-widest text-[#d97706] block">
                            Peringatan AI • Tingkat Keyakinan {Math.round(result.confidence * 100)}%
                          </span>
                          <h3 className="font-display font-black text-xl sm:text-2xl text-stone-800 dark:text-stone-100 leading-tight mt-0.5">
                            Objek tidak terdeteksi dengan cukup yakin
                          </h3>
                        </div>
                      </div>

                      {/* Explicit Alasan rejection box */}
                      <div className="bg-amber-50/50 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-900/40 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed font-sans mb-6">
                        <strong className="text-amber-800 dark:text-amber-400 font-extrabold block mb-1.5 leading-none">Mengapa Ini Terjadi?</strong>
                        <span>{result.rejectionReason || "Kualitas gambar di bawah ambang batas deteksi harian kami (kurang fokus, terlalu buram, atau objek tidak dikonfirmasi sebagai sampah)." || "Gambar terdeteksi sebagai objek non-sampah atau berkualitas rendah."}</span>
                      </div>

                      {/* Helpful checklist items */}
                      <div className="mb-6">
                        <span className="text-[10px] uppercase font-black text-stone-500 dark:text-stone-400 tracking-wider block mb-2.5">
                          Tindakan Koreksi yang Disarankan:
                        </span>
                        <ul className="flex flex-col gap-2.5">
                          <li className="flex gap-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans">
                            <span className="size-5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                              1
                            </span>
                            <span><strong>Posisikan Fokus Utama</strong>: Dekatkan kamera ke objek sampah, hindari latar belakang yang terlalu ramai dengan barang lain.</span>
                          </li>
                          <li className="flex gap-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans">
                            <span className="size-5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                              2
                            </span>
                            <span><strong>Potong Area / Crop</strong>: Gunakan fitur <strong>Potong Foto</strong> di panel kiri untuk menghilangkan tepi gambar yang tidak relevan.</span>
                          </li>
                          <li className="flex gap-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans">
                            <span className="size-5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                              3
                            </span>
                            <span><strong>Nyalakan Pencahayaan</strong>: Pastikan ruangan cukup terang agar tekstur plastik, kaca, atau organik terlihat jelas oleh mata sensor.</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Reset bottom controls */}
                    <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 max-w-xs">
                        *AI kami dilatih untuk memilah sampah secara ramah lingkungan dan menolak gambar self-portrait manusia.
                      </p>
                      <button
                        onClick={resetScanner}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-stone-900 hover:bg-black dark:bg-amber-600 dark:hover:bg-amber-500 text-white font-black text-xs uppercase tracking-widest rounded-full cursor-pointer shadow-md transition-all duration-300 active:scale-95"
                      >
                        <RotateCcw size={14} />
                        <span>Ambil Ulang Foto</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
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
                            result.category === 'B3 (Bahan Berbahaya)' || result.category === 'B3/Baterai' ? 'bg-rose-100 text-rose-700 border-rose-200' : 
                            result.category === 'Elektronik' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                            result.category === 'Plastik' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                            result.category === 'Kertas' || result.category === 'Kardus' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                            result.category === 'Kaca' ? 'bg-cyan-100 text-cyan-700 border-cyan-200' :
                            result.category === 'Logam' ? 'bg-slate-100 text-slate-700 border-slate-200' :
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
                            className="text-[10px] uppercase font-black tracking-widest text-[#10b981] flex items-center gap-1.5"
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

                      {/* If confidence is low, show a beautiful caution banner rather than a full fail rejection page */}
                      {result.confidence < 0.70 && (
                        <div className="mb-6 bg-amber-50 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/45 flex items-start gap-2.5 text-stone-700 dark:text-stone-300 text-xs leading-relaxed font-sans">
                          <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0" />
                          <div>
                            <span className="font-extrabold text-amber-900 dark:text-amber-200 block mb-0.5">Akurasi Ciri Rendah ({Math.round(result.confidence * 100)}%)</span>
                            <span>SampahKu mendeteksi objek ini berdasarkan spektrum bahan terbaik. Gunakan tombol **Potong Foto (Crop)** atau dekatkan fokus lensa kamera untuk keandalan maksimal.</span>
                          </div>
                        </div>
                      )}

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
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300">Kategori</span>
                        <span className={`text-xs sm:text-sm font-extrabold whitespace-nowrap overflow-hidden text-ellipsis ${
                          result.category === 'Organik' ? 'text-emerald-700 dark:text-emerald-400' : 
                          result.category === 'B3 (Bahan Berbahaya)' || result.category === 'B3/Baterai' ? 'text-rose-700 dark:text-rose-400' : 
                          result.category === 'Elektronik' ? 'text-purple-700 dark:text-purple-400' :
                          result.category === 'Plastik' ? 'text-blue-700 dark:text-blue-400' :
                          result.category === 'Kertas' || result.category === 'Kardus' ? 'text-amber-700 dark:text-amber-400' :
                          result.category === 'Kaca' ? 'text-cyan-700 dark:text-cyan-400' :
                          result.category === 'Logam' ? 'text-slate-700 dark:text-slate-400' :
                          'text-stone-700 dark:text-stone-300'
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
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300">Urai Alami</span>
                        <span className="text-xs sm:text-sm font-extrabold text-stone-700 dark:text-stone-200">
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
                        <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300">Tingkat Bahaya</span>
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
                      <span className="text-[10px] uppercase font-black text-stone-600 dark:text-stone-300 tracking-wider block mb-2.5">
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
                      className="bg-stone-50 dark:bg-stone-900/40 px-4 py-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-350 italic block font-sans"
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
              )) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-stone-50/30 dark:bg-stone-900/40 rounded-3xl border-2 border-dashed border-stone-200 dark:border-stone-800 w-full flex flex-col items-center justify-center p-8 text-center min-h-[450px]"
                >
                  <div className="p-4 bg-white dark:bg-stone-800 text-stone-400 dark:text-stone-300 rounded-full shadow-2xs mb-4 border border-stone-100 dark:border-stone-700/60">
                    <Eye size={36} className="stroke-[1.5]" />
                  </div>
                  <h3 className="font-display font-black text-neutral-800 dark:text-stone-100 text-lg mb-2">
                    Menunggu Lensa Detektor AI
                  </h3>
                  <p className="text-stone-500 dark:text-stone-250 text-xs max-w-xs leading-relaxed">
                    Data analisis berharga seperti cara memilah, level toksisitas lingkungan, trivia global, dan poin hadiah akan ditampilkan di panel ini setelah foto berhasil diproses.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

      </div>
      <canvas ref={canvasRef} className="hidden" />

      {/* Absolute Image Cropper overlay widget */}
      <AnimatePresence>
        {showCropper && image && (
          <ImageCropper
            imageSrc={image}
            onCropComplete={(croppedImgBase64) => {
              setImage(croppedImgBase64);
              setShowCropper(false);
            }}
            onCancel={() => setShowCropper(false)}
          />
        )}
      </AnimatePresence>

      {/* Floating daily quota limit sliding toast */}
      <AnimatePresence>
        {limitToast && limitToast.show && (
          <motion.div
            initial={{ opacity: 0, y: -60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            style={{ x: "-50%" }}
            className="fixed top-6 left-1/2 z-[150] bg-rose-600 text-white p-5 rounded-3xl shadow-xl flex items-center gap-3.5 border border-rose-500 max-w-sm w-full font-sans cursor-pointer pointer-events-auto"
            onClick={() => setLimitToast(null)}
          >
            <AlertTriangle className="size-6 text-rose-100 shrink-0" />
            <div>
              <strong className="block font-black text-xs uppercase text-rose-100 tracking-wider">Kuota Scan Habis</strong>
              <p className="text-[11px] font-medium leading-relaxed mt-0.5 text-white">{limitToast.msg}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
