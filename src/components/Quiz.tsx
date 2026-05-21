/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QuizQuestion } from '../types';
import { Brain, Star, CheckCircle, XCircle, Trophy, ArrowRight, RotateCcw, AlertCircle, Heart, Award, HelpCircle } from 'lucide-react';
import SparkleConfetti from './SparkleConfetti';
import { playCutePop, playSuccessChirp, playFailureBuzzer, playVictoryChime } from '../lib/audioService';

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'q_1',
    question: 'Bahan sisa konsumsi rumah tangga manakah yang digolongkan ke kelompok sampah Organik?',
    options: [
      'Gelas botol sirup kaca tebal',
      'Sisa kulit jeruk manis & bonggol buah',
      'Kemasan aluminium foil bungkus snack',
      'Logam kaleng kornet korosif'
    ],
    correctAnswer: 1,
    explanation: 'Kulit buah dan sayur basah merupakan materi hayati alami yang lekas terdegradasi mikrobial menjadi unsur hara subur bagi tanah hutan rimbun.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_2',
    question: 'Berapa tahunkah waktu yang tersita bumi demi memecah partikel botol plastik sekali pakai secara penuh?',
    options: [
      'Sekitar 2 sampai 5 tahun',
      'Mencapai 450 - 500 tahun lamanya',
      'Kurang lebih 20 tahun lamanya',
      'Hanya perlu waktu 6 bulan di tanah kering'
    ],
    correctAnswer: 1,
    explanation: 'Plastik jenis PET hasil sulingan petroleum memiliki rantai polimer kuat yang membutuhkan waktu hampir 5 abad demi tergerus fotodegradasi tanah.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_3',
    question: 'Wadah tong sampah berkode warna biru kering di fasilitas publik idealnya dimanfaatkan warga untuk menampung sampah apa?',
    options: [
      'Kaca b3 bekas medis jarum suntik',
      'Sisa soto ayam basah dan kuah kelapa',
      'Lembaran kertas kering, kardus, dan karton paket',
      'Logam baterai dan kaleng racun serangga'
    ],
    correctAnswer: 2,
    explanation: 'Sesuai SNI pengelolaan sampah nasional, tabung biru terang didedikasikan bagi limbah kertas berserat kering agar mutlak terjamin kelayakan bubur kertas daur ulangnya.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_4',
    question: 'Aksi memotong laju pemakaian plastik belanja sekali pakai dengan membawa tas guna ransel kanvas mandiri merepresentasikan tindakan ekologi...', // Reduce
    options: [
      'Recycle (Daur ulang material industrial)',
      'Re-create (Menciptakan bahan sintetis pengganti)',
      'Reduce (Pengurangan eksploitasi limbah primer)',
      'Replacement (Pembuangan limbah ke bak kota)'
    ],
    correctAnswer: 2,
    explanation: 'Reduce menduduki kasta tertinggi aksi ekologis dengan melenyapkan potensi timbunan polutan belanja sekali pakai langsung dari hulu konsumsi.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_5',
    question: 'Baterai lithium jam dinding sisa kering atau neon tabung merkuri retak adalah sampah khusus B3 yang harus diserahkan kepada...',
    options: [
      'Depo tong sampah hijau pupuk organik warga',
      'Tungku pembakaran terbuka halaman pemukiman',
      'Tempat pengumpulan khusus limbah beracun B3 kota',
      'Pabrik penyamakan kain perca sisa konveksi'
    ],
    correctAnswer: 2,
    explanation: 'Limbah berkategori B3 (Bahan Berbahaya & Beracun) membawa senyawa merkuri dan kadmium korosif pemicu kanker tanah yang mutlak memerlukan isolasi depo B3 perkotaan.',
    difficulty: 'SULIT'
  }
];

