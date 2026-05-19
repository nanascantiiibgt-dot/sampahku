/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Article } from '../types';
import { UserSession } from '../services/apiService';
import { 
  BookOpen, Award, CheckCircle2, Star, Clock, Trophy, ArrowRight, X, 
  ChevronRight, Bookmark, Sparkles, Trash2, Leaf, Palette, Search, 
  Cpu, RefreshCw, AlertCircle, HelpCircle, Check, Play
} from 'lucide-react';
import { playCutePop, playSuccessChirp } from '../lib/audioService';
import { getArticlesFromDb, postArticleToDb, generateAiArticle, toggleSaveArticleInDb } from '../services/apiService';

const INITIAL_ARTICLES: Article[] = [
  {
    id: 'art_1',
    title: 'Mengenal Prinsip Modern 3R (Reduce, Reuse, Recycle)',
    category: 'Dasar',
    difficulty: 'Pemula',
    readTime: '3 Menit',
    points: 40,
    iconName: '♻️',
    summary: 'Fondasi utama pengelolaan sampah modern untuk membatasi limbah rumah tangga sehari-hari secara sistematis.',
    content: [
      'Konsep 3R adalah pilar nomor satu pelestarian bumi. Reduce bermakna meminimalkan potensi tumpukan sampah sejak awal—seperti membeli sabun curah, mengabaikan plastik pembungkus belanjaan ganda, atau menolak amplop fisik jika tersedia versi e-mail.',
      'Reuse bermakna memperpanjang siklus hidup sebuah benda sebelum dilabeli sampah. Botol bekas selai kaca dikeruk bersih untuk stoples bumbu dapur, atau pakaian kaos katun sisa perca diubah fungsional menjadi lap dapur serat penyerap air.',
      'Recycle berada di urutan terendah dari ketiganya—ini adalah peremasan atau pelelehan material sintetis menjadi produk sekunder di pabrik. Kertas bekas dilumatkan menjadi bubur karton abu-abu baru, atau botol plastik jernih disulap menjadi benang polyester tekstil baju olahraga.',
      'Dengan mengikuti rantai tindakan ini dengan disiplin, kita mengompres pembuangan gas metana harian di TPA hingga 60% dan melestarikan cadangan minyak bumi mentah!'
    ],
    isCompleted: false
  },
  {
    id: 'art_2',
    title: 'Bahaya Laten Mikroplastik di Laut dan Tubuh Kita',
    category: 'Plastik',
    difficulty: 'Menengah',
    readTime: '4 Menit',
    points: 50,
    iconName: '🥤',
    summary: 'Bagaimana tas belanja dan botol plastik yang terbuang terpecah menjadi butiran siluman yang mengancam sirkulasi biota laut dan organ manusia.',
    content: [
      'Plastik sintetis tidak pernah benar-benar hancur menyuburkan tanah rimbun. Mereka mengalami fotodegradasi oleh panas terik matahari dan empasan arus ombak laut masif, mencerai-beraikan strukturnya menjadi partikel mungil di bawah 5 milimeter yang dinamai Mikroplastik.',
      'Biota laut kerdil seperti udang krill, ikan tongkol, hingga mamalia paus besar kerap salah mengira mikroplastik berkilau ini sebagai makanan plankton alami. Akibatnya, racun plastik bersirkulasi di sepanjang piramida rantai makanan lokal.',
      'Studi terbaru mengonfirmasi mikroplastik kini ikut ditemukan di dalam pembuluh darah, paru-paru, hingga ari-ari plasenta manusia akibat kita memakan garam meja kotor, seafood terkontaminasi, atau menghirup debu mikro sintetik.',
      'Langkah taktis kita: kurangi pemakaian plastik sekali pakai (kresek, sedotan, styrofoam), serahkan botol PET jernih ke mesin pengumpul digital (vending sampah), dan dukung kebijakan regulasi bebas plastik di kotamu!'
    ],
    isCompleted: false
  },
  {
    id: 'art_3',
    title: 'Mengompos Sampah Organik Dapur Tanpa Bau & Ribet',
    category: 'Kompos',
    difficulty: 'Ahli',
    readTime: '5 Menit',
    points: 60,
    iconName: '🪱',
    summary: 'Ubah sisa sayuran basah dan kulit buah segar menjadi pupuk kaya nutrisi tinggi untuk menjaga sirkulasi unsur hara kebun rumah tangga.',
    content: [
      'Hampir 50% limbah rumah tangga adalah sampah organik sisa makanan. Membiarkannya membusuk begitu saja dalam kantong plastik tertutup di TPA memicu pelepasan gas metana penyebab efek rumah kaca.',
      'Mengompos sebenarnya sangat mudah dan tidak berbau jika Anda memahami Formula Keseimbangan Unsur Hara Hijau dan Cokelat. Unsur Hijau (nitrogen tinggi) berupa potongan sisa sayur, daun hijau segar, ampas kopi pagi.',
      'Unsur Cokelat (karbon tinggi) berupa robekan kardus cokelat polos kering, serbuk gergaji kayu, sekam padi, atau dedaunan kering yang berguguran di halaman.',
      'Campur kedua komponen dengan rasio 1 bagian Unsur Hijau banding 2 bagian Unsur Cokelat ke dalam wadah komposter berpori udara. Berikan sedikit air agar lembap seperti spons peras, lalu aduk teratur seminggu sekali. Dalam 4-6 minggu, jadilah humus subur berbau tanah natural hutan hujan!'
    ],
    isCompleted: false
  },
  {
    id: 'art_4',
    title: 'Upcycling: Kreasi Kerajinan Daur Ulang Estetik',
    category: 'Kreasi',
    difficulty: 'Pemula',
    readTime: '3 Menit',
    points: 45,
    iconName: '🎨',
    summary: 'Mengubah limbah kardus tebal dan kain sisa perca pakaian menjadi barang pajangan bernilai seni dan fungsional tinggi.',
    content: [
      'Berbeda dari daur ulang biasa (recycling) yang umumnya menurunkan nilai material, Upcycling bertujuan meningkatkan nilai estetika hiasan dan fungsional benda limbah tersebut.',
      'Contohnya, sisa potongan kain perca katun dari penjahit baju dapat ditenun rapi menjadi kesed kaki dekoratif bergradasi warna bohemian-chic yang sangat digemari pasar dekor ruang.',
      'Palet kayu palet bekas gudang semen bisa diampelas mulus, dipernis mengilap, lalu dirakit kokoh menjadi rak gantung buku dinding berpola serat kayu rustik estetis.',
      'Mari latih kreativitasmu! Sebelum melempar kaleng makanan aluminium atau karton susu tebal ke tempat sampah, pikirkan peluang kreasi kerajinan estetik apa yang bisa kamu wujudkan bersama adik atau sahabat di akhir pekan.'
    ],
    isCompleted: false
  }
];

