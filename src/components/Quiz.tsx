/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QuizQuestion } from '../types';
import { ALL_REAL_QUIZZES } from '../data/quizzes';
import { 
  Brain, Star, CheckCircle, XCircle, Trophy, ArrowRight, RotateCcw, 
  AlertCircle, Heart, Award, HelpCircle, Volume2, VolumeX, Flame, Users, Sparkles
} from 'lucide-react';
import SparkleConfetti from './SparkleConfetti';
import { 
  playCutePop, 
  playSuccessChirp, 
  playFailureBuzzer, 
  playVictoryChime,
  getSoundEnabled,
  setSoundEnabled
} from '../lib/audioService';

const enrichQuizzes = (apiList?: any[]): QuizQuestion[] => {
  // Always include our 60 premium real quizzes
  const basePool = [...ALL_REAL_QUIZZES];
  if (!apiList || apiList.length === 0) return basePool;
  
  // Merge any API custom quizzes safely
  const mergedMap = new Map<string, QuizQuestion>();
  basePool.forEach(q => mergedMap.set(q.id, q));
  
  apiList.forEach((q) => {
    mergedMap.set(q.id || `q_api_${Math.random().toString(36).substring(2, 9)}`, {
      id: q.id || `q_api_${Math.random().toString(36).substring(2, 9)}`,
      question: q.question,
      options: Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []),
      correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
      explanation: q.explanation || "Materi edukasi lingkungan SampahKu penting untuk kesadaran daur ulang harian.",
      difficulty: q.difficulty || "Sedang",
    });
  });
  
  return Array.from(mergedMap.values());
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
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('Semua');

  // Audio trigger settings state
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // History/rotation tracking
  const [playedIds, setPlayedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('sampahku_played_quizzes');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Daily Streak tracking
  const [dailyStreak, setDailyStreak] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('sampahku_quiz_streak');
      const lastPlayed = localStorage.getItem('sampahku_quiz_last_played_date');
      if (!saved) return 0;
      
      const streakVal = parseInt(saved);
      if (!lastPlayed) return streakVal;
      
      const lastDate = new Date(lastPlayed);
      const today = new Date();
      
      // Calculate day difference
      const diffTime = Math.abs(today.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 1) {
        // Streak broken
        return 0;
      }
      return streakVal;
    } catch {
      return 0;
    }
  });

  // Reset rotation warning trigger
  const [showRotationResetNotice, setShowRotationResetNotice] = useState(false);

  useEffect(() => {
    setSoundOn(getSoundEnabled());
  }, []);

  const handleToggleSound = () => {
    const newValue = !soundOn;
    setSoundOn(newValue);
    setSoundEnabled(newValue);
    if (newValue) {
      playCutePop();
    }
  };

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

  // Simulated leaderboard data for high context visual luxury
  const ecoLeaderboard = [
    { rank: 1, name: "Farhan Lestari", points: 850, avatar: "🐼", level: 9, badge: "Master Kompos" },
    { rank: 2, name: "Nabila Green", points: 720, avatar: "🦊", level: 8, badge: "Inisiator Hijau" },
    { rank: 3, name: "Zaky 3R", points: 615, avatar: "🦁", level: 7, badge: "Kolektor Botol" },
    { rank: 4, name: "Siti Organik", points: 550, avatar: "🐣", level: 6, badge: "Sobat Hijau" },
    { rank: 5, name: "Anda (Sobat)", points: scorePoints + 320, avatar: "🐱", level: 4, badge: "Pecinta Pohon", isUser: true }
  ];

  const startQuiz = () => {
    if (soundOn) playCutePop();
    const source = enrichQuizzes(apiQuizzes);
    
    // 1. Filter by selected difficulty
    let filtered = source.filter(q => {
      const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
      const selDiff = selectedDifficulty ? String(selectedDifficulty).toUpperCase() : 'SEMUA';
      if (selDiff === 'SEMUA') return true;
      return qDiff === selDiff;
    });

    // 2. Filter out played questions to avoid repetition
    let pool = filtered.filter(q => !playedIds.includes(q.id));

    // 3. If pool is empty, we have completed all questions in this category! Reset history
    if (pool.length === 0) {
      setShowRotationResetNotice(true);
      setTimeout(() => setShowRotationResetNotice(false), 4500);
      
      // Clear history of played IDs belonging to this category difficulty
      const quizIdsToClear = filtered.map(q => q.id);
      const updatedPlayedIds = playedIds.filter(id => !quizIdsToClear.includes(id));
      
      setPlayedIds(updatedPlayedIds);
      localStorage.setItem('sampahku_played_quizzes', JSON.stringify(updatedPlayedIds));
      
      pool = filtered; // fallback back to all of them
    }

    // 4. Shuffle the selected pool
    const shuffledPool = shuffleArray(pool);

    // 5. Select exactly 10 questions for a premium round
    const roundQuestions = shuffledPool.slice(0, 10);

    setQuestions(roundQuestions);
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
    if (soundOn) playCutePop();
    setGameState('intro');
  };

  const handleOptionSelect = (optIdx: number) => {
    if (isAnswerConfirmed) return;
    if (soundOn) playCutePop();
    setSelectedOpt(optIdx);
    setMascotMood('thinking');
  };

  const handleConfirmAnswer = () => {
    if (selectedOpt === null || isAnswerConfirmed) return;
    
    setIsAnswerConfirmed(true);
    const q = questions[currentQIdx];
    const isCorrect = selectedOpt === q.correctAnswer;

    // Save answered question to persistent rotation history
    const isDuplicate = playedIds.includes(q.id);
    if (!isDuplicate) {
      const nextPlayed = [...playedIds, q.id];
      setPlayedIds(nextPlayed);
      localStorage.setItem('sampahku_played_quizzes', JSON.stringify(nextPlayed));
    }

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
      if (soundOn) playSuccessChirp();
      setScorePoints(prev => prev + 25);
      setStreak(prev => prev + 1);
      setMascotMood('happy');
      // Spark delicious reward confetti on correct answer!
      setConfettiActive(true);
      // Real-time points added to user's total score
      onAddPoints(25);
    } else {
      if (soundOn) playFailureBuzzer();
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
    if (soundOn) playCutePop();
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
      if (soundOn) playVictoryChime();

      // Update Daily Streak on Complete
      try {
        const todayStr = new Date().toDateString();
        localStorage.setItem('sampahku_quiz_last_played_date', todayStr);
        
        const nextStreak = dailyStreak + 1;
        setDailyStreak(nextStreak);
        localStorage.setItem('sampahku_quiz_streak', String(nextStreak));
      } catch (e) {
        console.warn("Could not save daily streak:", e);
      }
    }
  };

  const currentQ = questions[currentQIdx];
  const progressPercent = questions.length > 0 ? ((currentQIdx) / questions.length) * 100 : 0;

  return (
    <section 
      id="kuis" 
      className="py-12 sm:py-20 lg:py-24 bg-linear-to-b from-white to-[#f0fdf4]/50 dark:from-stone-950 dark:to-stone-900/40 relative overflow-hidden border-b border-stone-200/50 dark:border-stone-900 font-sans"
    >
      {/* Absolute floating particles of confetti */}
      <SparkleConfetti active={confettiActive} onComplete={() => setConfettiActive(false)} />

      <div className="w-full max-w-5xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Spacious Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider bg-emerald-50 dark:bg-emerald-950/40 py-1.5 px-4 rounded-full border border-emerald-100 dark:border-emerald-900/40">
            Kuis Edukatif SampahKu
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-black dark:text-black mt-4 mb-4">
            Uji Batas Pengetahuanmu! <br />
            <span className="text-emerald-500">Petualangan Ekologi Literasi</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-200 text-sm leading-relaxed max-w-lg mx-auto">
            Yuk, kembangkan ketajaman pengetahuan melestarikan bumi. Tuntaskan kuis non-repetitif, raih daun koin bonus, dan kuasai papan klasemen!
          </p>
        </div>

        {/* Global Sound and Streak controls bar in lobby or during intro */}
        <div className="max-w-3xl mx-auto flex justify-between items-center bg-stone-50 dark:bg-stone-900 p-3 px-5 rounded-2xl border border-stone-200 dark:border-stone-800 mb-6 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-stone-600 dark:text-stone-300">Suara Kuis:</span>
            <button
              onClick={handleToggleSound}
              className={`p-2 rounded-xl transition-all flex items-center gap-1 cursor-pointer text-xs font-extrabold shadow-2xs ${
                soundOn 
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-350 border border-emerald-200 dark:border-emerald-900/50' 
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-500 border border-stone-300 dark:border-stone-700'
              }`}
            >
              {soundOn ? (
                <>
                  <Volume2 size={14} />
                  <span>ON</span>
                </>
              ) : (
                <>
                  <VolumeX size={14} />
                  <span>OFF</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-450 border border-amber-200/50 dark:border-amber-900 p-1.5 px-3.5 rounded-full select-none">
              <Flame size={14} className="fill-amber-500 text-amber-600 animate-pulse" />
              <span className="text-xs font-extrabold">{dailyStreak} Hari Streak Kuis</span>
            </div>
          </div>
        </div>

        {/* Rotation Reset Notification Banner */}
        <AnimatePresence>
          {showRotationResetNotice && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-3xl mx-auto bg-emerald-500 text-white p-4 rounded-2xl mb-6 flex items-center gap-3 border border-emerald-600 shadow-md text-xs font-bold leading-relaxed"
            >
              <Sparkles size={18} className="shrink-0 animate-spin-slow" />
              <div>
                <strong className="block font-black uppercase text-[10px] tracking-wider text-emerald-100">Rotasi Soal Di-Reset</strong>
                Sore hari, kamu luar biasa telah memainkan seluruh soal tingkat kesulitan ini! Kami menyiapkan rotasi soal dari awal kembali agar pengetahuan ekologimu terus terasah prima.
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Grid: Quiz Area & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-5xl mx-auto">
          
          {/* LEFT COLUMN: Main Quiz Board Chassis (7 cols or full on intro depending) */}
          <div className="lg:col-span-8 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden min-h-[460px] flex flex-col justify-between">
            
            {/* INTRO GAME STATE */}
            {gameState === 'intro' && (() => {
              const source = enrichQuizzes(apiQuizzes);
              const filteredQuestionsCount = source.filter(q => {
                const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
                const selDiff = selectedDifficulty ? String(selectedDifficulty).toUpperCase() : 'SEMUA';
                if (selDiff === 'SEMUA') return true;
                return qDiff === selDiff;
              }).length;

              // Unplayed questions remaining count or ratio
              const playedInThisMatch = source.filter(q => {
                const qDiff = q && q.difficulty ? String(q.difficulty).toUpperCase() : 'SEDANG';
                const selDiff = selectedDifficulty ? String(selectedDifficulty).toUpperCase() : 'SEMUA';
                const matchesDiff = selDiff === 'SEMUA' || qDiff === selDiff;
                return matchesDiff && playedIds.includes(q.id);
              }).length;

              const remainingCount = Math.max(0, filteredQuestionsCount - playedInThisMatch);

              return (
                <div className="p-6 sm:p-10 text-center flex flex-col items-center py-10 my-auto">
                  <motion.div 
                    className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl mb-5 flex items-center justify-center border border-emerald-200 dark:border-emerald-900/40 shadow-2xs"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <Brain size={32} className="stroke-[2.2]" />
                  </motion.div>

                  <h3 className="font-display font-black text-2xl text-neutral-800 dark:text-stone-100 mb-2">
                    Siap Menguji Literasimu?
                  </h3>
                  <p className="text-stone-500 dark:text-stone-300 text-xs sm:text-sm max-w-md leading-relaxed mb-6">
                    Setiap sesi bermain mengocok acak <strong className="text-stone-700 dark:text-stone-200">10 pertanyaan ekologi asli</strong>. Kamu berbekal 3 Nyawa Hati. Dapatkan +25 Poin dari jawaban tepat!
                  </p>

                  {/* Difficulty Selector Filter */}
                  <div className="w-full max-w-lg mb-6 bg-stone-50/50 dark:bg-stone-900/40 p-4 rounded-2xl border border-stone-200/60 dark:border-stone-800">
                    <span className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 tracking-wider mb-3 block text-center">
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
                          activeStyles = 'bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-900';
                        }

                        return (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => { if (soundOn) playCutePop(); setSelectedDifficulty(diff); }}
                            className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer text-center ${
                              isSelected ? `${activeStyles} scale-102 border-b-4 font-bold` : `${activeStyles} border-b-2 hover:-translate-y-0.5`
                            }`}
                          >
                            <span className="font-display font-extrabold text-[11px] uppercase leading-none">
                              {diff === 'Semua' ? '🌟 Semua' :
                               diff === 'Mudah' ? '🟢 Mudah' :
                               diff === 'Sedang' ? '🟡 Sedang' : '🔴 Sulit'}
                            </span>
                            <span className={`text-[9px] mt-1.5 font-bold ${
                              isSelected ? 'text-white/80' : 'text-stone-400 dark:text-stone-300'
                            }`}>
                              {count} Soal
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Character selection preview mascot */}
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl p-4 flex items-center gap-3 mb-6 w-full max-w-sm border border-emerald-100/80 dark:border-emerald-900/30 text-left">
                    <span className="text-3xl animate-bounce select-none">🦖</span>
                    <div>
                      <h4 className="font-display font-extrabold text-emerald-800 dark:text-emerald-400 text-xs uppercase">Sobat Mascot Pendamping</h4>
                      <p className="text-[11px] text-stone-500 dark:text-stone-300 leading-normal mt-0.5">
                        Saya BinBin akan memandu petualangan ekologi belajarmu secara interaktif harian!
                      </p>
                    </div>
                  </div>

                  {/* Rotation tracking metadata status bar */}
                  <div className="mb-6 flex items-center justify-center gap-2 text-[10px] text-stone-400 dark:text-stone-400 font-bold bg-stone-50 dark:bg-stone-950 p-2 rounded-xl border border-stone-200/50 dark:border-stone-850">
                    <span>🔁 Rotasi Soal Baru Sisa: <strong>{remainingCount} Soal</strong></span>
                    <span>•</span>
                    <span>Sudah Dimainkan: <strong>{playedInThisMatch} Soal</strong></span>
                  </div>

                  <button
                    onClick={startQuiz}
                    disabled={filteredQuestionsCount === 0}
                    className="btn-duo-primary inline-flex items-center gap-2 px-10 py-4 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-4 border-emerald-700 cursor-pointer text-center"
                  >
                    <span>Mulai Kuis</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              );
            })()}

            {/* ACTIVE PLAYING GAME STATE */}
            {gameState === 'playing' && (
              <div className="relative flex flex-col justify-between h-full flex-1">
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
                          <div className="bg-white/95 dark:bg-stone-900/95 text-stone-800 dark:text-stone-100 py-3 px-5 rounded-2xl shadow-xs dark:shadow-lg border border-stone-200 dark:border-stone-700/80 flex items-center gap-2.5 backdrop-blur-md">
                            <span className="text-base">✊</span>
                            <div>
                              <span className="block font-sans text-[8px] font-bold tracking-widest uppercase text-stone-500 dark:text-stone-300 leading-none mb-0.5">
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
                    <span className="text-[10px] sm:text-xs font-bold text-stone-500 dark:text-stone-200 font-mono tracking-widest uppercase shrink-0">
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
                  <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                    {streak > 0 && (
                      <motion.div 
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: [1, 1.12, 1], rotate: [0, 5, -5, 0] }}
                        transition={{ duration: 0.5, repeat: streak > 2 ? Infinity : 0, repeatType: "reverse" }}
                        className="flex items-center gap-1 font-display font-bold text-[10px] text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-950/60 px-2.5 py-1 rounded-xl border border-orange-100 dark:border-orange-900"
                      >
                        <span className="text-xs select-none">🔥</span>
                        <span className="hidden sm:inline">{streak} Streak</span>
                      </motion.div>
                    )}

                    <motion.div 
                      key={scorePoints}
                      initial={{ scale: 0.85 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 150 }}
                      className="flex items-center gap-1 font-display font-bold text-[11px] text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/60 px-2.5 py-1 rounded-xl border border-amber-100 dark:border-amber-900"
                    >
                      <Star size={11} fill="currentColor" />
                      <span>{scorePoints} Pts</span>
                    </motion.div>

                    <div className="flex items-center gap-0.5">
                      {[...Array(3)].map((_, i) => (
                        <motion.div
                          key={i}
                          animate={{ scale: i < lives ? 1 : 0.8, opacity: i < lives ? 1 : 0.2 }}
                        >
                          <Heart 
                            size={16} 
                            className={i < lives ? 'text-red-500 fill-red-400' : 'text-stone-400'} 
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Main Quiz Interaction Panels */}
                <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start flex-1">
                  
                  {/* Left Column: Q & options with slide movement */}
                  <div className="md:col-span-9 overflow-hidden w-full">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentQIdx}
                        initial={{ opacity: 0, x: 45 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -45 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="w-full"
                      >
                        {/* Difficulty Tag */}
                        {(() => {
                          const curDiff = currentQ && currentQ.difficulty ? currentQ.difficulty : 'Sedang';
                          return (
                            <span className={`inline-block text-[9px] font-black uppercase px-2.5 py-1 rounded-md mb-2.5 ${
                              curDiff === 'Mudah' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                              curDiff === 'Sedang' ? 'bg-amber-105 text-amber-800 dark:bg-amber-955/65 dark:text-amber-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}>
                              Tingkat {curDiff}
                            </span>
                          );
                        })()}

                        <h3 className="font-display font-black text-base sm:text-lg text-neutral-800 dark:text-stone-100 mb-5 leading-snug">
                          {currentQ ? currentQ.question : ""}
                        </h3>

                        {/* Options Stack */}
                        <div className="flex flex-col gap-2.5">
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
                                cardStyle = "opacity-45 border-stone-150 dark:border-stone-850 pointer-events-none";
                              }
                            }

                            return (
                              <motion.button
                                whileHover={isAnswerConfirmed ? {} : { scale: 1.01, x: 4 }}
                                whileTap={isAnswerConfirmed ? {} : { scale: 0.99 }}
                                animate={(isAnswerConfirmed && isCorrectAnswer) ? { scale: [1, 1.02, 1] } : {}}
                                transition={{ duration: 0.3 }}
                                key={idx}
                                onClick={() => handleOptionSelect(idx)}
                                disabled={isAnswerConfirmed}
                                className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 text-left text-xs sm:text-sm text-stone-700 dark:text-stone-200 font-medium transition-all duration-200 cursor-pointer ${cardStyle}`}
                              >
                                <div className="flex items-center gap-3">
                                  <span className={`size-6 rounded-lg text-[10px] font-black uppercase flex items-center justify-center shrink-0 border ${
                                    isSelected 
                                      ? 'bg-emerald-500 text-white border-emerald-600' 
                                      : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                                  }`}>
                                    {String.fromCharCode(65 + idx)}
                                  </span>
                                  <span className="leading-snug">{opt}</span>
                                </div>

                                {isAnswerConfirmed && isCorrectAnswer && (
                                  <CheckCircle size={16} className="text-emerald-500 shrink-0 select-none animate-pulse animate-bounce-short" />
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
                  <div className="md:col-span-3 flex flex-col items-center bg-stone-50/70 dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-4 rounded-2xl select-none text-center">
                    
                    <div className="font-display font-black text-[9px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-3">
                      Asisten virtual
                    </div>

                    <div className="relative w-16 h-18 bg-emerald-100/60 dark:bg-emerald-950/40 rounded-2xl flex flex-col items-center justify-center border border-emerald-300 dark:border-emerald-800 shadow-inner overflow-hidden mb-3">
                      {/* Shading */}
                      <div className="absolute top-0 bottom-0 left-0 w-1 bg-white/20" />
                      
                      {/* Eyes expression */}
                      <div className="flex gap-1.5 mb-1 select-none pointer-events-none">
                        {mascotMood === 'happy' && (
                          <>
                            <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300">^</span>
                            <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300">^</span>
                          </>
                        )}
                        {(mascotMood === 'thinking' || mascotMood === 'idle') && (
                          <>
                            <div className="size-1.5 rounded-full bg-stone-800 dark:bg-stone-200 animate-pulse" />
                            <div className="size-1.5 rounded-full bg-stone-800 dark:bg-stone-200 animate-pulse" />
                          </>
                        )}
                        {mascotMood === 'sad' && (
                          <>
                            <span className="text-[10px] font-black text-red-800 dark:text-red-300">;</span>
                            <span className="text-[10px] font-black text-red-800 dark:text-red-300">;</span>
                          </>
                        )}
                      </div>

                      {/* Mouth expression */}
                      <div className={`w-3 h-1.5 bg-stone-800 dark:bg-stone-300 rounded-b-full ${
                        mascotMood === 'happy' ? 'h-3 w-3 bg-rose-500 rounded-b-full border-t border-rose-800' :
                        mascotMood === 'sad' ? 'h-1.5 w-2.5 bg-stone-800 rounded-t-full rounded-b-none' : 'w-2 h-0.5'
                      }`} />

                      {/* Cheeks */}
                      <div className="absolute top-6 w-10 flex justify-between px-1">
                        <div className="size-1 rounded-full bg-red-400/40 blur-[0.2px] animate-pulse" />
                        <div className="size-1 rounded-full bg-red-400/40 blur-[0.2px] animate-pulse" />
                      </div>
                    </div>

                    <span className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300 tracking-wider bg-emerald-150 py-0.5 px-2 rounded-full block mx-auto w-max mb-1.5">
                      BINBIN
                    </span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-300 block font-medium leading-tight max-w-[100px] mx-auto">
                      {mascotMood === 'happy' ? '"Luar biasa cerdas!"' :
                       mascotMood === 'sad' ? '"Aduh, fokus lagi..."' :
                       '"Pilih jawabanmu, Sobat ekologis!"'}
                    </span>
                  </div>

                </div>

                {/* Sticky footer action button trigger */}
                <div className="p-5 bg-stone-50 dark:bg-stone-900 border-t dark:border-stone-800 flex flex-col md:flex-row items-center justify-between gap-4">
                  
                  {/* Explanation text showing after confirmation */}
                  <div className="flex-1 w-full text-left">
                    <AnimatePresence mode="wait">
                      {isAnswerConfirmed && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex gap-2.5 text-xs text-stone-500 dark:text-stone-300 leading-normal"
                        >
                          <AlertCircle className={`size-4 shrink-0 mt-0.5 ${currentQ && selectedOpt === currentQ.correctAnswer ? 'text-emerald-500' : 'text-stone-400'}`} />
                          <div>
                            <strong className="text-stone-800 dark:text-stone-250 block mb-0.5">Penjelasan Taktis:</strong>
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
                        className="btn-duo-primary w-full md:w-auto px-7 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:border-stone-300 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-md border-b-4 border-emerald-700 cursor-pointer"
                      >
                        Konfirmasi Jawaban
                      </button>
                    ) : (
                      <button
                        onClick={handleNextQuestion}
                        className="btn-duo-primary w-full md:w-auto px-7 py-3 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-md border-b-4 border-stone-850 cursor-pointer flex items-center justify-center gap-1.5"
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
              <div className="p-6 sm:p-10 text-center flex flex-col items-center py-12 my-auto">
                <div className="p-4 bg-yellow-105 dark:bg-amber-955/35 text-yellow-600 dark:text-amber-450 rounded-full mb-5 relative shadow-2xs">
                  <Trophy size={42} className="animate-bounce" />
                  <Star size={14} fill="currentColor" className="absolute top-1 right-1 text-amber-500" />
                </div>

                <h3 className="font-display font-black text-2xl text-neutral-800 dark:text-stone-100 mb-2">
                  Selamat, Misi Selesai! 🎉
                </h3>
                <p className="text-stone-500 dark:text-stone-250 text-xs sm:text-sm max-w-md leading-relaxed mb-6">
                  Luar biasa! Kamu melintasi seluruh panggung kuesioner dengan sisa energi hidup <strong className="text-emerald-700 dark:text-emerald-400">{lives} Jantung Nyawa</strong>.
                </p>

                {/* Points calculation details */}
                <div className="grid grid-cols-2 gap-4 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/40 w-full max-w-sm mb-6 text-left shadow-2xs">
                  <div className="flex flex-col">
                    <span className="text-[9px] uppercase font-bold text-stone-600 dark:text-stone-300 tracking-wider">Benar Terakumulasi</span>
                    <span className="text-base font-black text-stone-800 dark:text-stone-100">{scorePoints} Daun</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] uppercase font-bold text-stone-600 dark:text-stone-300 tracking-wider">Bonus Kelulusan Hati</span>
                    <span className="text-base font-black text-stone-800 dark:text-stone-100">+{lives * 10} Daun</span>
                  </div>
                  <div className="col-span-2 pt-3 border-t border-dashed border-stone-200 dark:border-stone-800 mt-2.5 flex justify-between items-center bg-transparent">
                    <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-400">TOTAL DIKLAIM:</span>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-display">+{scorePoints + (lives * 10)} Daun</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <button
                    onClick={startQuiz}
                    className="btn-duo-primary inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-4 border-stone-850 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Petualang Lagi</span>
                  </button>
                  <button
                    onClick={returnToLobby}
                    className="inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 font-extrabold text-xs uppercase tracking-wider rounded-2xl border border-stone-200 dark:border-stone-700 cursor-pointer transition-all hover:-translate-y-0.5"
                  >
                    <span>Pilih Kesulitan</span>
                  </button>
                </div>
              </div>
            )}

            {/* FAILED GAME STATE (SURVIVAL NYAWA HABIS) */}
            {gameState === 'failed' && (
              <div className="p-6 sm:p-10 text-center flex flex-col items-center py-12 my-auto">
                <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-red-500 rounded-3xl mb-5 flex items-center justify-center border border-rose-200 dark:border-rose-900/40 shadow-2xs">
                  <XCircle size={32} className="stroke-[2.2]" />
                </div>

                <h3 className="font-display font-black text-2xl text-neutral-800 dark:text-stone-100 mb-2">
                  Sayang Sekali, Nyawa Habis!
                </h3>
                <p className="text-stone-500 dark:text-stone-250 text-xs sm:text-sm max-w-md leading-relaxed mb-6">
                  Seluruh denyut jantung hatimu telah habis akibat respon kurang tepat, namun semangat ekologimu tak boleh terputus!
                </p>

                {/* Motivating box */}
                <div className="bg-amber-50 dark:bg-amber-950/25 rounded-2xl p-4 border border-amber-100 dark:border-amber-900/40 mb-6 text-left max-w-md flex gap-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                  <AlertCircle className="size-4.5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong>Ayo Pelajari Kembali!</strong> Baca lemari artikel edukasi ekologi kami untuk memperdalam ingatanmu tentang kiat daur ulang cerdas.
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <button
                    onClick={startQuiz}
                    className="btn-duo-primary inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-4 border-emerald-700 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Coba Ulangi</span>
                  </button>
                  <button
                    onClick={returnToLobby}
                    className="inline-flex items-center justify-center gap-1.5 px-8 py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 font-extrabold text-xs uppercase tracking-wider rounded-2xl border border-stone-200 dark:border-stone-700 cursor-pointer transition-all hover:-translate-y-0.5"
                  >
                    <span>Lobby Utama</span>
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: Modern XP Leaderboard Panel */}
          <div className="lg:col-span-4 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Users size={16} className="text-emerald-500 shrink-0" />
              <h3 className="font-display font-black text-sm uppercase tracking-wide text-neutral-800 dark:text-stone-100">
                Papan Klasemen XP
              </h3>
            </div>
            
            <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-normal mb-4">
              Puncak singgasana pahlawan hijau diraih oleh Sobat yang gigih mendaur ulang dan berlatih kuis.
            </p>

            <div className="flex flex-col gap-2">
              {ecoLeaderboard.map((item) => {
                let medal = "";
                let bgStyle = "bg-stone-50 dark:bg-stone-950 border-stone-200 dark:border-stone-850 hover:scale-101";
                
                if (item.rank === 1) {
                  medal = "👑";
                  bgStyle = "bg-amber-500/10 border-amber-500/20";
                } else if (item.rank === 2) {
                  medal = "🥈";
                } else if (item.rank === 3) {
                  medal = "🥉";
                }

                if (item.isUser) {
                  bgStyle = "bg-emerald-500/10 border-emerald-500/30 font-semibold ring-1 ring-emerald-500/20";
                }

                return (
                  <div 
                    key={item.rank}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-300 ${bgStyle}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 font-mono text-center text-xs font-black text-stone-500 dark:text-stone-400 shrink-0">
                        {medal || item.rank}
                      </span>
                      <span className="text-lg select-none shrink-0 leading-none">{item.avatar}</span>
                      <div className="text-left">
                        <span className="block text-xs font-extrabold text-stone-800 dark:text-stone-100 truncate max-w-[110px]">
                          {item.name}
                        </span>
                        <span className="block text-[9px] uppercase font-black text-stone-400 dark:text-stone-500 tracking-wider">
                          {item.badge}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right shrink-0">
                      <span className="block font-display font-black text-xs text-stone-700 dark:text-stone-250">
                        {item.points} Pts
                      </span>
                      <span className="block text-[8px] font-bold text-emerald-600 dark:text-emerald-400">
                        Level {item.level}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-dashed border-stone-200 dark:border-stone-800 flex justify-between items-center text-[11px] font-bold text-stone-400">
              <span>Misi Aktif Hari Ini:</span>
              <span className="text-emerald-600 dark:text-emerald-450 uppercase">Tersedia (+100 XP)</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
