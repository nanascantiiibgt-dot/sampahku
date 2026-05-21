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
  Cpu, RefreshCw, AlertCircle, HelpCircle, Check, Play,
  Globe, Shield, Heart, Waves, Shirt, Zap, Flame
} from 'lucide-react';
import { playCutePop, playSuccessChirp } from '../lib/audioService';
import { getArticlesFromDb, postArticleToDb, generateAiArticle, toggleSaveArticleInDb } from '../services/apiService';
import { ALL_SEED_ARTICLES } from '../data/articles';

const INITIAL_ARTICLES: Article[] = ALL_SEED_ARTICLES;

// Lucide placeholder coin icon since Coins can be built/imported safely
const Coins = ({ size, className }: { size: number; className?: string }) => {
  return <Award size={size} className={className} />;
};

const CATEGORY_DETAILS: Record<string, { label: string; icon: any; color: string; desc: string }> = {
  'Semua': { label: 'Semua Modul', icon: Sparkles, color: 'text-emerald-500', desc: 'Akses seluruh pustaka ilmu lingkungan.' },
  'Disimpan': { label: 'Tersimpan', icon: Bookmark, color: 'text-rose-500', desc: 'Koleksi artikel favorit yang Anda simpan.' },
  'Sampah Plastik': { label: 'Sampah Plastik', icon: Trash2, color: 'text-pink-500', desc: 'Analisis zat aditif toksik dan bahaya laten mikroplastik.' },
  'Daur Ulang': { label: 'Daur Ulang', icon: Palette, color: 'text-purple-500', desc: 'Inspirasi daur ulang kaca dan upcycling fungsional.' },
  'Kompos': { label: 'Kompos', icon: Leaf, color: 'text-amber-500', desc: 'Kelola limbah hara organik dapur tanpa bau busuk.' },
  'Eco Lifestyle': { label: 'Eco Lifestyle', icon: Heart, color: 'text-teal-500', desc: 'Pondasi umum gaya hidup rukun lestari alam luas.' },
  'Pemanasan Global': { label: 'Pemanasan Global', icon: Globe, color: 'text-red-500', desc: 'Suhu ekstrem bumi akibat pelepasan emisi karbon.' },
  'Bank Sampah': { label: 'Bank Sampah', icon: Coins, color: 'text-indigo-505', desc: 'Mekanisme menabung sampah kering bernilai saldo.' },
  'Energi Terbarukan': { label: 'Energi Terbarukan', icon: Zap, color: 'text-orange-500', desc: 'Daya kinetik angin, turbin panel, dan biogas gas.' },
  'Polusi Laut': { label: 'Polusi Laut', icon: Waves, color: 'text-blue-500', desc: 'Penyelamatan samudra dan ekosistem terumbu pesisir.' },
  'Fast Fashion': { label: 'Fast Fashion', icon: Shirt, color: 'text-cyan-500', desc: 'Garmen murah pembawa sisa serat poliester tak terurai.' },
  'Sampah Elektronik': { label: 'Sampah Elektronik', icon: Cpu, color: 'text-indigo-650', desc: 'Kandungan logam berat timbal berbahaya baterai gawai.' },
  'Reduce Reuse Recycle': { label: 'Reduce Reuse Recycle', icon: RefreshCw, color: 'text-green-500', desc: 'Pilar utama triade pelestarian struktur lingkungan.' },
  'Fakta Lingkungan': { label: 'Fakta Lingkungan', icon: BookOpen, color: 'text-stone-500', desc: 'Durasi urai material sintetis di daratan bumi.' },
  'Eco Challenge': { label: 'Eco Challenge', icon: Trophy, color: 'text-yellow-650', desc: 'Uji nyali kedisiplinan hidup harian lestari alam.' },
  'Gaya Hidup Zero Waste': { label: 'Gaya Hidup Zero Waste', icon: Shield, color: 'text-emerald-600', desc: 'Taktik membilas wadah mandiri bebas kotoran mika.' },
  'Teknologi Ramah Lingkungan': { label: 'Teknologi Ramah Lingkungan', icon: Cpu, color: 'text-blue-600', desc: 'Optimasi sensor IoT, reaktor kompresor, dan biner kelola.' }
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
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    setIsLoading(true);
    const t = setTimeout(() => {
      setIsLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, [activeFilter, searchQuery, articles]);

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
    let publishDate = "2026-05-20";
    let author = "Admin SampahKu";

    try {
      const parsedContent = typeof dbArt.content === 'string' ? JSON.parse(dbArt.content) : dbArt.content;
      if (Array.isArray(parsedContent)) {
        contentParagraphs = parsedContent;
        difficulty = dbArt.difficulty || "Pemula";
        readTime = dbArt.readTime || "3 Menit";
        points = dbArt.points || 30;
        summary = dbArt.summary || dbArt.title;
        publishDate = dbArt.publishDate || "2026-05-20";
        author = dbArt.author || "Admin SampahKu";
      } else if (parsedContent && typeof parsedContent === 'object') {
        contentParagraphs = parsedContent.paragraphs || [];
        difficulty = parsedContent.difficulty || "Pemula";
        readTime = parsedContent.readTime || "3 Menit";
        points = parsedContent.points || 30;
        summary = parsedContent.summary || dbArt.title;
        publishDate = parsedContent.publishDate || "2026-05-20";
        author = parsedContent.author || "Admin SampahKu";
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
      iconName: dbArt.thumbnail || dbArt.iconName || "♻️",
      summary,
      content: contentParagraphs,
      publishDate,
      author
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
        const isSelfSeed = a.id.startsWith('art_');
        const articleDate = new Date(isSelfSeed ? Date.now() - 86450000 : (a as any).createdAt || Date.now());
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

  const categories = [
    'Semua',
    'Disimpan',
    'Sampah Plastik',
    'Daur Ulang',
    'Kompos',
    'Eco Lifestyle',
    'Pemanasan Global',
    'Bank Sampah',
    'Energi Terbarukan',
    'Polusi Laut',
    'Fast Fashion',
    'Sampah Elektronik',
    'Reduce Reuse Recycle',
    'Fakta Lingkungan',
    'Eco Challenge',
    'Gaya Hidup Zero Waste',
    'Teknologi Ramah Lingkungan'
  ];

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

  const totalArticlesInDb = articles.length;
  const totalArticlesRead = completedArticles ? completedArticles.length : 0;
  const totalSavedCount = savedArticles ? savedArticles.length : 0;
  const totalXpEarned = completedArticles ? completedArticles.reduce((acc, currentId) => {
    const art = articles.find(a => a.id === currentId);
    return acc + (art ? art.points : 0);
  }, 0) : 0;
  const progressPercent = totalArticlesInDb > 0 ? Math.round((totalArticlesRead / totalArticlesInDb) * 100) : 0;

  // Lanjutkan Membaca / Recommended unread
  const continueReadingArticle = articles.find(a => !completedArticles.includes(a.id));

  // Popular Articles (Weekly Popular)
  const popularArticles = articles.filter(a => ['art_3', 'art_12', 'art_20'].includes(a.id)).slice(0, 3);

  // Recommended for You
  const recommendedForYou = articles.filter(a => !completedArticles.includes(a.id) && !['art_3', 'art_12', 'art_20'].includes(a.id)).slice(0, 3);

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
                      <h4 className="font-display font-black text-base sm:text-md text-neutral-800 dark:text-neutral-800 leading-tight">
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
          <h2 className="font-display font-black text-3xl sm:text-4xl text-neutral-800 dark:text-neutral-800 mt-4 mb-4 tracking-tight leading-tight">
            Pusat Pengetahuan <span className="text-emerald-500 dark:text-text-emerald-400 font-extrabold">Ekologi Cerdas</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-sm leading-relaxed">
            Membaca taktis dari gerbang sains harian. Selesaikan pembelajaran modul untuk mengklaim tumpukan energi Daun XP secara instan.
          </p>
        </div>

        {/* Statistics & Highlights Bento Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Card 1: PROGRESS TRACKER */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-stone-500">Peta Progres Ekologi</span>
                <Trophy size={16} className="text-emerald-500" />
              </div>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-black font-display text-neutral-800 dark:text-neutral-800">{progressPercent}%</span>
                <span className="text-xs text-stone-500 mb-1 font-mono">{totalArticlesRead} / {totalArticlesInDb} Selesai</span>
              </div>
              {/* Custom micro horizontal progress bar with subtle animation */}
              <div className="w-full bg-stone-100 dark:bg-stone-850 h-2 rounded-full overflow-hidden mb-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="bg-emerald-500 h-full rounded-full"
                />
              </div>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono font-bold flex items-center gap-1 mt-2">
              <Star size={11} fill="currentColor" /> Total {totalXpEarned} DAUN XP terkumpul
            </div>
          </div>

          {/* Card 2: BOOKMARKS CLOUD LINK */}
          <div 
            onClick={() => { playCutePop(); setActiveFilter('Disimpan'); }}
            className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xs hover:border-rose-300 dark:hover:border-rose-500/40 transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-stone-500">Koleksi Tersimpan</span>
                <Bookmark size={15} className="text-rose-500" />
              </div>
              <div className="text-3xl font-black font-display text-stone-850 dark:text-stone-100 group-hover:text-rose-650 dark:group-hover:text-rose-400 transition-colors mb-2">
                {totalSavedCount} <span className="text-sm font-sans font-normal text-stone-500">Modul</span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                Materi sains favorit yang Anda simpan untuk dipelajari ulang secara cepat kapan saja.
              </p>
            </div>
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-wide text-rose-500 flex items-center gap-1 group-hover:translate-x-0.5 transition duration-200 mt-4">
              Buka Arsip Simpanan <ArrowRight size={10} />
            </span>
          </div>

          {/* Card 3: LANJUTKAN MEMBACA */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xs flex flex-col justify-between">
            {continueReadingArticle ? (
              <>
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-stone-500">Lanjutkan Membaca</span>
                    <span className="inline-flex h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  </div>
                  <h4 className="font-display font-black text-sm text-neutral-800 dark:text-neutral-800 line-clamp-2 leading-snug mb-1.5 hover:text-emerald-500 transition-colors cursor-pointer" onClick={() => handleOpenArticle(continueReadingArticle)}>
                    {continueReadingArticle.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] text-stone-500 dark:text-stone-400 font-mono">
                    <span className="uppercase text-emerald-600 dark:text-emerald-400 font-bold">{continueReadingArticle.category}</span>
                    <span>•</span>
                    <span>{continueReadingArticle.readTime}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenArticle(continueReadingArticle)}
                  className="w-full text-center py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-stone-700 dark:text-stone-200 hover:text-emerald-750 font-mono font-bold text-[10px] transition duration-200 flex items-center justify-center gap-1 mt-4 cursor-pointer"
                >
                  <span>Mulai Belajar</span>
                  <ArrowRight size={10} />
                </button>
              </>
            ) : (
              <div className="flex flex-col justify-center items-center text-center h-full">
                <CheckCircle2 size={32} className="text-emerald-500 mb-2 animate-bounce" />
                <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-800">SEMUA MODUL TUNTAS</h4>
                <p className="text-[10px] text-stone-500 mt-1">
                  Luar biasa! Anda telah membaca seluruh pustaka ekologi sains SampahKu harian.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Popular & Recommended Carousels Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Flame: MODUL TERPOPULER SEMINGGU INI */}
          <div className="p-6 rounded-3xl bg-stone-50/50 dark:bg-stone-950/30 border border-stone-200 dark:border-stone-800 shadow-2xs select-none">
            <div className="flex items-center gap-2 mb-4">
              <Flame size={15} className="text-orange-500 animate-pulse" />
              <h4 className="text-xs font-mono font-black tracking-wider text-stone-700 dark:text-stone-300 uppercase">🔥 MODUL TERPOPULER SEMINGGU INI</h4>
            </div>
            <div className="flex flex-col gap-3">
              {popularArticles.map(art => (
                <div 
                  key={art.id}
                  onClick={() => handleOpenArticle(art)}
                  className="p-3.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-805 hover:border-emerald-350 dark:hover:border-emerald-500/40 hover:shadow-3xs transition duration-200 cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-lg">{art.iconName}</div>
                    <div className="min-w-0 flex-1">
                      <h5 className="font-display font-bold text-xs text-neutral-800 dark:text-neutral-800 truncate leading-snug">{art.title}</h5>
                      <span className="text-[9px] font-mono text-stone-400 capitalize">{art.category} • {art.difficulty}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-extrabold shrink-0 border border-emerald-200 dark:border-emerald-950 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg ml-2">
                    +{art.points} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Sparkles: REKOMENDASI UNTUK ANDA */}
          <div className="p-6 rounded-3xl bg-stone-50/50 dark:bg-stone-950/30 border border-stone-200 dark:border-stone-800 shadow-2xs select-none">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={15} className="text-emerald-500 animate-bounce" />
              <h4 className="text-xs font-mono font-black tracking-wider text-stone-700 dark:text-stone-300 uppercase">✨ REKOMENDASI BELAJAR UNTUKMU</h4>
            </div>
            <div className="flex flex-col gap-3">
              {recommendedForYou.length > 0 ? (
                recommendedForYou.map(art => (
                  <div 
                    key={art.id}
                    onClick={() => handleOpenArticle(art)}
                    className="p-3.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-805 hover:border-emerald-350 dark:hover:border-emerald-500/40 hover:shadow-3xs transition duration-200 cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-lg">{art.iconName}</div>
                      <div className="min-w-0 flex-1">
                        <h5 className="font-display font-bold text-xs text-neutral-800 dark:text-neutral-800 truncate leading-snug">{art.title}</h5>
                        <span className="text-[9px] font-mono text-stone-400 capitalize">{art.category} • {art.readTime}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-stone-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 font-bold shrink-0 ml-2 flex items-center gap-0.5">
                      BACA <ChevronRight size={10} />
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 rounded-2xl bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800">
                  <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-2" />
                  <p className="text-[10px] font-mono text-stone-500 dark:text-stone-400">Semua modul rekomendasi telah tuntas dibaca!</p>
                </div>
              )}
            </div>
          </div>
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
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} className="p-6 sm:p-7 rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-2xs flex flex-col justify-between h-64 select-none animate-pulse">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-20 h-5 bg-stone-100 dark:bg-stone-800 rounded-lg" />
                    <div className="w-16 h-4 bg-stone-100 dark:bg-stone-800 rounded" />
                  </div>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="w-3/4 h-5 bg-stone-100 dark:bg-stone-800 rounded" />
                      <div className="w-1/2 h-4 bg-stone-100 dark:bg-stone-800 rounded" />
                    </div>
                  </div>
                  <div className="space-y-2 mt-4">
                    <div className="w-full h-3.5 bg-stone-100 dark:bg-stone-800 rounded" />
                    <div className="w-5/6 h-3.5 bg-stone-100 dark:bg-stone-800 rounded" />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-dashed border-stone-200 dark:border-stone-800 mt-4">
                  <div className="w-24 h-6 bg-stone-150 dark:bg-stone-800 rounded-xl" />
                  <div className="w-24 h-8 bg-stone-150 dark:bg-stone-800 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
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

                <h3 className="font-display font-black text-xl sm:text-2xl text-neutral-800 dark:text-neutral-800 mb-2 leading-tight select-text">
                  {selectedArticle.title}
                </h3>

                {/* Author and publish date metadata badging */}
                <div className="flex items-center gap-3 text-[10px] text-stone-400 dark:text-stone-500 font-mono mb-6 select-none border-b border-stone-100 dark:border-stone-850/60 pb-3">
                  <span>Oleh: <strong className="text-stone-600 dark:text-stone-400">{(selectedArticle as any).author || "Admin SampahKu"}</strong></span>
                  <span>•</span>
                  <span>Dipublikasikan: {(selectedArticle as any).publishDate || "2026-05-20"}</span>
                </div>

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
