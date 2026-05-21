/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ChevronRight, Volume2, LogIn, Mail, Lock, User, ShieldCheck, ArrowLeft, RefreshCw } from 'lucide-react';
import { playCutePop, playSuccessChirp, playFailureBuzzer } from '../lib/audioService';
import { registerUser, loginUser, UserSession } from '../services/apiService';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import UserAvatar from './UserAvatar';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface IntroSplashProps {
  authToken: string | null;
  currentUser: UserSession | null;
  onAuthSuccess: (token: string, user: UserSession) => void;
  onComplete: () => void;
}

export default function IntroSplash({ authToken, currentUser, onAuthSuccess, onComplete }: IntroSplashProps) {
  // Splash phases: 'loading' | 'ready' | 'auth'
  const [phase, setPhase] = useState<'loading' | 'ready' | 'auth'>('loading');
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Menginisialisasi ekosistem...');
  const [hasStarted, setHasStarted] = useState(false);

  // Authenticating Sub-States
  const [authMode, setAuthMode] = useState<'options' | 'login' | 'register'>('options');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('🦊');
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const avatars = ['🦊', '🐯', '🐼', '🐨', '🐸', '🦁', '🦉', '🐳'];

  // Loading phase simulated progress trigger
  useEffect(() => {
    if (phase !== 'loading') return;

    let currentVal = 0;
    // Faster simulation if user is already authenticated
    const stepInterval = currentUser ? 40 : 60;
    
    const interval = setInterval(() => {
      // More aggressive jumps
      const jump = Math.floor(Math.random() * 20) + 12;
      currentVal += jump;

      if (currentVal >= 33 && currentVal < 66) {
        setLoadingText('Memuat modul AI scanner...');
      } else if (currentVal >= 66 && currentVal < 90) {
        setLoadingText('Sinkronisasi data awan...');
      } else if (currentVal >= 90) {
        setLoadingText('Menyiapkan dashboard...');
      }

      if (currentVal >= 100) {
        currentVal = 100;
        setProgress(100);
        clearInterval(interval);
        
        setTimeout(() => {
          playCutePop();
          setPhase('ready');
        }, 300);
      } else {
        setProgress(currentVal);
      }
    }, stepInterval);

    return () => clearInterval(interval);
  }, [phase, currentUser]);

  const handleStartLogic = () => {
    playCutePop();
    if (currentUser) {
      // If already logged in, bypass auth menu
      setHasStarted(true);
      setTimeout(() => {
        onComplete();
      }, 600);
    } else {
      setPhase('auth');
      setAuthMode('options');
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAlertMsg(null);
    playCutePop();

    try {
      if (authMode === 'login') {
        const data = await loginUser({ email, password });
        playSuccessChirp();
        setAlertMsg({ type: 'success', text: data.message || "Selamat datang kembali!" });
        
        setTimeout(() => {
          onAuthSuccess(data.token, data.user);
          setHasStarted(true);
          setTimeout(() => {
            onComplete();
          }, 600);
        }, 1200);
      } else if (authMode === 'register') {
        const data = await registerUser({ username, email, password, avatar });
        playSuccessChirp();
        setAlertMsg({ type: 'success', text: data.message || "Pendaftaran berhasil, selamat petualangan!" });
        
        setTimeout(() => {
          onAuthSuccess(data.token, data.user);
          setHasStarted(true);
          setTimeout(() => {
            onComplete();
          }, 600);
        }, 1200);
      }
    } catch (err: any) {
      playFailureBuzzer();
      setAlertMsg({ type: 'error', text: err.message || "Gagal memproses otentikasi" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      // Validate origin to ensure it matches our app's or dev origins
      if (!event.origin.endsWith('.run.app') && !event.origin.includes('localhost')) return;
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const { token, user } = event.data;
        playSuccessChirp();
        setAlertMsg({ type: 'success', text: "Masuk via Google sukses!" });
        
        setTimeout(() => {
          onAuthSuccess(token, user);
          setHasStarted(true);
          setTimeout(() => {
            onComplete();
          }, 600);
        }, 800);
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [onAuthSuccess, onComplete]);

  const handleGoogleLogin = async () => {
    playCutePop();
    setLoading(true);
    setAlertMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
      let userData: UserSession;
      
      if (!userDoc.exists()) {
        userData = {
          id: firebaseUser.uid,
          username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "Sobat Hijau",
          email: firebaseUser.email || "",
          avatar: firebaseUser.photoURL || "🦊",
          xp: 0,
          level: 1,
          streak: 0,
          createdAt: new Date().toISOString(),
          savedArticles: "[]"
        };
        await setDoc(doc(db, "users", firebaseUser.uid), userData);
      } else {
        userData = userDoc.data() as UserSession;
      }
      
      const token = await firebaseUser.getIdToken();
      playSuccessChirp();
      setAlertMsg({ type: 'success', text: "Masuk via Google sukses!" });
      
      setTimeout(() => {
        onAuthSuccess(token, userData);
        setHasStarted(true);
        setTimeout(() => {
          onComplete();
        }, 600);
      }, 1000);
    } catch (err: any) {
      console.error("Google Login Error:", err);
      setAlertMsg({ type: 'error', text: err.message || "Gagal login via Google" });
    } finally {
      setLoading(false);
    }
  };

  const skipAuthAsGuest = () => {
    playCutePop();
    setHasStarted(true);
    setTimeout(() => {
      onComplete(); // Skip directly as guest session
    }, 700);
  };

  return (
    <AnimatePresence>
      {!hasStarted && (
        <motion.div
          id="intro-splash-screen"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.08, filter: "blur(12px)" }}
          transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
          className="fixed inset-0 z-[100] bg-stone-50 dark:bg-stone-950 flex flex-col justify-between overflow-hidden select-none"
        >
          {/* Layered Animated Ambient Background Circles & Floating Leaves */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            <motion.div
              animate={{
                x: [0, 50, -50, 0],
                y: [0, -60, 50, 0],
                rotate: [0, 180, 360],
              }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-32 -left-32 w-104 h-104 bg-emerald-100/40 dark:bg-emerald-950/15 rounded-full blur-3xl"
            />
            <motion.div
              animate={{
                x: [0, -40, 40, 0],
                y: [0, 70, -40, 0],
              }}
              transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-32 -right-32 w-104 h-104 bg-green-100/40 dark:bg-green-950/15 rounded-full blur-3xl"
            />

            {/* Drifting Leaf Particles */}
            {[...Array(6)].map((_, idx) => (
              <motion.div
                key={idx}
                initial={{ 
                  y: "110vh", 
                  x: `${15 + idx * 15}vw`, 
                  scale: 0.6 + Math.random() * 0.6,
                  opacity: 0,
                  rotate: Math.random() * 360 
                }}
                animate={{ 
                  y: "-15vh",
                  x: [`${15 + idx * 15}vw`, `${15 + idx * 15 + (Math.random() * 10 - 5)}vw`],
                  opacity: [0, 0.5, 0.5, 0],
                  rotate: [0, 360 * (idx % 2 === 0 ? 1 : -1)]
                }}
                transition={{ 
                  duration: 8 + Math.random() * 6, 
                  repeat: Infinity, 
                  ease: "linear",
                  delay: idx * 1.2
                }}
                className="absolute text-xl select-none"
              >
                {idx % 3 === 0 ? '🍃' : idx % 3 === 1 ? '🌿' : '🌱'}
              </motion.div>
            ))}
          </div>

          {/* Top Bar Navigation Details */}
          <div className="safe-top p-6 flex justify-between items-center z-10 w-full max-w-lg mx-auto">
            <div className="flex items-center gap-2">
              <span className="text-xl animate-bounce" style={{ animationDuration: '2.5s' }}>🎒</span>
              <span className="font-display font-extrabold text-stone-800 dark:text-stone-100 tracking-tight text-lg">
                Sampah<span className="text-emerald-500">Ku</span>
              </span>
            </div>
            {phase === 'auth' ? (
              <button
                onClick={() => { playCutePop(); setPhase('ready'); }}
                className="text-xs font-black px-3.5 py-1.5 rounded-xl border border-stone-200/50 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-900/60 text-stone-600 dark:text-stone-400 hover:text-emerald-500 transition-all flex items-center gap-1 cursor-pointer pointer-events-auto"
              >
                <ArrowLeft size={12} />
                <span>Kembali</span>
              </button>
            ) : (
              <button
                onClick={skipAuthAsGuest}
                className="text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-stone-200/50 dark:bg-stone-800/65 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-800 hover:text-emerald-500 transition-all cursor-pointer pointer-events-auto"
              >
                Lewati
              </button>
            )}
          </div>

          {/* Core Adaptive Main Viewport Container */}
          <div className="flex-1 flex flex-col justify-center items-center px-6 text-center max-w-md mx-auto z-10 relative w-full">
            
            <AnimatePresence mode="wait">
              {phase === 'loading' && (
                <motion.div
                  key="loading-screen"
                  initial={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95, y: -20 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center justify-center w-full"
                >
                  {/* Mascot Glowing Pulse Ring */}
                  <div className="relative mb-8">
                    <motion.div
                      animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.4, 0.7, 0.4],
                      }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 bg-emerald-400/20 rounded-full blur-2xl -m-6"
                    />
                    {/* Character Leaf Mascot */}
                    <svg className="w-32 h-32 drop-shadow-[0_12px_24px_rgba(16,185,129,0.35)] animate-bounce" viewBox="0 0 512 512" style={{ animationDuration: '3s' }}>
                      <defs>
                        <linearGradient id="bodyGradSplash" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#10B981" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                      <path d="M 256 50 C 350 50, 420 120, 420 220 C 420 320, 340 380, 256 380 C 172 380, 92 320, 92 220 C 92 120, 162 50, 256 50 Z" fill="url(#bodyGradSplash)" />
                      <path d="M 256 50 C 256 180, 200 290, 140 260" fill="none" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" opacity="0.3" />
                      <circle cx="206" cy="200" r="16" fill="#022c22" />
                      <circle cx="306" cy="200" r="16" fill="#022c22" />
                      <circle cx="212" cy="194" r="5" fill="#FFFFFF" />
                      <circle cx="312" cy="194" r="5" fill="#FFFFFF" />
                      <circle cx="170" cy="225" r="12" fill="#F43F5E" opacity="0.4" />
                      <circle cx="342" cy="225" r="12" fill="#F43F5E" opacity="0.4" />
                      <path d="M 231 235 Q 256 260, 281 235" fill="none" stroke="#022c22" strokeWidth="10" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* Logo Title and Slogan */}
                  <h1 className="font-display font-extrabold text-3xl text-stone-800 dark:text-stone-100 tracking-tight leading-tight mb-2">
                    Sampah<span className="text-emerald-500">Ku</span>
                  </h1>
                  <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-10">AI Smart Recycling ecosystem</p>

                  {/* Bar Loading Line Container */}
                  <div className="w-64">
                    <div className="h-2 w-full bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden border border-stone-200/40 relative">
                      <motion.div
                        className="h-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-green-500 rounded-full"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    
                    <div className="flex justify-between items-center mt-3 text-[10px] font-black uppercase text-stone-400 dark:text-stone-500 tracking-wider">
                      <span>{loadingText}</span>
                      <span className="font-mono tabular-nums text-emerald-500">{progress}%</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {phase === 'ready' && (
                <motion.div
                  key="ready-screen"
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.05, y: -20 }}
                  transition={{ type: "spring", stiffness: 100, damping: 15 }}
                  className="flex flex-col items-center justify-center w-full"
                >
                  <div className="relative mb-8 flex justify-center items-center">
                    <motion.div
                      animate={{
                        scale: [1, 1.15, 1],
                        opacity: [0.5, 0.8, 0.5],
                        rotate: [0, 360],
                      }}
                      transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                      className="absolute w-52 h-52 bg-gradient-to-tr from-emerald-100 to-green-100 dark:from-emerald-950/20 dark:to-green-950/20 rounded-full blur-2xl z-0"
                    />
                    
                    {/* Welcome Mascot character */}
                    <svg className="w-36 h-36 drop-shadow-[0_12px_24px_rgba(16,185,129,0.3)] relative z-10 animate-bounce" viewBox="0 0 512 512" style={{ animationDuration: '3.6s' }}>
                      <defs>
                        <linearGradient id="bodyGradSplash2" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#10B981" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                      <path d="M 256 50 C 350 50, 420 120, 420 220 C 420 320, 340 380, 256 380 C 172 380, 92 320, 92 220 C 92 120, 162 50, 256 50 Z" fill="url(#bodyGradSplash2)" />
                      {/* Wearing Cool Graduation Spectacles or Sparkle Overlay */}
                      <circle cx="206" cy="200" r="16" fill="#022c22" />
                      <circle cx="306" cy="200" r="16" fill="#022c22" />
                      <circle cx="212" cy="194" r="5" fill="#FFFFFF" />
                      <circle cx="312" cy="194" r="5" fill="#FFFFFF" />
                      <path d="M 230 236 Q 256 265, 282 236" fill="none" stroke="#022c22" strokeWidth="11" strokeLinecap="round" />
                    </svg>
                  </div>

                  <h2 className="font-display font-extrabold text-2xl md:text-3xl text-stone-800 dark:text-stone-100 tracking-tight leading-snug">
                    Selamat Datang 🌱
                  </h2>
                  <p className="text-sm text-stone-500 dark:text-stone-400 mt-2.5 max-w-xs leading-relaxed">
                    Pengalaman edukasi milenial mengelola sampah dan meraih peringkat utama bersama AI Scanner pintar!
                  </p>

                  {/* Pulsing Start Button Center trigger */}
                  <div className="relative mt-12 w-full px-4">
                    <motion.div
                      animate={{
                        scale: [1, 1.05, 1],
                        opacity: [0.6, 0.3, 0.6],
                      }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 bg-emerald-500/20 filter blur-xl rounded-2xl"
                    />
                    
                    <button
                      onClick={handleStartLogic}
                      className="w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-2 group transition-all duration-300 shadow-[0_8px_32px_rgba(16,185,129,0.35)] relative overflow-hidden cursor-pointer active:scale-95 text-sm"
                    >
                      <Sparkles size={16} className="text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
                      <span>MULAI PETUALANGAN 🌱</span>
                      <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                    
                    <p className="text-[10px] uppercase font-black tracking-widest text-stone-400 dark:text-stone-500 mt-4 leading-none">
                      Ketuk untuk masuk ke dashboard
                    </p>
                  </div>
                </motion.div>
              )}

              {phase === 'auth' && (
                <motion.div
                  key="auth-screen"
                  initial={{ opacity: 0, scale: 0.9, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 30 }}
                  transition={{ type: "spring", stiffness: 120, damping: 15 }}
                  className="w-full"
                >
                  {/* Glassmorphism Auth Card layout */}
                  <div className="bg-white/85 dark:bg-stone-900/85 backdrop-blur-xl border border-stone-300 dark:border-stone-800 rounded-3xl p-6 shadow-2xl text-left select-none relative overflow-hidden">
                    
                    <div className="flex items-center gap-2.5 mb-5 border-b border-stone-200/50 dark:border-stone-800 pb-3">
                      <LogIn className="text-emerald-500 size-4.5" />
                      <span className="text-[10px] font-black text-stone-600 dark:text-stone-300 uppercase tracking-widest leading-none">
                        {authMode === 'options' ? 'Pilih Metode Masuk' : authMode === 'login' ? 'Masuk Dengan Surel' : 'Daftar Akun Baru'}
                      </span>
                    </div>

                    {alertMsg && (
                      <div className={`p-3.5 rounded-2xl mb-4 text-xs font-medium leading-relaxed flex gap-2.5 border ${
                        alertMsg.type === 'success' 
                          ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/20 dark:border-green-900/40 dark:text-green-300' 
                          : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-900/40 dark:text-rose-300'
                      }`}>
                        <ShieldCheck size={16} className={`shrink-0 ${alertMsg.type === 'success' ? 'text-green-500' : 'text-rose-500'}`} />
                        <span>{alertMsg.text}</span>
                      </div>
                    )}

                    <AnimatePresence mode="wait">
                      {authMode === 'options' && (
                        <motion.div
                          key="auth-options"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          className="flex flex-col gap-3"
                        >
                          {/* Option to proceed with already active session manually */}
                          {currentUser && (
                            <button
                              type="button"
                              onClick={() => {
                                playSuccessChirp();
                                setHasStarted(true);
                                setTimeout(() => {
                                  onComplete();
                                }, 600);
                              }}
                              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-black py-3.5 px-4 rounded-2xl flex items-center justify-between transition active:scale-98 cursor-pointer text-xs shadow-md border-b-4 border-emerald-700 font-display"
                            >
                              <div className="flex items-center gap-2">
                                <UserAvatar avatar={currentUser.avatar} size="xs" className="bg-white/20 p-1 rounded-lg" />
                                <span>Lanjutkan sebagai {currentUser.username}</span>
                              </div>
                              <ChevronRight size={14} className="animate-pulse" />
                            </button>
                          )}

                          {/* Social Google Login Button */}
                          <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            className="w-full bg-white dark:bg-stone-900 border-2 border-stone-200 dark:border-stone-800 hover:border-emerald-500 text-stone-700 dark:text-stone-200 font-extrabold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2.5 transition active:scale-98 cursor-pointer text-xs shadow-3xs"
                          >
                             <div className="size-5 flex items-center justify-center">
                                <svg className="size-4.5" viewBox="0 0 24 24">
                                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.58a5.63 5.63 0 0 1-2.44 3.7v3.08h3.94c2.31-2.13 3.66-5.27 3.66-8.63z" />
                                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.93-3.08c-1.12.75-2.54 1.19-4 1.19-3.08 0-5.69-2.08-6.62-4.88H1.36v3.18A12 12 0 0 0 12 24z" />
                                  <path fill="#FBBC05" d="M5.38 14.32a7.16 7.16 0 0 1 0-2.64V8.5H1.36a12 12 0 0 0 0 7l4.02-3.18z" />
                                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.36 8.5l4.02 3.18c.93-2.8 3.54-4.93 6.62-4.93z" />
                                </svg>
                             </div>
                             <span>Lanjut dengan Google</span>
                          </button>

                          {/* Email LogIn option */}
                          <button
                            onClick={() => { playCutePop(); setAuthMode('login'); }}
                            disabled={loading}
                            className="w-full bg-linear-to-r from-emerald-500 to-green-500 hover:brightness-105 hover:shadow-[0_4px_12px_rgba(16,185,129,0.2)] text-white font-extrabold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer text-xs"
                          >
                            <Mail size={15} />
                            <span>Masuk dengan Email</span>
                          </button>

                          {/* Register option */}
                          <button
                            onClick={() => { playCutePop(); setAuthMode('register'); }}
                            disabled={loading}
                            className="w-full bg-white dark:bg-stone-900 border-2 border-dashed border-stone-300 hover:border-emerald-500 text-stone-600 dark:text-stone-350 font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer text-xs"
                          >
                            <User size={15} />
                            <span>Daftar Akun Baru</span>
                          </button>

                          {/* Guest option */}
                          <div className="relative flex py-1.5 items-center">
                            <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
                            <span className="flex-shrink mx-3 text-[10px] font-black uppercase text-stone-400 tracking-widest">Atau</span>
                            <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
                          </div>

                          <button
                            onClick={skipAuthAsGuest}
                            className="w-full bg-stone-200/40 dark:bg-stone-800/40 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 text-stone-600 dark:text-stone-400 font-black py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer text-xs"
                          >
                            <span>Lanjutkan sebagai Tamu 🌱</span>
                          </button>
                        </motion.div>
                      )}

                      {(authMode === 'login' || authMode === 'register') && (
                        <motion.form
                          key="auth-form"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          onSubmit={handleAuthSubmit}
                          className="flex flex-col gap-3.5"
                        >
                          {authMode === 'register' && (
                            <div>
                              <label className="text-[9px] font-black uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1 block">Nama Panggung (Username)</label>
                              <div className="relative">
                                <User className="absolute left-3.5 top-3 text-stone-500 dark:text-stone-400 size-4" />
                                <input
                                  type="text"
                                  required
                                  disabled={loading}
                                  placeholder="Masukkan nama Anda"
                                  value={username}
                                  onChange={(e) => setUsername(e.target.value)}
                                  className="w-full bg-stone-100/50 dark:bg-stone-950/40 pl-10 p-3 border-2 border-stone-200/80 dark:border-stone-800 rounded-xl text-xs font-semibold focus:border-emerald-500 focus:outline-none text-stone-900 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600"
                                />
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="text-[9px] font-black uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1 block">Alamat Surel (Email)</label>
                            <div className="relative">
                              <Mail className="absolute left-3.5 top-3 text-stone-500 dark:text-stone-400 size-4" />
                              <input
                                type="email"
                                required
                                disabled={loading}
                                placeholder="nama@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-stone-100/50 dark:bg-stone-950/40 pl-10 p-3 border-2 border-stone-200/80 dark:border-stone-800 rounded-xl text-xs font-semibold focus:border-emerald-500 focus:outline-none text-stone-900 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[9px] font-black uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1 block">Kata Sandi</label>
                            <div className="relative">
                              <Lock className="absolute left-3.5 top-3 text-stone-500 dark:text-stone-400 size-4" />
                              <input
                                type="password"
                                required
                                disabled={loading}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-stone-100/50 dark:bg-stone-950/40 pl-10 p-3 border-2 border-stone-200/80 dark:border-stone-800 rounded-xl text-xs font-semibold focus:border-emerald-500 focus:outline-none text-stone-900 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600"
                              />
                            </div>
                          </div>

                          {authMode === 'register' && (
                            <div>
                              <label className="text-[9px] font-black uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5 block">Pilih Avatar Karakter</label>
                              <div className="grid grid-cols-8 gap-1.5 bg-stone-100/40 dark:bg-stone-950/40 p-2 rounded-xl border border-stone-300/50 dark:border-stone-800/60">
                                {avatars.map((av) => (
                                  <button
                                    key={av}
                                    type="button"
                                    onClick={() => { playCutePop(); setAvatar(av); }}
                                    className={`size-8 rounded-lg text-sm flex items-center justify-center transition border ${
                                      avatar === av 
                                        ? 'bg-emerald-100 border-emerald-500 text-white scale-110 shadow-xs' 
                                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-300'
                                    }`}
                                  >
                                    {av}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex gap-2.5 mt-2">
                            <button
                              type="button"
                              onClick={() => { playCutePop(); setAuthMode('options'); }}
                              className="flex-1 border bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 hover:bg-stone-50 text-stone-600 dark:text-stone-400 font-bold py-3 px-3 rounded-xl block transition active:scale-98 cursor-pointer text-xs"
                            >
                              Kembali
                            </button>
                            <button
                              type="submit"
                              disabled={loading}
                              className="flex-1 bg-gradient-to-r from-emerald-500 to-green-500 hover:brightness-105 text-white font-extrabold py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-98 cursor-pointer text-xs"
                            >
                              {loading ? (
                                <RefreshCw size={14} className="animate-spin" />
                              ) : (
                                <>
                                  <span>{authMode === 'login' ? 'Masuk' : 'Daftar'}</span>
                                  <ChevronRight size={14} />
                                </>
                              )}
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Persistent Immersive Footer Info */}
          <div className="p-6 safe-bottom flex flex-col items-center gap-4 z-10 w-full max-w-lg mx-auto">
            <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest font-black text-stone-400 dark:text-stone-600 select-none">
              <Volume2 size={11} className="text-emerald-500" />
              <span>Gunakan audio untuk pengalaman maksimal</span>
            </div>
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
}