const enrichQuizzes = (rawList?: any[]): QuizQuestion[] => {
  if (!rawList || rawList.length === 0) return QUESTIONS;
  return rawList.map((q) => {
    const matched = QUESTIONS.find(
      (item) => item.id === q.id || item.question.trim().toLowerCase() === q.question.trim().toLowerCase()
    );
    return {
      id: q.id || `q_${Math.random().toString(36).substring(2, 9)}`,
      question: q.question,
      options: Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []),
      correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
      explanation: q.explanation || matched?.explanation || "Penjelasan materi: pengelolaan sampah yang bijak membantu mengurangi tumpukan sampah sekunder.",
      difficulty: q.difficulty || matched?.difficulty || "Sedang",
    };
  });
};

// Modern Fisher-Yates Shuffling helper
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}


interface QuizProps {
  onAddPoints: (points: number) => void;
  apiQuizzes?: QuizQuestion[];
}

export default function Quiz({ onAddPoints, apiQuizzes }: QuizProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(QUESTIONS);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('Semua');

  useEffect(() => {
    if (apiQuizzes && apiQuizzes.length > 0) {
      setQuestions(enrichQuizzes(apiQuizzes));
    }
  }, [apiQuizzes]);

  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [isAnswerConfirmed, setIsAnswerConfirmed] = useState(false);
  const [lives, setLives] = useState(3);
  const [scorePoints, setScorePoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'completed' | 'failed'>('intro');
  const [confettiActive, setConfettiActive] = useState(false);
  const [pointPopups, setPointPopups] = useState<{ id: number; amount: number; isCorrect: boolean }[]>([]);
  
  // Mascot facial status code: 'idle' | 'happy' | 'thinking' | 'sad'
  const [mascotMood, setMascotMood] = useState<'idle' | 'happy' | 'thinking' | 'sad'>('idle');

  const startQuiz = () => {
    playCutePop();
    const source = enrichQuizzes(apiQuizzes);
    const filtered = source.filter(q => {
      const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
      const selDiff = selectedDifficulty ? String(selectedDifficulty).toUpperCase() : 'SEMUA';
      if (selDiff === 'SEMUA') return true;
      return qDiff === selDiff;
    });

    // Shuffle questions order, and preserve original correct answers/options order
    const shuffledQuestions = shuffleArray(filtered);

    setQuestions(shuffledQuestions);
    setLives(3);
    setScorePoints(0);
    setStreak(0);
    setCurrentQIdx(0);
    setSelectedOpt(null);
    setIsAnswerConfirmed(false);
    setGameState('playing');
    setMascotMood('thinking');
    setConfettiActive(false);
    setPointPopups([]);
  };

  const returnToLobby = () => {
    playCutePop();
    setGameState('intro');
  };

  const handleOptionSelect = (optIdx: number) => {
    if (isAnswerConfirmed) return;
    playCutePop();
    setSelectedOpt(optIdx);
    setMascotMood('thinking');
  };

  const handleConfirmAnswer = () => {
    if (selectedOpt === null || isAnswerConfirmed) return;
    
    setIsAnswerConfirmed(true);
    const q = questions[currentQIdx];
    const isCorrect = selectedOpt === q.correctAnswer;

    // Trigger visual popups for points feedback
    const popupId = Date.now();
    setPointPopups(prev => [
      ...prev,
      { id: popupId, amount: isCorrect ? 25 : 0, isCorrect }
    ]);
    setTimeout(() => {
      setPointPopups(prev => prev.filter(p => p.id !== popupId));
    }, 1200);

    if (isCorrect) {
      playSuccessChirp();
      setScorePoints(prev => prev + 25);
      setStreak(prev => prev + 1);
      setMascotMood('happy');
      // Spark delicious reward confetti on correct answer!
      setConfettiActive(true);
      // Real-time points added to user's total score
      onAddPoints(25);
    } else {
      playFailureBuzzer();
      setStreak(0);
      setLives(prev => {
        const nextVal = prev - 1;
        if (nextVal <= 0) {
          setTimeout(() => {
            setGameState('failed');
            setMascotMood('sad');
          }, 800);
        }
        return nextVal;
      });
      setMascotMood('sad');
    }
  };

  const handleNextQuestion = () => {
    playCutePop();
    if (currentQIdx + 1 < questions.length) {
      setCurrentQIdx(prev => prev + 1);
      setSelectedOpt(null);
      setIsAnswerConfirmed(false);
      setMascotMood('thinking');
    } else {
      // Finished all quiz items
      setConfettiActive(true);
      setGameState('completed');
      setMascotMood('happy');
      // Award survival points (multiplier based on survival bonus lives!)
      const survivalBonus = lives * 10;
      if (survivalBonus > 0) {
        onAddPoints(survivalBonus);
      }
      playVictoryChime();
    }
  };

  const currentQ = questions[currentQIdx];
  const progressPercent = questions.length > 0 ? ((currentQIdx) / questions.length) * 100 : 0;

  return (
    <section 
      id="kuis" 
      className="py-12 sm:py-24 bg-linear-to-b from-white to-[#f0fdf4]/50 dark:from-stone-950 dark:to-stone-900/40 relative overflow-hidden border-b border-stone-200/50 dark:border-stone-900"
    >
      {/* Absolute floating particles of confetti */}
      <SparkleConfetti active={confettiActive} onComplete={() => setConfettiActive(false)} />

      <div className="w-full max-w-4xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Spacious Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider bg-emerald-50 dark:bg-emerald-950/40 py-1.5 px-4 rounded-full border border-emerald-100 dark:border-emerald-900/40">
            Kuis Misi Interaktif
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-neutral-800 dark:text-neutral-800 mt-4 mb-5">
            Petualangan Ekologi Literasi <br />
            <span className="text-emerald-500">Uji Batas Pengetahuanmu!</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-sm sm:text-base">
            Bertandinglah melawan tantangan edukatif kelola bumi. Dapatkan koin bonus ekstra Daun untuk melompatkan kedudukanmu di singgasana Papan Klasemen Mingguan!
          </p>
        </div>

        {/* Main Quiz Board Chassis */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-xs max-w-2xl mx-auto overflow-hidden">
          
          {/* INTRO GAME STATE */}
          {gameState === 'intro' && (() => {
            const source = enrichQuizzes(apiQuizzes);
            const filteredQuestionsCount = source.filter(q => {
              const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
              const selDiff = selectedDifficulty ? String(selectedDifficulty).toUpperCase() : 'SEMUA';
              if (selDiff === 'SEMUA') return true;
              return qDiff === selDiff;
            }).length;

            return (
              <div className="p-8 text-center flex flex-col items-center py-12">
                <motion.div 
                  className="w-18 h-18 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-3xl mb-6 flex items-center justify-center border border-emerald-200 dark:border-emerald-900/40 shadow-2xs"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Brain size={36} className="stroke-[2.2]" />
                </motion.div>

                <h3 className="font-display font-black text-2xl text-neutral-800 dark:text-neutral-800 mb-3">
                  Siap Meluncur ke Arena Ekologi?
                </h3>
                <p className="text-stone-500 dark:text-stone-400 text-sm max-w-md leading-relaxed mb-8">
                  Terdapat <strong className="text-stone-700 dark:text-stone-300">{filteredQuestionsCount} pertanyaan {selectedDifficulty !== 'Semua' ? `tingkat ${selectedDifficulty.toLowerCase()}` : 'interaktif'}</strong> berskala pengetahuan global. Anda dibekali 3 Nyawa Hati. Setiap respon tepat berhadiah +25 Poin!
                </p>

                {/* Difficulty Selector Filter */}
                <div className="w-full max-w-lg mb-8 bg-stone-50/50 dark:bg-stone-900/40 p-4 rounded-2xl border border-stone-200/60 dark:border-stone-800">
                  <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-400 tracking-wider mb-3 block text-center">
                    🎯 Pilih Tingkat Kesulitan Latihan
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {['Semua', 'Mudah', 'Sedang', 'SULIT'].map((diff) => {
                      const count = source.filter(q => {
                        const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
                        const targetDiff = diff ? String(diff).toUpperCase() : 'SEMUA';
                        if (targetDiff === 'SEMUA') return true;
                        return qDiff === targetDiff;
                      }).length;

                      const isSelected = selectedDifficulty === diff;
                      
                      let activeStyles = '';
                      if (isSelected) {
                        if (diff === 'Semua') activeStyles = 'bg-emerald-500 border-emerald-600 text-white shadow-sm';
                        else if (diff === 'Mudah') activeStyles = 'bg-emerald-500 border-emerald-600 text-white shadow-sm';
                        else if (diff === 'Sedang') activeStyles = 'bg-amber-500 border-amber-600 text-white shadow-sm';
                        else if (diff === 'SULIT') activeStyles = 'bg-rose-500 border-rose-600 text-white shadow-sm';
                      } else {
                        activeStyles = 'bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-900';
                      }

                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => { playCutePop(); setSelectedDifficulty(diff); }}
                          className={`flex flex-col items-center justify-center p-2.5 rounded-xl border-2 transition-all cursor-pointer text-center ${
                            isSelected ? `${activeStyles} scale-102 border-b-4` : `${activeStyles} border-b-2 hover:-translate-y-0.5`
                          }`}
                        >
                          <span className="font-display font-black text-xs uppercase leading-none">
                            {diff === 'Semua' ? '🌟 Semua' :
                             diff === 'Mudah' ? '🟢 Mudah' :
                             diff === 'Sedang' ? '🟡 Sedang' : '🔴 Sulit'}
                          </span>
                          <span className={`text-[9px] mt-1.5 font-bold ${
                            isSelected ? 'text-white/80' : 'text-stone-400 dark:text-stone-500'
                          }`}>
                            {count} Soal
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Character selection preview mascot */}
                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl p-4 flex items-center gap-4 mb-8 w-full max-w-sm border border-emerald-100/80 dark:border-emerald-900/30 text-left">
                  <span className="text-3xl animate-bounce select-none">🦖</span>
                  <div>
                    <h4 className="font-display font-extrabold text-emerald-800 dark:text-emerald-400 text-xs uppercase">Sobat Mascot Pendamping</h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-normal mt-0.5">BinBin akan mengiringi petualanganmu, tertawa gembira saat responmu tepat, atau ikut murung jika hati jiwamu terkikis!</p>
                  </div>
                </div>

                <button
                  onClick={startQuiz}
                  disabled={filteredQuestionsCount === 0}
                  className="btn-duo-primary inline-flex items-center gap-2 px-10 py-4 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-6 border-emerald-700 cursor-pointer text-center"
                >
                  <span>Mulai Pertandingan</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            );
          })()}

          {/* ACTIVE PLAYING GAME STATE */}
          {gameState === 'playing' && (
            <div className="relative">
              {/* Floating score feedback popups with custom motion physics */}
              <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center overflow-hidden">
                <AnimatePresence>
                  {pointPopups.map((popup) => (
                    <motion.div
                      key={popup.id}
                      initial={{ opacity: 0, y: 70, scale: 0.4, rotate: -15 }}
                      animate={{ 
                        opacity: [0, 1, 1, 0], 
                        y: [-20, -110], 
                        scale: [0.8, 1.25, 1.15, 0.9],
                        rotate: [-6, 6, 0, -4]
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.3, ease: "easeOut" }}
                      className="absolute flex flex-col items-center justify-center pointer-events-none"
                    >
                      {popup.isCorrect ? (
                        <div className="bg-emerald-500/95 dark:bg-emerald-600/95 text-white py-3.5 px-6 rounded-3xl shadow-[0_12px_28px_rgba(16,185,129,0.4),inset_0_2px_4px_rgba(255,255,255,0.4)] border border-emerald-400/80 flex items-center gap-3 backdrop-blur-md">
                          <div className="bg-white/20 p-2 rounded-full animate-bounce animate-spin-slow">
                            <Star size={18} fill="currentColor" className="text-amber-300" />
                          </div>
                          <div className="text-left">
                            <span className="block font-sans text-[9px] font-black tracking-widest uppercase text-emerald-100/90 leading-none mb-1">
                              {streak > 2 ? '🔥 STREAK BOOM!' : '✨ JAWABAN BENAR!'}
                            </span>
                            <span className="block font-display font-black text-xl leading-none tracking-wide text-white">
                              +{popup.amount} DAUN
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white/95 dark:bg-stone-900/95 text-stone-800 dark:text-stone-300 py-3 px-5 rounded-2xl shadow-xs dark:shadow-lg border border-stone-200 dark:border-stone-700/80 flex items-center gap-2.5 backdrop-blur-md">
                          <span className="text-base">✊</span>
                          <div>
                            <span className="block font-sans text-[8px] font-bold tracking-widest uppercase text-stone-500 dark:text-stone-400 leading-none mb-0.5">
                              TETAP SEMANGAT
                            </span>
                            <span className="block font-display font-extrabold text-xs tracking-wide text-stone-700 dark:text-stone-200">
                              +0 DAUN
                            </span>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="p-4 sm:p-5 bg-stone-50 dark:bg-stone-900 border-b dark:border-stone-800 flex items-center justify-between gap-3 sm:gap-6 select-none">
                {/* Progress bar container */}
                <div className="flex-1 flex items-center gap-2 sm:gap-3">
                  <span className="text-[10px] sm:text-xs font-bold text-stone-500 dark:text-stone-400 font-mono tracking-widest uppercase shrink-0">
                    Q: {currentQIdx + 1}/{questions.length}
                  </span>
                  <div className="flex-1 h-2.5 sm:h-3 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden border dark:border-stone-700 relative">
                    <motion.div 
                      className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full relative"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ type: "spring", stiffness: 80, damping: 14 }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
                    </motion.div>
                  </div>
                </div>

                {/* Score badge, Streak flame, & Health lives */}
                <div className="flex items-center gap-4 sm:gap-5 shrink-0">
                  {streak > 0 && (
                    <motion.div 
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: [1, 1.12, 1], rotate: [0, 5, -5, 0] }}
                      transition={{ duration: 0.5, repeat: streak > 2 ? Infinity : 0, repeatType: "reverse" }}
                      className="flex items-center gap-1 font-display font-black text-xs text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-950/60 px-2.5 py-1 rounded-xl border border-orange-100 dark:border-orange-900"
                    >
                      <span className="text-sm select-none">🔥</span>
                      <span>{streak} Streak</span>
                    </motion.div>
                  )}

                  <motion.div 
                    key={scorePoints}
                    initial={{ scale: 0.85 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 150 }}
                    className="flex items-center gap-1 font-display font-extrabold text-xs text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/60 px-2.5 py-1 rounded-xl border border-amber-100 dark:border-amber-900"
                  >
                    <Star size={12} fill="currentColor" />
                    <span>{scorePoints} Pts</span>
                  </motion.div>

                  <div className="flex items-center gap-1">
                    {[...Array(3)].map((_, i) => (
                      <motion.div
                        key={i}
                        animate={{ scale: i < lives ? 1 : 0.8, opacity: i < lives ? 1 : 0.2 }}
                      >
                        <Heart 
                          size={18} 
                          className={i < lives ? 'text-red-500 fill-red-400' : 'text-stone-400'} 
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Quiz Interaction Panels */}
              <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                
                {/* Left Column: Q & options with slide movement */}
                <div className="md:col-span-9 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentQIdx}
                      initial={{ opacity: 0, x: 45 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -45 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      {/* Difficulty Tag */}
                      {(() => {
                        const curDiff = currentQ && currentQ.difficulty ? currentQ.difficulty : 'Sedang';
                        return (
                          <span className={`inline-block text-[9px] font-black uppercase px-2.5 py-1 rounded-md mb-3 ${
                            curDiff === 'Mudah' ? 'bg-emerald-100 text-emerald-700' :
                            curDiff === 'Sedang' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            Tingkat {curDiff}
                          </span>
                        );
                      })()}

                      <h3 className="font-display font-black text-lg sm:text-xl text-neutral-800 dark:text-neutral-800 mb-6 leading-snug">
                        {currentQ ? currentQ.question : ""}
                      </h3>

                      {/* Options Stack */}
                      <div className="flex flex-col gap-3">
                        {currentQ && currentQ.options && currentQ.options.map((opt, idx) => {
                          const isSelected = selectedOpt === idx;
                          const isCorrectAnswer = idx === currentQ.correctAnswer;
                          
                          let cardStyle = "border-stone-200 dark:border-stone-800 hover:border-emerald-300 hover:bg-stone-50/50 dark:hover:bg-stone-900/40";
                          
                          if (isSelected) {
                            cardStyle = "border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500";
                          }
                          
                          if (isAnswerConfirmed) {
                            if (isCorrectAnswer) {
                              cardStyle = "border-emerald-500 bg-green-500/10 text-emerald-800 dark:text-emerald-300 font-semibold shadow-2xs";
                            } else if (isSelected) {
                              cardStyle = "border-rose-400 bg-rose-500/10 text-rose-800 dark:text-rose-300 shadow-2xs line-through";
                            } else {
                              cardStyle = "opacity-45 border-stone-150 dark:border-stone-900 pointer-events-none";
                            }
                          }

                          return (
                            <motion.button
                              whileHover={isAnswerConfirmed ? {} : { scale: 1.01, x: 4 }}
                              whileTap={isAnswerConfirmed ? {} : { scale: 0.99 }}
                              animate={(isAnswerConfirmed && isCorrectAnswer) ? { scale: [1, 1.03, 1] } : {}}
                              transition={{ duration: 0.4 }}
                              key={idx}
                              onClick={() => handleOptionSelect(idx)}
                              disabled={isAnswerConfirmed}
                              className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 text-left text-xs sm:text-sm text-stone-700 dark:text-stone-200 font-medium transition-all duration-200 cursor-pointer ${cardStyle}`}
                            >
                              <div className="flex items-center gap-3">
                                <span className={`size-6 rounded-lg text-[10px] font-black uppercase flex items-center justify-center shrink-0 border ${
                                  isSelected 
                                    ? 'bg-emerald-500 text-white border-emerald-600' 
                                    : 'bg-stone-100 dark:bg-stone-800 text-stone-500 border-stone-200 dark:border-stone-700'
                                }`}>
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span className="leading-snug">{opt}</span>
                              </div>

                              {isAnswerConfirmed && isCorrectAnswer && (
                                <CheckCircle size={16} className="text-emerald-500 shrink-0 select-none animate-pulse" />
                              )}
                              {isAnswerConfirmed && isSelected && !isCorrectAnswer && (
                                <XCircle size={16} className="text-rose-500 shrink-0 select-none" />
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Right Column: Character reaction widget */}
                <div className="md:col-span-3 flex flex-col items-center bg-stone-50/45 p-4 rounded-2xl border border-stone-150 select-none">
                  
                  {/* Miniature Mascot Facetime representation */}
                  <div className="font-display font-black text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-3">
                    Facetime BinBin
                  </div>

                  <div className="relative w-18 h-20 bg-emerald-100 rounded-2xl flex flex-col items-center justify-center border-t-2 border-emerald-300 shadow-inner overflow-hidden mb-3">
                    {/* Shading */}
                    <div className="absolute top-0 bottom-0 left-0 w-1 bg-white/25" />
                    
                    {/* Eyes expression */}
                    <div className="flex gap-2 mb-1.5 select-none pointer-events-none">
                      {mascotMood === 'happy' && (
                        <>
                          <span className="text-xs font-bold text-stone-800">^</span>
                          <span className="text-xs font-bold text-stone-800">^</span>
                        </>
                      )}
                      {(mascotMood === 'thinking' || mascotMood === 'idle') && (
                        <>
                          <div className="size-2 rounded-full bg-stone-850 animate-pulse" />
                          <div className="size-2 rounded-full bg-stone-850 animate-pulse" />
                        </>
                      )}
                      {mascotMood === 'sad' && (
                        <>
                          <span className="text-xs font-semibold text-stone-800">;</span>
                          <span className="text-xs font-semibold text-stone-800">;</span>
                        </>
                      )}
                    </div>

                    {/* Mouth expression */}
                    <div className={`w-3.5 h-2 bg-stone-900 rounded-b-full ${
                      mascotMood === 'happy' ? 'h-3.5 w-3.5 bg-rose-500 rounded-b-full border-t border-rose-800' :
                      mascotMood === 'sad' ? 'h-2 w-3 bg-stone-800 rounded-t-full rounded-b-none' : 'w-2 h-1'
                    }`} />

                    {/* Cheeks */}
                    <div className="absolute top-8 w-12 flex justify-between px-1">
                      <div className="size-1 rounded-full bg-red-400/40 blur-[0.25px] animate-pulse" />
                      <div className="size-1 rounded-full bg-red-400/40 blur-[0.25px] animate-pulse" />
                    </div>
                  </div>

                  <div className="text-center">
                    <span className="text-[9px] font-black uppercase text-emerald-800 tracking-widest bg-emerald-100 py-0.5 px-2 rounded-full block mx-auto w-max mb-1">
                      BINBIN
                    </span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 block font-medium max-w-[100px] leading-tight">
                      {mascotMood === 'happy' ? '"Luar biasa cerdas!"' :
                       mascotMood === 'sad' ? '"Aduh, sedih sekali..."' :
                       '"Pilih jawabanmu, Sobat ekologis!"'}
                    </span>
                  </div>

                </div>

              </div>

              {/* Sticky footer action button trigger */}
              <div className="p-5.5 bg-stone-50 border-t flex flex-col md:flex-row items-center justify-between gap-4">
                
                {/* Explanation text showing after confirmation */}
                <div className="flex-1 w-full text-left">
                  <AnimatePresence mode="wait">
                    {isAnswerConfirmed && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex gap-2.5 text-xs text-stone-500 leading-normal"
                      >
                        <AlertCircle className={`size-4.5 shrink-0 ${currentQ && selectedOpt === currentQ.correctAnswer ? 'text-emerald-500' : 'text-stone-500 dark:text-stone-400'}`} />
                        <div>
                          <strong className="text-stone-800 block mb-0.5">Penjelasan Taktis:</strong>
                          <span>{currentQ ? currentQ.explanation : ""}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Confirm/Next Command button */}
                <div className="shrink-0 w-full md:w-auto">
                  {!isAnswerConfirmed ? (
                    <button
                      onClick={handleConfirmAnswer}
                      disabled={selectedOpt === null}
                      className="btn-duo-primary w-full md:w-auto px-7 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-stone-200 disabled:text-stone-400 disabled:border-stone-300 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-md border-b-6 border-emerald-700 cursor-pointer"
                    >
                      Konfirmasi Jawaban
                    </button>
                  ) : (
                    <button
                      onClick={handleNextQuestion}
                      className="btn-duo-primary w-full md:w-auto px-7 py-3 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-md border-b-6 border-stone-800 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>{currentQIdx + 1 < questions.length ? 'Maju Pertanyaan' : 'Lihat Hasil Akhir'}</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>

              </div>
            </div>
          )}
                  {/* COMPLETED SUCCESS GAME STATE */}
          {gameState === 'completed' && (
            <div className="p-8 text-center flex flex-col items-center py-12">
              <div className="p-4 bg-yellow-100 dark:bg-amber-950/30 text-yellow-600 dark:text-amber-400 rounded-full mb-6 relative shadow-2xs">
                <Trophy size={48} className="animate-bounce" />
                <Star size={16} fill="currentColor" className="absolute top-2 right-2 text-amber-500" />
              </div>

              <h3 className="font-display font-black text-2xl text-neutral-800 dark:text-neutral-800 mb-2">
                Selamat, Misi Selesai Total! 🎉
              </h3>
              <p className="text-stone-500 dark:text-stone-400 text-sm max-w-md leading-relaxed mb-8">
                Luar biasa! Anda melintasi seluruh panggung kuesioner dengan sisa energi prima <strong className="text-emerald-700 dark:text-emerald-400">{lives} Jantung Nyawa</strong>.
              </p>

              {/* Points calculation details */}
              <div className="grid grid-cols-2 gap-4 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 w-full max-w-sm mb-8 text-left">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400 tracking-wider">Benar Terakumulasi</span>
                  <span className="text-lg font-black text-stone-800 dark:text-stone-200">{scorePoints} Daun</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400 tracking-wider">Bonus Kelulusan Hati</span>
                  <span className="text-lg font-black text-stone-800 dark:text-stone-200">+{lives * 10} Daun</span>
                </div>
                <div className="col-span-2 pt-3 border-t border-dashed border-stone-200 dark:border-stone-800 mt-3 flex justify-between items-center bg-transparent">
                  <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-400">TOTAL DIKLAIM:</span>
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-display">+{scorePoints + (lives * 10)} Daun</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                <button
                  onClick={startQuiz}
                  className="btn-duo-primary inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-6 border-stone-800 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>Petualang Lagi</span>
                </button>
                <button
                  onClick={returnToLobby}
                  className="inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 font-extrabold text-xs uppercase tracking-wider rounded-2xl border-2 border-stone-200 dark:border-stone-700 cursor-pointer transition-all hover:-translate-y-0.5"
                >
                  <span>Ganti Kesulitan</span>
                </button>
              </div>
            </div>
          )}

          {/* FAILED GAME STATE (SURVIVAL NYAWA HABIS) */}
          {gameState === 'failed' && (
            <div className="p-8 text-center flex flex-col items-center py-12">
              <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-red-500 rounded-3xl mb-6 flex items-center justify-center border border-rose-200 dark:border-rose-900/40 shadow-2xs">
                <XCircle size={36} className="stroke-[2.2]" />
              </div>

              <h3 className="font-display font-black text-2.5xl text-neutral-800 dark:text-neutral-800 mb-2">
                Sayang Sekali, Nyawa Habis!
              </h3>
              <p className="text-stone-500 dark:text-stone-400 text-sm max-w-md leading-relaxed mb-8">
                Seluruh jantung hati nyawamu telah tersedot akibat respon kurang tepat, namun kepedulian ekologimu tak boleh terputus!
              </p>

              {/* Motivating box */}
              <div className="bg-amber-50 dark:bg-amber-950/20 rounded-2xl p-4.5 border border-amber-100 dark:border-amber-900/30 mb-8 text-left max-w-md flex gap-3 text-xs leading-relaxed text-amber-850 dark:text-amber-300">
                <AlertCircle className="size-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong>Ayo Pelajari Kembali!</strong> Baca lempar panduan teori yang tersusun di modul E-Learn kami untuk mempertajam ingatanmu tentang daur ulang.
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                <button
                  onClick={startQuiz}
                  className="btn-duo-primary inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-6 border-emerald-700 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>Ulangi Tantangan</span>
                </button>
                <button
                  onClick={returnToLobby}
                  className="inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 font-extrabold text-xs uppercase tracking-wider rounded-2xl border-2 border-stone-200 dark:border-stone-700 cursor-pointer transition-all hover:-translate-y-0.5"
                >
                  <span>Ganti Kesulitan</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </section>
  );
}