const CATEGORY_DETAILS: Record<string, { label: string; icon: any; color: string; desc: string }> = {
  'Semua': { label: 'Semua Modul', icon: Sparkles, color: 'text-emerald-400', desc: 'Akses seluruh pustaka ilmu lingkungan.' },
  'Disimpan': { label: 'Tersimpan', icon: Bookmark, color: 'text-rose-400', desc: 'Koleksi artikel favorit yang Anda simpan.' },
  'Dasar': { label: 'Edukasi Dasar', icon: BookOpen, color: 'text-blue-400', desc: 'Pondasi umum penyelamatan lingkungan & kelola domestik.' },
  'Plastik': { label: 'Bahaya Plastik', icon: Trash2, color: 'text-pink-400', desc: 'Tips kurangi sampah plastik keras & ancaman toksik mikroplastik.' },
  'Kompos': { label: 'Kompos Mandiri', icon: Leaf, color: 'text-amber-400', desc: 'Tutorial daur hara organik tanpa repot & tanpa bau busuk.' },
  'Kreasi': { label: 'DIY & Upcycling', icon: Palette, color: 'text-violet-400', desc: 'Inspirasi kerajinan tangan fungsional dari bahan daur ulang.' }
};

interface EduHubProps {
  onAddPoints: (points: number) => void;
  completedArticles: string[];
  onCompleteArticle: (id: string) => void;
  apiArticles?: Article[];
  token?: string | null;
  user?: UserSession | null;
  onUpdateUser?: (updated: UserSession) => void;
}

