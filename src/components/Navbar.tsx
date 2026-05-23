/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Leaf, Volume2, VolumeX, Menu, X, Landmark, BrainCircuit, Trophy, BookOpen, Sun, Moon, LogIn, ChevronRight, Sparkles, Home, User } from 'lucide-react';
import { getSoundEnabled, setSoundEnabled, playCutePop } from '../lib/audioService';
import { UserSession } from '../services/apiService';
import UserAvatar from './UserAvatar';

interface NavbarProps {
  score: number;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  currentUser?: UserSession | null;
  onOpenAuth?: () => void;
  onOpenDashboard?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export default function Navbar({ 
  score, 
  activeSection, 
  onNavigate, 
  currentUser = null, 
  onOpenAuth = () => {}, 
  onOpenDashboard = () => {},
  darkMode = false,
  onToggleDarkMode = () => {}
}: NavbarProps) {
  const [soundOn, setSoundOn] = useState(getSoundEnabled());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleToggleSound = () => {
    const newVal = !soundOn;
    setSoundOn(newVal);
    setSoundEnabled(newVal);
    if (newVal) {
      setTimeout(() => playCutePop(), 50);
    }
  };

  const menuItems = [
    { id: 'hero', label: 'Beranda', icon: Home },
    { id: 'fitur', label: 'Fitur', icon: BookOpen },
    { id: 'edukasi', label: 'Belajar', icon: Landmark },
    { id: 'scanner', label: 'AI Scan', icon: BrainCircuit },
    { id: 'kuis', label: 'Kuis', icon: Sparkles },
    { id: 'leaderboard', label: 'Klasemen', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const handleMenuClick = (id: string) => {
    playCutePop();
    if (id === 'profile') {
      if (currentUser) {
        onOpenDashboard();
      } else {
        onOpenAuth();
      }
    } else {
      onNavigate(id);
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      <motion.nav 
        id="navbar-floating-glass"
        initial={{ y: -15, x: "-50%", opacity: 0 }}
        animate={{ y: 0, x: "-50%", opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className={`fixed top-2 md:top-3 left-1/2 z-40 w-[94%] max-w-5xl h-[42px] md:h-[44px] transition-all duration-300 ease-out border rounded-full cursor-default select-none flex items-center ${
          scrolled 
            ? 'bg-white/80 backdrop-blur-md border-stone-200/60 shadow-xs' 
            : 'bg-white/70 backdrop-blur-sm border-stone-200/40 shadow-none'
        }`}
      >
        <div className="flex items-center justify-between w-full h-full px-4 md:px-6">
          
          {/* Left: Brand Logo (Flex-1 item on desktop aligning to start) */}
          <div 
            className="flex items-center gap-1.5 cursor-pointer group select-none md:flex-1 md:justify-start"
            onClick={() => handleMenuClick('hero')}
          >
            <motion.div 
              whileHover={{ scale: 1.05, rotate: 6 }}
              className="bg-linear-to-tr from-[var(--primary)] to-[var(--primary-dark)] p-0.5 sm:p-1 rounded-full text-white shadow-3xs shrink-0"
            >
              <Leaf size={11} className="w-3 h-3 md:w-3.5 md:h-3.5" fill="currentColor" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-display font-black text-[11px] md:text-xs tracking-tight text-[var(--primary-dark)] leading-none select-none">
                SampahKu
              </span>
              <span className="text-[5.5px] md:text-[6px] font-bold text-[var(--primary)] tracking-widest leading-none mt-0.5 uppercase">
                Eco Education
              </span>
            </div>
          </div>

          {/* Center: Main Links for Desktop */}
          <div className="hidden lg:flex items-center justify-center gap-0.5 bg-emerald-500/[0.03] p-0.5 rounded-full border border-emerald-500/5">
            {menuItems.map((item) => {
              // Highlight selected state based on active section
              const isSelected = activeSection === item.id || (item.id === 'profile' && activeSection === 'dashboard');
              return (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item.id)}
                  className={`relative px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition-colors duration-200 cursor-pointer select-none ${
                    isSelected 
                      ? 'text-emerald-700 font-black' 
                      : 'text-stone-500 hover:text-emerald-600'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {isSelected && (
                    <motion.span 
                      layoutId="activeNavBg" 
                      className="absolute inset-0 bg-white rounded-full border border-emerald-500/10 shadow-3xs"
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Center: Main Links for Medium screens (tablet/laptop) so it does not overflow */}
          <div className="hidden md:flex lg:hidden items-center justify-center gap-0.5 bg-emerald-500/[0.03] p-0.5 rounded-full border border-emerald-500/5">
            {menuItems.slice(0, 5).map((item) => {
              const isSelected = activeSection === item.id || (item.id === 'profile' && activeSection === 'dashboard');
              return (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item.id)}
                  className={`relative px-2 py-0.5 rounded-full text-[9px] font-extrabold transition-colors duration-200 cursor-pointer select-none ${
                    isSelected 
                      ? 'text-emerald-700 font-black' 
                      : 'text-stone-500 hover:text-emerald-600'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {isSelected && (
                    <motion.span 
                      layoutId="activeNavBg" 
                      className="absolute inset-0 bg-white rounded-full border border-emerald-500/10 shadow-3xs"
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Sound + Score + Call to Action (Flex-1 item on desktop aligning to end) */}
          <div className="flex items-center gap-1 sm:gap-1.5 md:flex-1 md:justify-end">
            
            {/* Sound Toggle */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleToggleSound}
              className="hidden md:inline-flex p-1 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-[var(--primary)] transition-colors duration-200 cursor-pointer"
              title={soundOn ? 'Matikan suara' : 'Aktifkan suara'}
            >
              {soundOn ? <Volume2 size={12} /> : <VolumeX size={12} />}
            </motion.button>

            {/* Points Bubble */}
            <motion.div 
              whileHover={{ scale: 1.03 }}
              className="flex items-center gap-1 bg-emerald-50 text-[var(--primary-dark)] px-2 py-0.5 rounded-full border border-emerald-100 shadow-3xs font-display font-extrabold text-[10px] md:text-[11px] cursor-default"
            >
              <svg className="w-2.5 h-2.5 md:w-3 md:h-3 text-[var(--primary)] animate-pulse-slow" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
              <span>{score} <span className="hidden lg:inline text-[9px] font-bold opacity-80">Daun</span></span>
            </motion.div>

            {/* Secure User Profile & Dashboard Button */}
            {currentUser ? (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => { playCutePop(); onOpenDashboard(); }}
                className="flex items-center gap-1.5 bg-white dark:bg-stone-900 border border-emerald-500/25 hover:border-emerald-500 hover:bg-emerald-50/10 text-emerald-800 dark:text-emerald-400 pl-1 pr-2.5 py-0.5 rounded-full transition duration-200 font-sans font-bold text-[10px] md:text-xs cursor-pointer select-none shadow-xs"
              >
                <UserAvatar 
                  avatar={currentUser.avatar} 
                  size="custom" 
                  className="w-5 h-5 border border-emerald-500/30 shadow-xs shrink-0 rounded-full" 
                />
                <span className="max-w-[70px] md:max-w-[90px] truncate font-black tracking-tight leading-none">{currentUser.username}</span>
                <span className="hidden sm:inline-flex items-center justify-center bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black text-[9px] px-1 py-0.5 rounded-md leading-none">
                  Lvl {currentUser.level}
                </span>
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => { playCutePop(); onOpenAuth(); }}
                className="hidden sm:inline-flex items-center justify-center gap-1 bg-[var(--primary-dark-deep)] hover:bg-[var(--primary-dark)] text-white font-display font-extrabold text-[9px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[var(--border-color)]/20 shadow-2xs cursor-pointer transition-colors duration-200"
              >
                <LogIn size={9} className="text-white shrink-0" />
                <span>Masuk</span>
              </motion.button>
            )}

            {/* Hamburger Mobile Menu toggle */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1 rounded-full text-[var(--text-body)] hover:bg-stone-100 hover:text-[var(--primary)] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
            </motion.button>

          </div>
        </div>
      </motion.nav>

    {/* Mobile Drawer Slide-out using React Portal */}
    {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Dark blur backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { playCutePop(); setMobileMenuOpen(false); }}
              className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs z-50 pointer-events-auto"
            />

            {/* Slide drawer panel */}
            <motion.div
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 h-full w-[82vw] max-w-[320px] bg-white dark:bg-stone-900 text-slate-800 dark:text-stone-100 z-55 shadow-2xl border-l border-slate-200/50 dark:border-stone-800/50 backdrop-blur-2xl flex flex-col justify-between p-5 pointer-events-auto xs:p-6 overflow-y-auto"
            >
              {/* Header section */}
              <div className="flex flex-col flex-1">
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-stone-800 mb-5">
                  <div 
                    className="flex items-center gap-2 cursor-pointer select-none"
                    onClick={() => { handleMenuClick('hero'); setMobileMenuOpen(false); }}
                  >
                    <div className="bg-linear-to-tr from-[var(--primary)] to-[var(--primary-dark)] p-2 rounded-xl text-white shadow-xs">
                      <Leaf size={16} fill="currentColor" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display font-black text-sm tracking-tight text-[var(--primary-dark)] dark:text-emerald-400 leading-none">
                        SampahKu
                      </span>
                      <span className="text-[8px] font-bold text-[var(--primary)] dark:text-emerald-500 tracking-wider leading-none mt-0.5 uppercase">
                        Eco Education
                      </span>
                    </div>
                  </div>
                  
                  <motion.button
                    whileHover={{ scale: 1.12, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => { playCutePop(); setMobileMenuOpen(false); }}
                    className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-400 dark:text-stone-300 hover:text-red-500 transition-colors"
                  >
                    <X size={18} />
                  </motion.button>
                </div>

                {/* Score Info Badge */}
                <div className="bg-emerald-500/5 dark:bg-emerald-950/20 rounded-2xl p-4 border border-emerald-500/15 dark:border-emerald-900/45 flex items-center justify-between mb-4.5">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-extrabold tracking-wider text-emerald-600 dark:text-emerald-400 uppercase">
                      Koin Terkumpul
                    </span>
                    <span className="font-display font-black text-sm text-emerald-800 dark:text-stone-100 flex items-center gap-1 mt-1">
                      🌿 {score} <span className="text-[10px] font-semibold text-slate-400 dark:text-stone-400">Daun</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-emerald-500/10 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-emerald-500/15 dark:border-emerald-900/40">
                    <Sparkles size={11} className="text-emerald-500" />
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      LVL {currentUser ? currentUser.level : 1}
                    </span>
                  </div>
                </div>

                {/* Navigation items list */}
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-stone-400 block mb-2 pl-2">
                  Navigasi Menu
                </span>

                <div className="flex flex-col gap-1.5 select-none">
                  {menuItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isSelected = activeSection === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.04, type: "spring", stiffness: 220, damping: 20 }}
                        onClick={() => handleMenuClick(item.id)}
                        className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-left transition-all duration-200 relative border cursor-pointer ${
                          isSelected 
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/15 dark:border-emerald-900/30 font-bold' 
                            : 'bg-transparent text-slate-600 dark:text-stone-300 border-transparent hover:bg-slate-50 dark:hover:bg-stone-800/40 hover:text-emerald-500 dark:hover:text-emerald-400'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg transition-colors ${
                            isSelected 
                              ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-400' 
                              : 'bg-slate-100 dark:bg-stone-800 text-slate-400 dark:text-stone-300'
                          }`}>
                            <Icon size={15} />
                          </div>
                          <span className="tracking-tight text-slate-700 dark:text-stone-200">{item.label}</span>
                        </div>
                        <ChevronRight size={14} className={`opacity-40 transition-transform ${isSelected ? 'translate-x-0.5 text-emerald-500 dark:text-emerald-400' : 'text-slate-400'}`} />
                      </motion.button>
                    );
                  })}

                  {/* Special Camera Button */}
                  <motion.button
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22, type: "spring", stiffness: 200, damping: 18 }}
                    onClick={() => handleMenuClick('scanner')}
                    className="w-full mt-2.5 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-display font-extrabold text-xs uppercase tracking-wider py-2.5 px-4 rounded-2xl shadow-md border-b-[3px] border-emerald-700/80 cursor-pointer active:scale-98 transition-all duration-200"
                  >
                    <BrainCircuit size={15} className="animate-pulse" />
                    <span>Kamera Scan AI</span>
                  </motion.button>
                </div>

                {/* Preferences inside mobile drawer */}
                <div className="border-t border-slate-100 dark:border-stone-800 pt-4 mt-5">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-stone-400 block mb-2.5 pl-2">
                    Preferensi Sesi
                  </span>
                  <div className="w-full">
                    <button
                      onClick={handleToggleSound}
                      className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-stone-800 border border-slate-150 dark:border-stone-700 hover:border-emerald-500/20 text-slate-500 dark:text-stone-300 hover:text-emerald-500 dark:hover:text-emerald-450 transition-all select-none cursor-pointer text-center relative w-full"
                    >
                      {soundOn ? <Volume2 size={16} className="text-emerald-500" /> : <VolumeX size={16} className="dark:text-stone-300" />}
                      <span className="text-[10px] font-bold text-slate-600 dark:text-stone-200">
                        {soundOn ? 'Efek Suara Aktif' : 'Efek Suara Senyap'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom login status action area */}
              <div className="border-t border-slate-100 dark:border-stone-800 pt-4 mt-5">
                {currentUser ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-3 bg-slate-50 dark:bg-stone-950 p-2.5 rounded-2xl border border-slate-100 dark:border-stone-800">
                      <div className="bg-emerald-500/10 dark:bg-emerald-950/20 p-1 rounded-xl border border-emerald-500/15 dark:border-emerald-900/30 shadow-inner">
                        <UserAvatar avatar={currentUser.avatar} size="custom" className="text-xl w-8 h-8" />
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-display font-black text-xs text-slate-700 dark:text-stone-100 truncate">
                          {currentUser.username}
                        </span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-stone-400 truncate mt-0.5">
                          Lvl {currentUser.level} • {currentUser.email}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => { playCutePop(); onOpenDashboard(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-650 dark:bg-emerald-600 hover:bg-emerald-550 text-white font-display font-extrabold text-xs uppercase tracking-wider py-2.5 px-4 rounded-xl cursor-pointer active:scale-98 transition-all"
                    >
                      <span>Dashboard Pejuang</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="bg-emerald-500/[0.03] dark:bg-emerald-950/10 p-2.5 rounded-xl border border-emerald-500/10 dark:border-emerald-900/35 text-center">
                      <p className="text-[10px] text-slate-400 dark:text-stone-300 font-medium">
                        Simpan riwayat koin & raih sertifikat pahlawan sampah Anda.
                      </p>
                    </div>
                    <button
                      onClick={() => { playCutePop(); onOpenAuth(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-stone-800 hover:bg-slate-800 text-slate-100 dark:text-stone-100 font-display font-extrabold text-xs uppercase tracking-wider py-2.5 px-4 rounded-xl cursor-pointer shadow-xs border border-slate-800/80 dark:border-stone-700/80 transition-all animate-pulse"
                    >
                      <LogIn size={13} className="text-emerald-500" />
                      <span>Masuk atau Daftar</span>
                    </button>
                  </div>
                )}
                
                <div className="text-center mt-3.5">
                  <span className="text-[8px] tracking-widest uppercase font-mono text-slate-400/80 dark:text-stone-500">
                    SampahKu • Versi 1.4.0
                  </span>
                </div>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>,
      document.body
    )}
  </>
);
}
