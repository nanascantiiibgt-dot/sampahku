/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, Sparkles, X, ChevronRight, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { registerUser, loginUser, forgotPasswordUser, UserSession } from '../services/apiService';
import { playCutePop, playSuccessChirp, playFailureBuzzer } from '../lib/audioService';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: UserSession) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [avatar, setAvatar] = useState('🦊');
  const [loading, setLoading] = useState(false);
  
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password matching logic
  const passwordsMatch = mode === 'login' ? true : password === confirmPassword && password !== '';
  const showMatchFeedback = (mode === 'register' || mode === 'forgot') && confirmPassword !== '';

  // Password strength logic
  const getPasswordStrength = (pass: string) => {
    if (pass.length === 0) return { score: 0, label: '', color: 'bg-stone-200' };
    if (pass.length < 5) return { score: 1, label: 'Sangat Lemah', color: 'bg-rose-500' };
    
    let score = 2;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    
    if (score <= 2) return { score: 2, label: 'Lemah', color: 'bg-orange-500' };
    if (score === 3) return { score: 3, label: 'Cukup', color: 'bg-yellow-500' };
    if (score === 4) return { score: 4, label: 'Kuat', color: 'bg-emerald-500' };
    return { score: 5, label: 'Sangat Kuat', color: 'bg-blue-500' };
  };

  const strength = getPasswordStrength(password);

  useEffect(() => {
    setConfirmPassword('');
    setAlertMsg(null);
  }, [mode]);

  const showAlert = (type: 'success' | 'error', text: string) => {
    if (type === 'error') playFailureBuzzer();
    else playSuccessChirp();
    setAlertMsg({ type, text });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playCutePop();

    // Validasi sederhana form login dan register
    if (mode === 'login') {
      if (!email.trim()) {
        showAlert('error', 'Masukkan alamat email Anda.');
        return;
      }
      if (!password.trim()) {
        showAlert('error', 'Masukkan kata sandi Anda.');
        return;
      }
    } else if (mode === 'register') {
      if (!username.trim()) {
        showAlert('error', 'Masukkan nama panggung (username) Anda.');
        return;
      }
      if (!email.trim()) {
        showAlert('error', 'Masukkan alamat email untuk mendaftar.');
        return;
      }
      if (!password.trim()) {
        showAlert('error', 'Kata sandi tidak boleh kosong.');
        return;
      }
      if (password.length < 5) {
        showAlert('error', 'Kata sandi minimal harus 5 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        showAlert('error', 'Kata sandi tidak cocok.');
        return;
      }
      if (strength.score < 2) {
        showAlert('error', 'Kata sandi Anda terlalu lemah. Minimal 5 karakter.');
        return;
      }
    } else if (mode === 'forgot') {
      if (!email.trim()) {
        showAlert('error', 'Masukkan alamat email Anda.');
        return;
      }
      if (!password.trim()) {
        showAlert('error', 'Masukkan kata sandi baru Anda.');
        return;
      }
      if (password.length < 4) {
        showAlert('error', 'Kata sandi baru minimal harus 4 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        showAlert('error', 'Konfirmasi kata sandi tidak cocok.');
        return;
      }
    }

    setLoading(true);
    setAlertMsg(null);

    try {
      if (mode === 'login') {
        const data = await loginUser({ email, password });
        showAlert('success', data.message || "Login berhasil!");
        setTimeout(() => {
          onAuthSuccess(data.token, data.user);
          onClose();
        }, 1200);
      } else if (mode === 'register') {
        const data = await registerUser({ username, email, password, avatar });
        showAlert('success', data.message || "Pendaftaran sukses!");
        setTimeout(() => {
          onAuthSuccess(data.token, data.user);
          onClose();
        }, 1200);
      } else {
        const data = await forgotPasswordUser({ email, newPassword: password });
        showAlert('success', data.message || "Kata sandi diatur ulang!");
        setTimeout(() => {
          setMode('login');
        }, 1500);
      }
    } catch (err: any) {
      showAlert('error', err.message || "Gagal memproses otentikasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (!event.origin.endsWith('.run.app') && !event.origin.includes('localhost')) return;
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const { token, user } = event.data;
        playSuccessChirp();
        showAlert('success', "Masuk via Google sukses!");
        
        setTimeout(() => {
          onAuthSuccess(token, user);
          onClose();
        }, 1000);
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [onAuthSuccess, onClose]);

  const handleGoogleLogin = async () => {
    playCutePop();
    setLoading(true);
    setAlertMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      
      // Check if user already has a doc in Firestore
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
      let userData: UserSession;
      
      if (!userDoc.exists()) {
        // Create new user profile if first time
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
      showAlert('success', "Masuk via Google sukses!");
      
      setTimeout(() => {
        onAuthSuccess(token, userData);
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error("Google Login Error:", err);
      showAlert('error', err.message || "Gagal login via Google");
    } finally {
      setLoading(false);
    }
  };

  const avatars = ['🦊', '🐯', '🐼', '🐨', '🐸', '🦁', '🦉', '🐳'];

  if (!isOpen) return null;

  return (
    <div id="auth-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-stone-900/60 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Sheet panel */}
      <motion.div
        className="bg-white dark:bg-stone-900 rounded-3xl w-full max-w-md relative overflow-hidden flex flex-col z-10 border border-stone-250 dark:border-stone-800 shadow-2xl transition-colors duration-250"
        initial={{ y: 50, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 50, opacity: 0, scale: 0.95 }}
      >
        {/* Header */}
        <div className="p-6 border-b border-stone-150 dark:border-stone-800 flex items-center justify-between bg-stone-50 dark:bg-stone-950 select-none transition-colors duration-250">
          <div className="flex items-center gap-2">
            <Sparkles className="text-emerald-500 size-5" />
            <span className="text-xs font-black text-stone-600 dark:text-stone-300 uppercase tracking-widest leading-none">
              {mode === 'login' ? 'MASUK KE SAMPAHKU' : mode === 'register' ? 'PILIH AKUN BARU' : 'PULIHKAN SANDI'}
            </span>
          </div>
          <button
            onClick={() => { playCutePop(); onClose(); }}
            className="p-1 px-2.5 rounded-lg bg-stone-200/60 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 dark:text-stone-300 hover:text-stone-700 dark:hover:text-stone-200 transition-colors duration-200"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 flex-1 select-none overflow-y-auto max-h-[70vh] bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-200 transition-colors duration-250">
          {alertMsg && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`p-4 rounded-2xl mb-6 flex gap-3 text-xs leading-normal font-sans border transition-colors duration-200 ${
                alertMsg.type === 'success' 
                  ? 'bg-green-50 dark:bg-green-50 text-green-800 dark:text-green-800 border-green-200 dark:border-green-200' 
                  : 'bg-rose-50 dark:bg-rose-50 text-rose-800 dark:text-rose-800 border-rose-200 dark:border-rose-200'
              }`}
            >
              {alertMsg.type === 'success' ? (
                <CheckCircle className="size-5 text-green-500 shrink-0" />
              ) : (
                <AlertCircle className="size-5 text-rose-500 shrink-0" />
              )}
              <span>{alertMsg.text}</span>
            </motion.div>
          )}

          <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4 font-sans">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-1.5 block">
                    Nama Panggung (Username)
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 text-stone-500 dark:text-stone-300 size-4" />
                    <input
                      type="text"
                      required
                      placeholder="Masukkan nama panggung"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-stone-50 dark:bg-stone-800 pl-11 p-3.5 border-2 border-stone-200 dark:border-stone-700 hover:border-emerald-300 focus:border-emerald-500 focus:outline-none rounded-2xl text-xs font-semibold text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-1.5 block">
                    Pilih Avatar Karakter
                  </label>
                  <div className="grid grid-cols-8 gap-2 bg-stone-50 dark:bg-stone-800 p-2.5 rounded-2xl border dark:border-stone-700">
                    {avatars.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => { playCutePop(); setAvatar(av); }}
                        className={`size-9 rounded-xl text-lg flex items-center justify-center transition border ${
                          avatar === av 
                            ? 'bg-emerald-100 border-emerald-500 text-white scale-110 shadow-xs' 
                            : 'bg-white hover:bg-stone-50 border-stone-200'
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-1.5 block">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 text-stone-500 dark:text-stone-300 size-4" />
                <input
                  type="email"
                  required
                  placeholder="name@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-stone-800 pl-11 p-3.5 border-2 border-stone-200 dark:border-stone-700 hover:border-emerald-300 focus:border-emerald-500 focus:outline-none rounded-2xl text-xs font-semibold text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-0.5 block flex justify-between items-center">
                <span>{mode === 'forgot' ? 'Kata Sandi Baru' : 'Kata Sandi (Password)'}</span>
                {(mode === 'register' || mode === 'forgot') && password.length > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-sm ${strength.color.replace('bg-', 'text-')} font-bold transition-all`}>
                    {strength.label}
                  </span>
                )}
              </label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-3.5 text-stone-500 dark:text-stone-300 size-4 transition-colors group-focus-within:text-emerald-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === 'forgot' ? 4 : 5}
                  placeholder={mode === 'forgot' ? "Masukkan sandi baru" : "••••••••"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-stone-800 pl-11 pr-11 p-3.5 border-2 border-stone-200 dark:border-stone-700 hover:border-emerald-300 focus:border-emerald-500 focus:outline-none rounded-2xl text-xs font-semibold text-stone-900 dark:text-stone-100 transition-all shadow-sm focus:shadow-md"
                />
                <button
                  type="button"
                  onClick={() => { playCutePop(); setShowPassword(!showPassword); }}
                  className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-600 dark:hover:text-stone-600 transition-colors p-0.5 rounded-lg"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              
              {/* Strength scale */}
              {(mode === 'register' || mode === 'forgot') && password.length > 0 && (
                <div className="flex gap-1 mt-1 px-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <div 
                      key={s} 
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${s <= strength.score ? strength.color : 'bg-stone-200 dark:bg-stone-800'}`} 
                    />
                  ))}
                </div>
              )}
            </div>

            {(mode === 'register' || mode === 'forgot') && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="flex flex-col gap-1 overflow-hidden"
              >
                <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-0.5 block flex justify-between items-center">
                  <span>Konfirmasi Kata Sandi</span>
                  {showMatchFeedback && (
                    <motion.span 
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`text-[9px] font-bold ${passwordsMatch ? 'text-emerald-500' : 'text-rose-500'}`}
                    >
                      {passwordsMatch ? 'Password cocok!' : 'Password tidak cocok'}
                    </motion.span>
                  )}
                </label>
                <div className="relative group">
                  <CheckCircle className={`absolute left-3.5 top-3.5 size-4 transition-colors ${showMatchFeedback ? (passwordsMatch ? 'text-emerald-500' : 'text-rose-500') : 'text-stone-500 dark:text-stone-300'}`} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    placeholder="Wajib sama dengan atas"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full bg-stone-50 dark:bg-stone-800 pl-11 pr-11 p-3.5 border-2 ${showMatchFeedback ? (passwordsMatch ? 'border-emerald-500/50 hover:border-emerald-500' : 'border-rose-500/50 hover:border-rose-500') : 'border-stone-200 dark:border-stone-700 hover:border-emerald-300'} focus:outline-none rounded-2xl text-xs font-semibold text-stone-900 dark:text-stone-100 transition-all shadow-sm focus:shadow-md`}
                  />
                  <button
                    type="button"
                    onClick={() => { playCutePop(); setShowConfirmPassword(!showConfirmPassword); }}
                    className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-600 dark:hover:text-stone-600 transition-colors p-0.5 rounded-lg"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-duo-primary mt-3 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-stone-300 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-md border-b-6 border-emerald-700 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>
                {loading ? 'Sabar ya...' : mode === 'login' ? 'Masuk Sekarang' : mode === 'register' ? 'Daftar Sobat Hijau' : 'Setel Ulang Kata Sandi'}
              </span>
              <ChevronRight size={14} />
            </button>
          </form>

          {/* Social Google Login Button */}
          <div className="my-5 flex flex-col items-center gap-4 select-none">
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 h-px bg-stone-200 dark:bg-stone-800" />
              <span className="text-[10px] font-bold text-stone-500 dark:text-stone-300 uppercase tracking-widest px-2">ATAU LOGIN VIA</span>
              <div className="flex-1 h-px bg-stone-200 dark:bg-stone-800" />
            </div>
            
            <button 
              onClick={handleGoogleLogin}
              disabled={loading}
              type="button"
              className="w-full p-3 bg-white dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 hover:border-emerald-500 rounded-2xl flex items-center justify-center gap-3 transition-all group active:scale-95 disabled:opacity-50"
            >
               <div className="size-6 flex items-center justify-center">
                  <svg className="size-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.58a5.63 5.63 0 0 1-2.44 3.7v3.08h3.94c2.31-2.13 3.66-5.27 3.66-8.63z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.93-3.08c-1.12.75-2.54 1.19-4 1.19-3.08 0-5.69-2.08-6.62-4.88H1.36v3.18A12 12 0 0 0 12 24z" />
                    <path fill="#FBBC05" d="M5.38 14.32a7.16 7.16 0 0 1 0-2.64V8.5H1.36a12 12 0 0 0 0 7l4.02-3.18z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.36 8.5l4.02 3.18c.93-2.8 3.54-4.93 6.62-4.93z" />
                  </svg>
               </div>
               <span className="text-[11px] font-black uppercase text-stone-700 dark:text-stone-200">Masuk dengan Google</span>
            </button>
          </div>

          {/* Alternate switch links */}
          <div className="mt-8 text-center text-xs text-stone-600 dark:text-stone-300 flex flex-col gap-2.5 font-semibold">
            {mode === 'login' ? (
              <>
                <div>
                  Belum punya akun?{' '}
                  <button onClick={() => { playCutePop(); setMode('register'); }} className="text-emerald-600 dark:text-emerald-500 hover:underline font-black cursor-pointer">
                    Daftar di Sini
                  </button>
                </div>
                <div>
                  Lupa sandi Anda?{' '}
                  <button onClick={() => { playCutePop(); setMode('forgot'); }} className="text-stone-600 dark:text-stone-300 hover:underline font-black cursor-pointer">
                    Lupa Password
                  </button>
                </div>
              </>
            ) : mode === 'register' ? (
              <div>
                Sudah punya akun?{' '}
                <button onClick={() => { playCutePop(); setMode('login'); }} className="text-emerald-600 dark:text-emerald-500 hover:underline font-black cursor-pointer">
                  Masuk Sekarang
                </button>
              </div>
            ) : (
              <div>
                Ingat sandi Anda kembali?{' '}
                <button onClick={() => { playCutePop(); setMode('login'); }} className="text-emerald-600 dark:text-emerald-500 hover:underline font-black cursor-pointer">
                  Masuk di Sini
                </button>
              </div>
            )}
          </div>

        </div>
      </motion.div>
    </div>
  );
}