export default function EduHub({ onAddPoints, completedArticles, onCompleteArticle, apiArticles, token, user, onUpdateUser }: EduHubProps) {
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [savedArticles, setSavedArticles] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && user.savedArticles) {
      try {
        setSavedArticles(JSON.parse(user.savedArticles));
      } catch (e) {
        console.error("Failed to parse user saved articles", e);
      }
    } else {
      const saved = localStorage.getItem('sampahku_saved_articles');
      if (saved) {
        try {
          setSavedArticles(JSON.parse(saved));
        } catch (e) {
          console.error("Failed to parse local saved articles", e);
        }
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('sampahku_saved_articles', JSON.stringify(savedArticles));
    }
  }, [savedArticles, user]);

  const toggleBookmark = async (rawId: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const id = String(rawId);
    playCutePop();

    if (token && user && onUpdateUser) {
      try {
        const res = await toggleSaveArticleInDb(token, id);
        if (res && res.savedArticles) {
          setSavedArticles(res.savedArticles);
          onUpdateUser({
            ...user,
            savedArticles: JSON.stringify(res.savedArticles)
          });
        }
      } catch (err) {
        console.error("Gagal sinkronisasi bookmark ke cloud:", err);
        // Fallback to local toggle if API fails
        setSavedArticles(prev => 
          prev.includes(id) ? prev.filter(aId => aId !== id) : [...prev, id]
        );
      }
    } else {
      setSavedArticles(prev => 
        prev.includes(id) ? prev.filter(aId => aId !== id) : [...prev, id]
      );
    }
  };

  useEffect(() => {
    if (apiArticles && apiArticles.length > 0) {
      setArticles(apiArticles);
    }
  }, [apiArticles]);

  // AI Daily Nexus state
  const [isSyncing, setIsSyncing] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [missingCats, setMissingCats] = useState<string[]>([]);

  // Tutorial overlay state for first-time visitors
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutStep, setTutStep] = useState(0);

  useEffect(() => {
    const hasSeenTut = localStorage.getItem('sampahku_eduhub_tutorial_seen');
    if (!hasSeenTut) {
      setShowTutorial(true);
    }
  }, []);

  const handleDismissTutorial = () => {
    playCutePop();
    localStorage.setItem('sampahku_eduhub_tutorial_seen', 'true');
    setShowTutorial(false);
  };

  const handleNextTut = () => {
    playCutePop();
    if (tutStep < 2) {
      setTutStep(prev => prev + 1);
    } else {
      handleDismissTutorial();
    }
  };

  const handlePrevTut = () => {
    playCutePop();
    if (tutStep > 0) {
      setTutStep(prev => prev - 1);
    }
  };

  const tutorialSteps = [
    {
      title: "Pustaka Ekologi Cerdas",
      desc: "Menyediakan literasi berkualitas tentang dasar manajemen sampah modern (Reduce, Reuse, Recycle), bahaya mikroplastik, seni upcycling, serta panduan praktis komposer organik dapur bebas bau harian.",
      icon: BookOpen,
      iconBg: "bg-blue-500/10 text-blue-500 border border-blue-500/20",
      accentColor: "text-blue-500",
      imgSymbol: "📚"
    },
    {
      title: "Dapatkan Reward Koin Daun XP",
      desc: "Jangan sekadar membaca! Selesaikan membaca modul berkualitas kami sampai paragraf terakhir, tekan tombol klaim koin, dan kumpulkan Energi Daun XP sebanyak-banyaknya untuk menaikkan level prestasi akun Anda.",
      icon: Award,
      iconBg: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
      accentColor: "text-amber-500",
      imgSymbol: "🌱"
    },
    {
      title: "Jaringan AI Edu-Nexus Harian",
      desc: "Fitur generator mutakhir bertenaga Gemini AI. Sistem kami secara otomatis mendeteksi jika ada topik/kategori modul sains harian yang kurang lengkap, lalu menenun materi anyar bernilai tinggi hanya dengan satu klik!",
      icon: Cpu,
      iconBg: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
      accentColor: "text-emerald-500",
      imgSymbol: "🤖"
    }
  ];

  // Unpack rich raw schema metadata safely
  const unpackArticle = (dbArt: any): Article => {
    let contentParagraphs: string[] = [];
    let difficulty: "Pemula" | "Menengah" | "Ahli" = "Pemula";
    let readTime = "3 Menit";
    let points = 30;
    let summary = dbArt.title;

    try {
      const parsedContent = typeof dbArt.content === 'string' ? JSON.parse(dbArt.content) : dbArt.content;
      if (Array.isArray(parsedContent)) {
        contentParagraphs = parsedContent;
      } else if (parsedContent && typeof parsedContent === 'object') {
        contentParagraphs = parsedContent.paragraphs || [];
        difficulty = parsedContent.difficulty || "Pemula";
        readTime = parsedContent.readTime || "3 Menit";
        points = parsedContent.points || 30;
        summary = parsedContent.summary || dbArt.title;
      }
    } catch (e) {
      console.warn("Failed to parse article content JSON, falling back to legacy content list:", e);
      contentParagraphs = [dbArt.title];
    }

    return {
      id: String(dbArt.id),
      title: dbArt.title,
      category: dbArt.category as any,
      difficulty: difficulty as any,
      readTime,
      points,
      iconName: dbArt.thumbnail || "♻️",
      summary,
      content: contentParagraphs
    };
  };

  const loadLatestArticles = async () => {
    try {
      const raw = await getArticlesFromDb();
      if (raw && raw.length > 0) {
        const unpacked = raw.map(unpackArticle);
        setArticles(unpacked);
      }
    } catch (err) {
      console.error("Gagal mendapatkan artikel terbaru dari DB:", err);
    }
  };

  useEffect(() => {
    if (apiArticles && apiArticles.length > 0) {
      const unpacked = apiArticles.map(unpackArticle);
      setArticles(unpacked);
    } else {
      loadLatestArticles();
    }
  }, [apiArticles]);

  // Compute daily synchrony status (exclude default seed articles for dynamic detection)
  useEffect(() => {
    const todayStr = new Date().toDateString();
    const categories = ['Dasar', 'Plastik', 'Kompos', 'Kreasi'];
    const missing = categories.filter(cat => {
      const hasToday = articles.some(a => {
        const isSelfSeed = ['art_1', 'art_2', 'art_3', 'art_4'].includes(a.id);
        const articleDate = new Date(a.id === 'art_1' || a.id === 'art_2' || a.id === 'art_3' || a.id === 'art_4' ? Date.now() - 86450000 : (a as any).createdAt || Date.now());
        return a.category === cat && !isSelfSeed && articleDate.toDateString() === todayStr;
      });
      return !hasToday;
    });
    setMissingCats(missing);
  }, [articles]);

  const addLog = (msg: string) => {
    setTerminalLogs(prev => [...prev, `[${new Date().toLocaleTimeString('id-US')}] ${msg}`]);
  };

  const generateAndSyncDailyArticles = async () => {
    if (isSyncing) return;
    if (!token) {
      addLog("⚠️ Akses Terbatas: Silakan login terlebih dahulu untuk mengakses Edu-Nexus Node.");
      return;
    }
    playCutePop();
    setIsSyncing(true);
    setTerminalLogs([]);

    addLog("🌐 Menginisiasi algoritma kognitif Edu-Nexus harian via Server-Side Link...");
    addLog(`🔍 Menganalisis ketidakhadiran sinkronisasi harian pada: ${missingCats.join(', ')}`);
    
    try {
      for (const cat of missingCats) {
        addLog(`🧠 Menghubungi Server untuk menenun gagasan kategori: "${cat}"...`);
        const existingTitles = articles.filter(a => a.category === cat).map(a => a.title);

        let focusDesc = "";
        if (cat === "Dasar") focusDesc = "edukasi dasar sampah, prinsip lingkungan hidup global, penanganan pilah sampah.";
        else if (cat === "Plastik") focusDesc = "solusi praktis mengeliminasi sedotan & wadah plastik.";
        else if (cat === "Kompos") focusDesc = "langkah lengkap pupuk organik buatan rumah tangga.";
        else if (cat === "Kreasi") focusDesc = "kerajinan tangan pot dari botol hias, kreasi kardus bekas.";

        const parsed = await generateAiArticle(token, cat, existingTitles, focusDesc);

        if (parsed.title && parsed.paragraphs && Array.isArray(parsed.paragraphs)) {
          addLog(`💾 Menyimpan dokumen terenkripsi "${parsed.title}" ke database...`);
          const payload = {
            title: parsed.title,
            category: cat,
            thumbnail: parsed.thumbnail || "♻️",
            content: {
              paragraphs: parsed.paragraphs,
              difficulty: parsed.difficulty || "Menengah",
              readTime: parsed.readTime || "4 Menit",
              points: parsed.points || 40,
              summary: parsed.summary || parsed.title
            }
          };

          await postArticleToDb(payload);
          addLog(`✅ Sukses mensinkronisasi Kategori "${cat}"!`);
        } else {
          throw new Error("Struktur respon AI tidak valid.");
        }
      }

      addLog("🚀 Selamat! Semua modul sains harian ditenun mandiri oleh AI!");
      playSuccessChirp();
      await loadLatestArticles();
    } catch (err: any) {
      console.error("Gagal melakukan aksi sinkronisasi:", err);
      addLog(`❌ ERROR: Gagal sinkronisasi. Sinyal: ${err?.message || "Layanan AI sedang sibuk."}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenArticle = (art: Article) => {
    playCutePop();
    setSelectedArticle(art);
  };

  const handleFinishReading = (art: Article) => {
    playSuccessChirp();
    onCompleteArticle(art.id);
    onAddPoints(art.points);
    setSelectedArticle(null);
  };

  const swapRecommendedArticle = (art: Article) => {
    playCutePop();
    setSelectedArticle(art);
    const contentBox = document.getElementById("reading-box-top");
    if (contentBox) {
      contentBox.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const categories = ['Semua', 'Disimpan', 'Dasar', 'Plastik', 'Kompos', 'Kreasi'];

  const filteredArticles = articles.filter(art => {
    const artId = String(art.id);
    const matchesCat = activeFilter === 'Semua' || (activeFilter === 'Disimpan' ? savedArticles.includes(artId) : art.category === activeFilter);
    const matchesSearch = searchQuery.trim() === "" ||
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.content.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  // Get related articles (same category or general excluding current)
  const getRelatedRecommendations = (curr: Article) => {
    let list = articles.filter(a => a.category === curr.category && a.id !== curr.id);
    if (list.length === 0) list = articles.filter(a => a.id !== curr.id);
    return list.slice(0, 2);
  };

  return (
    <section 
      id="edukasi" 
      className="py-12 sm:py-20 lg:py-24 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-850 text-stone-800 dark:text-stone-150 relative overflow-hidden"
    >
      {/* Decorative cybernetic grid styling */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Interactive One-time EduHub Tutorial Overlay */}
      <AnimatePresence>
        {showTutorial && (
          <div className="fixed inset-0 z-55 flex items-center justify-center p-4">
            {/* Ambient Dark Backdrop with strong blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleDismissTutorial}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Premium Futuristic Dialog Frame */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="relative bg-white dark:bg-stone-900 border-2 border-emerald-500/25 dark:border-emerald-500/20 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_0_50px_rgba(16,185,129,0.18)] overflow-hidden z-10 text-stone-850 dark:text-stone-100 flex flex-col"
            >
              {/* Top ambient green light pulse */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-stone-800/80 mb-5 select-none font-sans">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-500/10 p-1.5 rounded-lg text-emerald-500">
                    <Sparkles size={14} className="animate-spin-once" />
                  </div>
                  <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                    PANDUAN EDUHUB • 0{tutStep + 1}/03
                  </span>
                </div>
                <button
                  onClick={handleDismissTutorial}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Slider Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={tutStep}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col flex-1"
                >
                  <div className="flex items-center gap-4 mb-4 select-none">
                    <div className="text-4xl p-2.5 rounded-2xl bg-slate-50 dark:bg-stone-950 border border-slate-150 dark:border-stone-800 shadow-inner">
                      {tutorialSteps[tutStep].imgSymbol}
                    </div>
                    <div>
                      <h4 className="font-display font-black text-base sm:text-md text-slate-850 dark:text-stone-100 leading-tight">
                        {tutorialSteps[tutStep].title}
                      </h4>
                      <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 tracking-wider">
                        SISTEM PENDIDIKAN MANDIRI
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300 leading-relaxed font-sans mb-6">
                    {tutorialSteps[tutStep].desc}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Steps Indicator and Controls bar */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-stone-800/80 mt-5 select-none font-sans">
                {/* Dots indicator */}
                <div className="flex items-center gap-1.5">
                  {tutorialSteps.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => { playCutePop(); setTutStep(idx); }}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === tutStep 
                          ? 'w-5 bg-emerald-500' 
                          : 'w-2 bg-slate-200 dark:bg-stone-800 hover:bg-emerald-500/30 cursor-pointer'
                      }`}
                    />
                  ))}
                </div>

                {/* Step actions button group */}
                <div className="flex items-center gap-2">
                  {tutStep > 0 ? (
                    <button
                      onClick={handlePrevTut}
                      className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-500 dark:text-stone-400 hover:bg-slate-50 dark:hover:bg-white/5 border border-slate-100 dark:border-stone-800 cursor-pointer active:scale-95 transition-all"
                    >
                      Sebelumnya
                    </button>
                  ) : (
                    <button
                      onClick={handleDismissTutorial}
                      className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-stone-300 transition-colors cursor-pointer"
                    >
                      Lewati
                    </button>
                  )}

                  <button
                    onClick={handleNextTut}
                    className="flex items-center gap-1.5 px-4.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-stone-950 font-mono text-xs font-extrabold rounded-xl shadow-xs border-b-[2px] border-emerald-700/80 hover:scale-102 active:scale-95 cursor-pointer transition-all"
                  >
                    <span>{tutStep === 2 ? 'Mulai Belajar!' : 'Lanjut'}</span>
                    <ChevronRight size={12} className="shrink-0" />
                  </button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Spacious Section Header - Dark Eco Tech styled */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-emerald-600 dark:text-emerald-400 tracking-widest bg-emerald-50/85 dark:bg-emerald-950/50 py-1.5 px-4 rounded-full border border-emerald-100 dark:border-emerald-500/30">
            <Cpu size={12} className="animate-spin text-emerald-500 dark:text-emerald-400" />
            AI EDU-NEXUS SYSTEM
          </span>
          <h2 className="font-display font-black text-3xl sm:text-4xl text-stone-850 dark:text-stone-100 mt-4 mb-4 tracking-tight leading-tight">
            Pusat Pengetahuan <span className="text-emerald-500 dark:text-text-emerald-400 font-extrabold">Ekologi Cerdas</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-sm leading-relaxed">
            Membaca taktis dari gerbang sains harian. Selesaikan pembelajaran modul untuk mengklaim tumpukan energi Daun XP secara instan.
          </p>
        </div>

        {/* AI Daily Widget Terminal */}
        <div className="p-5 sm:p-6 rounded-3xl bg-stone-50 dark:bg-stone-950/80 border border-stone-200 dark:border-stone-800 shadow-3xs dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] mb-12 relative overflow-hidden select-none">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <h4 className="text-sm font-mono tracking-wider font-extrabold text-stone-700 dark:text-stone-200">KRONOLOGI SINKRONISASI AI</h4>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed max-w-xl">
                {missingCats.length > 0 
                  ? `Ditemukan ${missingCats.length} topik ekologi sains yang belum terbangun hari ini (${missingCats.join(', ')}). Klik Jalankan Jaringan AI untuk melakukan sinkronisasi otomatis harian.`
                  : "🟢 Jaringan Edu-Nexus Sinkron! Seluruh silabus edukatif hari ini telah terpasang dengan aman."
                }
              </p>
            </div>

            <button
              onClick={generateAndSyncDailyArticles}
              disabled={isSyncing || missingCats.length === 0}
              className={`flex items-center gap-2 px-5 py-3 rounded-full font-mono text-xs font-black transition-all cursor-pointer ${
                missingCats.length === 0
                  ? 'bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-500 shadow-none'
                  : isSyncing
                    ? 'bg-emerald-950 border border-emerald-500 text-emerald-200 animate-pulse animate-pulse-slow'
                    : 'bg-emerald-500 hover:bg-emerald-600 border-b-4 border-emerald-700 text-stone-950 dark:text-white shadow-[0_4px_12px_rgba(16,185,129,0.25)] hover:scale-102 active:scale-95'
              }`}
            >
              {isSyncing ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>SINKRONISASI AKTIF...</span>
                </>
              ) : missingCats.length === 0 ? (
                <>
                  <Check size={14} />
                  <span>SAINS TERLENGKAPI</span>
                </>
              ) : (
                <>
                  <Cpu size={14} className="animate-bounce" />
                  <span>SINKRONISASI AI (+{missingCats.length} TOPIK)</span>
                </>
              )}
            </button>
          </div>

          {/* Glowing Terminal logs drawer if sync active */}
          {(isSyncing || terminalLogs.length > 0) && (
            <div className="mt-4 p-4 rounded-2xl bg-stone-150/70 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-800 font-mono text-[10px] text-emerald-700 dark:text-emerald-400/90 leading-relaxed max-h-40 overflow-y-auto no-scrollbar">
              <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 border-b border-stone-205 dark:border-stone-800 pb-2 mb-2">
                <span>Console Sandbox - system@edu-nexus</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {terminalLogs.map((log, i) => (
                  <div key={i} className="flex items-start gap-1">
                    <span className="text-emerald-500/50 animate-pulse">&gt;</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Filters and Search Bar Row */}
        <div id="controls-row" className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-10 bg-stone-50 dark:bg-stone-950/40 p-4 rounded-3xl border border-stone-200 dark:border-stone-800/60 transition-all">
          
          {/* Categories Tab Pill row */}
          <div className="flex overflow-x-auto lg:flex-wrap items-center gap-2 no-scrollbar pb-1 lg:pb-0 -mx-4 px-4 lg:mx-0 lg:px-0 scroll-smooth shrink-0">
            {categories.map((cat) => {
              const details = CATEGORY_DETAILS[cat] || { label: cat, icon: HelpCircle, color: 'text-stone-400' };
              const IconComp = details.icon;
              const isSelected = activeFilter === cat;
              const count = cat === 'Semua' 
                ? articles.length 
                : cat === 'Disimpan' 
                  ? articles.filter(a => savedArticles.includes(String(a.id))).length 
                  : articles.filter(a => a.category === cat).length;

              return (
                <button
                  key={cat}
                  onClick={() => { playCutePop(); setActiveFilter(cat); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-mono font-bold transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-emerald-500 text-stone-950 font-extrabold shadow-sm dark:shadow-[0_0_12px_rgba(16,185,129,0.3)] hover:scale-[1.01]' 
                      : 'bg-white dark:bg-stone-910 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800'
                  }`}
                >
                  <IconComp size={13} className={isSelected ? 'text-stone-950 animate-spin-once' : `${details.color} shrink-0`} />
                  <span>{details.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${isSelected ? 'bg-stone-950/20 text-stone-950' : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sleek Search Bar */}
          <div className="relative shrink-0 w-full lg:w-72">
            <span className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-stone-400">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Cari kata kunci sains..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-100 rounded-full py-2.5 px-10 text-xs focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
            />
            {searchQuery.trim() !== "" && (
              <button
                onClick={() => { playCutePop(); setSearchQuery(""); }}
                className="absolute inset-y-0 right-4 flex items-center text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Dynamic description indicator based on current view filter */}
        <div className="mb-6 flex items-center gap-2 px-6 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950/30 border border-stone-150 dark:border-stone-800 text-stone-500 dark:text-stone-400 text-xs font-sans select-none">
          <AlertCircle size={14} className="text-emerald-500 shrink-0" />
          <span>🏷️ {CATEGORY_DETAILS[activeFilter]?.desc || 'Akses topik ekologi harian Anda.'}</span>
        </div>

        {/* Interactive Articles Grid List */}
        {filteredArticles.length === 0 ? (
          <div className="text-center py-24 rounded-3xl bg-stone-50 dark:bg-stone-950/40 border border-stone-150 dark:border-stone-800 select-none">
            {activeFilter === 'Disimpan' ? (
              <>
                <Bookmark size={44} className="mx-auto text-rose-400 mb-4 animate-pulse" />
                <h3 className="text-md font-mono text-stone-600 dark:text-stone-400">Belum ada artikel yang ditandai.</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Jelajahi pustaka kami dan simpan materi favorit Anda untuk dipelajari kembali nanti!
                </p>
              </>
            ) : (
              <>
                <HelpCircle size={44} className="mx-auto text-stone-400 mb-4 animate-bounce" />
                <h3 className="text-md font-mono text-stone-600 dark:text-stone-400">Tidak ada artikel sains ditemukan.</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Coba kurangi panjang kata kunci pencarian Anda atau kembalilah ke kategori dasar lainnya.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {filteredArticles.map((art) => {
              const isCompleted = completedArticles.includes(art.id);
              const details = CATEGORY_DETAILS[art.category] || { color: 'text-stone-400' };
              
              return (
                <motion.div
                  key={art.id}
                  onClick={() => handleOpenArticle(art)}
                  whileHover={{ 
                    y: -5,
                    boxShadow: "0 15px 30px -10px rgba(16, 185, 129, 0.12)"
                  }}
                  className={`group p-6 sm:p-7 rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden shadow-2xs select-none ${
                    isCompleted
                      ? 'border-emerald-100 dark:border-emerald-900/50 bg-stone-50 dark:bg-stone-950/[0.45] text-stone-500 dark:text-stone-300'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60 text-stone-850 dark:text-stone-100 hover:border-emerald-300 dark:hover:border-emerald-500/40'
                  }`}
                >
                  {/* Neon active light if unread */}
                  {!isCompleted && (
                    <div className="absolute top-0 left-0 w-2 h-2 rounded-full bg-emerald-450 animate-ping m-5" />
                  )}

                  <button
                    onClick={(e) => toggleBookmark(art.id, e)}
                    className={`absolute top-4 right-4 p-2 rounded-xl transition-all z-10 ${
                      savedArticles.includes(String(art.id))
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-stone-50/80 dark:bg-stone-950/80 text-stone-400 hover:text-rose-500 border border-stone-200 dark:border-stone-800'
                    }`}
                  >
                    <Bookmark size={14} fill={savedArticles.includes(String(art.id)) ? "currentColor" : "none"} />
                  </button>

                  <div>
                    {/* Top Row Category & Time info row */}
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-[10px] font-mono tracking-widest font-black uppercase px-2.5 py-1 rounded-md bg-stone-100 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 ${details.color}`}>
                        {art.category}
                      </span>
                      <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock size={11} className="text-emerald-500/80" />
                          <span>{art.readTime}</span>
                        </span>
                        <span>•</span>
                        <span className="font-extrabold uppercase tracking-wide text-[9px]">{art.difficulty}</span>
                      </div>
                    </div>

                    {/* Left Icon Thumbnail and Title */}
                    <div className="flex items-start gap-4 mb-3.5">
                      <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-950 border border-stone-200/85 dark:border-stone-800 flex items-center justify-center text-2xl shrink-0 transform group-hover:scale-105 transition duration-200">
                        {art.iconName}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display font-extrabold text-base sm:text-md group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug break-words">
                          {art.title}
                        </h3>
                      </div>
                    </div>

                    {/* Summary desc paragraph */}
                    <p className="text-stone-500 dark:text-stone-400 text-xs leading-relaxed mb-5 font-sans break-words">
                      {art.summary}
                    </p>
                  </div>

                  {/* Footer Reward Indicator and reading button */}
                  <div className="flex items-center justify-between pt-4 border-t border-dashed border-stone-150 dark:border-stone-800 mt-auto">
                    <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 px-3 py-1.5 rounded-xl border border-amber-200/60 dark:border-amber-900/30 text-[10px] font-mono font-black">
                      <Star size={11} fill="currentColor" className="text-amber-500 dark:text-amber-400 animate-pulse" />
                      <span>+{art.points} DAUN</span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenArticle(art);
                      }}
                      className={`inline-flex items-center gap-1 px-4 py-2 rounded-xl text-[10px] font-mono font-black uppercase tracking-wider cursor-pointer transition-all ${
                        isCompleted
                          ? 'bg-stone-150 text-stone-500 dark:bg-stone-950 dark:text-stone-400 border border-stone-250 dark:border-stone-800'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-stone-950 hover:scale-103 shadow-3xs'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 size={11} className="text-emerald-600 dark:text-emerald-400" />
                          <span>DIBACA</span>
                        </>
                      ) : (
                        <>
                          <span>BACA MODUL</span>
                          <ChevronRight size={11} className="transform group-hover:translate-x-0.5 transition" />
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

      </div>

      {/* Slide-out High-fidelity Reading Modal Panel */}
      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              className="absolute inset-0 bg-stone-950/60 dark:bg-stone-950/80 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedArticle(null)}
            />

            <motion.div
              id="reading-box-top"
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-xl dark:shadow-[0_0_50px_rgba(0,0,0,0.6)] w-full max-w-2xl relative overflow-hidden flex flex-col max-h-[85vh] z-10"
              initial={{ y: 30, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 30, opacity: 0, scale: 0.97 }}
            >
              {/* Sticky Top Header block */}
              <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50 dark:bg-stone-950 select-none">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <BookOpen size={15} className="text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[10px] font-mono font-black text-stone-500 dark:text-stone-400 uppercase tracking-widest">
                      EDU-NEXUS NODE READING
                    </span>
                  </div>

                  <button
                    onClick={() => toggleBookmark(selectedArticle.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all ${
                      savedArticles.includes(String(selectedArticle.id))
                        ? 'bg-rose-500 border-rose-600 text-white'
                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400 hover:border-rose-400'
                    }`}
                  >
                    <Bookmark size={11} fill={savedArticles.includes(String(selectedArticle.id)) ? "currentColor" : "none"} />
                    <span>{savedArticles.includes(String(selectedArticle.id)) ? 'TERSIMPAN' : 'SIMPAN ARTIKEL'}</span>
                  </button>
                </div>
                <button
                  onClick={() => { playCutePop(); setSelectedArticle(null); }}
                  className="p-1 px-2.5 rounded-lg bg-stone-105 dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-750 hover:text-stone-700 dark:hover:text-stone-200 transition cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Scrollable Reading Text block */}
              <div 
                id="modal-content-scroll"
                className="p-6 sm:p-8 overflow-y-auto overflow-x-hidden no-scrollbar flex-1 font-sans text-stone-600 dark:text-stone-300"
              >
                <div className="flex items-center gap-2 text-[10px] font-mono font-extrabold uppercase text-emerald-600 dark:text-emerald-400 mb-3.5">
                  <span>{selectedArticle.category}</span>
                  <span>•</span>
                  <span>SAINS {selectedArticle.difficulty}</span>
                </div>

                <h3 className="font-display font-black text-xl sm:text-2xl text-stone-850 dark:text-stone-100 mb-6 leading-tight select-text">
                  {selectedArticle.title}
                </h3>

                {/* Substantive generated content rows */}
                <div className="flex flex-col gap-5 text-stone-600 dark:text-stone-300 leading-relaxed text-sm sm:text-[15px] select-text">
                  {selectedArticle.content.map((paragraph, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="border-l-2 border-emerald-500/10 pl-4 py-0.5 hover:border-emerald-400/35 transition duration-150"
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                </div>

                {/* Misi membaca note badge block */}
                <div className="mt-8 bg-amber-50 dark:bg-amber-950/20 rounded-2xl p-4 border border-amber-200/60 dark:border-amber-900/30 flex gap-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300 select-none">
                  <Award size={18} className="text-amber-500 dark:text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <strong>Energi Ekologis Terserap!</strong> Modul ini memberikan pemahaman taktis aplikatif tentang kelestarian sirkulasi hara mikro di daerah hunian kita secara sehat.
                  </div>
                </div>

                {/* Related Article Recommendations Widget */}
                <div className="mt-10 pt-8 border-t border-stone-150 dark:border-stone-800 select-none">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400" />
                    <h4 className="text-xs font-mono font-black text-stone-600 dark:text-stone-300 uppercase tracking-widest">
                      REKOMENDASI CERDAS TERKAIT
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {getRelatedRecommendations(selectedArticle).map((rec) => (
                      <div
                        key={rec.id}
                        onClick={() => swapRecommendedArticle(rec)}
                        className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-emerald-400/30 dark:hover:border-emerald-500/30 bg-stone-50 dark:bg-stone-950/30 hover:bg-stone-100/50 dark:hover:bg-stone-950/60 transition cursor-pointer flex flex-col justify-between h-32"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[8px] font-mono tracking-wider bg-stone-100 dark:bg-stone-900 px-1.5 py-0.5 rounded text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800">
                              {rec.category}
                            </span>
                            <span className="text-[9px] font-mono text-stone-500 flex items-center gap-0.5">
                              <Clock size={9} />
                              {rec.readTime}
                            </span>
                          </div>
                          <h5 className="font-display font-bold text-xs text-stone-800 dark:text-stone-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 line-clamp-2 leading-snug">
                            {rec.title}
                          </h5>
                        </div>
                        <span className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400/80 font-bold self-end flex items-center gap-0.5 mt-2">
                          BACA SEKARANG <ArrowRight size={9} />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Sticky bottom modal navigation claim actions with glass overlay */}
              <div className="p-5 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
                <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400 text-xs font-medium">
                  <Clock size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Selesai membaca? Klaim koin Daun Anda sekarang.</span>
                </div>

                <button
                  onClick={() => handleFinishReading(selectedArticle)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 cursor-pointer bg-emerald-500 hover:bg-emerald-600 text-stone-950 font-black font-mono text-xs uppercase tracking-wider rounded-xl hover:scale-102 active:scale-95 transition-all shadow-sm"
                >
                  <span>KLAIM (+{selectedArticle.points} DAUN)</span>
                  <CheckCircle2 size={13} />
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
