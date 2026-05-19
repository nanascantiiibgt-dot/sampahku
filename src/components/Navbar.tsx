/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Leaf, Volume2, VolumeX, Menu, X, Landmark, BrainCircuit, Trophy, BookOpen, Sun, Moon, LogIn, ChevronRight, Sparkles } from 'lucide-react';
import { getSoundEnabled, setSoundEnabled, playCutePop } from '../lib/audioService';
import { UserSession } from '../services/apiService';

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
      setScrolled(window.scrollY > 20);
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
    { id: 'fitur', label: 'Fitur', icon: BookOpen },
    { id: 'scanner', label: 'AI Scanner', icon: BrainCircuit },
    { id: 'edukasi', label: 'Belajar', icon: Landmark },
    { id: 'kuis', label: 'Kuis', icon: BrainCircuit },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  const handleMenuClick = (id: string) => {
    playCutePop();
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <motion.nav 
        id="navbar-floating-glass"
      initial={{ y: -30, opacity: 0, scale: 0.95 }}
      animate={{ 
        y: scrolled ? 3 : 0, 
        opacity: 1,
        scale: scrolled ? 0.982 : 1,
        paddingTop: scrolled ? '5px' : '10px',
        paddingBottom: scrolled ? '5px' : '10px',
      }}
      transition={{ 
        type: "spring",
        stiffness: 130,
        damping: 20,
        mass: 0.7,
        opacity: { duration: 0.3 }
      }}
      className={`fixed top-3 left-0 right-0 mx-auto z-40 w-[95%] max-w-6xl rounded-xl transition-[background-color,border-color,backdrop-filter,box-shadow,opacity] duration-500 ease-out ${
        scrolled 
          ? 'glass-nav-scrolled dark:glass-nav-scrolled-dark px-3.5 md:px-5' 
          : 'glass-nav-top dark:glass-nav-top-dark px-3.5 md:px-5'
      }`}
    >
      <div className="flex items-center justify-between w-full">
        
        {/* Left: Brand Logo (Flex-1 item on desktop aligning to start) */}
        <div 
          className="flex items-center gap-1.5 cursor-pointer group select-none md:flex-1 md:justify-start"
          onClick={() => handleMenuClick('hero')}
        >
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 12 }}
            className="bg-linear-to-tr from-[var(--primary)] to-[var(--primary-dark)] p-1 sm:p-1.5 rounded-lg text-white shadow-xs"
          >
            <Leaf size={16} className="sm:w-[18px] sm:h-[18px]" fill="currentColor" />
          </motion.div>
          <div className="flex flex-col">
            <span className="font-display font-black text-sm sm:text-base tracking-tight text-[var(--primary-dark)] leading-none">
              SampahKu
            </span>
            <span className="text-[7px] sm:text-[8px] font-bold text-[var(--primary)] tracking-widest leading-none mt-0.5 uppercase">
              Eco Education
            </span>
          </div>
        </div>

        {/* Center: Main Links for Desktop */}
        <div className="hidden md:flex items-center justify-center gap-1 bg-[var(--bg-panel-secondary)]/50 p-1 rounded-xl border border-[var(--border-color)]/60 shadow-inner">
          {menuItems.map((item) => {
            const isSelected = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 cursor-pointer select-none ${
                  isSelected 
                    ? 'text-[var(--primary-dark)] font-extrabold' 
                    : 'text-[var(--text-muted)] hover:text-[var(--primary-dark)]'
                }`}
              >
                <span className="relative z-10">{item.label}</span>
                {isSelected && (
                  <motion.span 
                    layoutId="activeNavBg" 
                    className="absolute inset-0 bg-[var(--bg-panel)] rounded-lg border border-[var(--primary)]/15 shadow-xs"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Sound + Score + Call to Action (Flex-1 item on desktop aligning to end) */}
        <div className="flex items-center gap-1.5 sm:gap-2 md:flex-1 md:justify-end">
          
          {/* Sound Toggle (Hidden on mobile main bar to save space, available in drawer) */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleToggleSound}
            className="hidden md:inline-flex p-1.5 rounded-lg bg-[var(--border-color)]/45 hover:bg-[var(--border-color)]/80 text-[var(--text-body)] hover:text-[var(--primary)] transition-colors duration-200 pointer-events-auto cursor-pointer"
            title={soundOn ? 'Matikan suara' : 'Aktifkan suara'}
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </motion.button>

          {/* Dark Mode Switcher (Hidden on mobile main bar to save space, available in drawer) */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { playCutePop(); onToggleDarkMode(); }}
            className="hidden md:inline-flex p-1.5 rounded-lg bg-[var(--border-color)]/45 hover:bg-[var(--border-color)]/80 text-[var(--text-body)] hover:text-amber-500 transition-colors duration-200 pointer-events-auto cursor-pointer"
            title={darkMode ? 'Pasang Cahaya' : 'Pasang Gelap'}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </motion.button>

          {/* Points Bubble */}
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="flex items-center gap-1 bg-[var(--primary-light)] text-[var(--primary-dark)] px-1.5 sm:px-2 py-1 rounded-lg border border-[var(--primary-light-border)] shadow-2xs font-display font-extrabold text-[10px] sm:text-[11px] cursor-default"
          >
            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-bounce text-[var(--primary)]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
            </svg>
            <span>{score} <span className="hidden xs:inline">Daun</span></span>
          </motion.div>

          {/* Secure User Profile & Dashboard Button */}
          {currentUser ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { playCutePop(); onOpenDashboard(); }}
              className="flex items-center gap-1 bg-[var(--primary-light)] hover:bg-[var(--primary-light-border)] border-[1.5px] border-[var(--primary-light-border)] text-[var(--primary-dark)] px-2.5 py-1 rounded-lg transition font-sans font-black text-[11px] cursor-pointer select-none"
            >
              <span>{currentUser.avatar}</span>
              <span className="hidden md:inline">Lvl {currentUser.level}</span>
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ 
                scale: 1.05,
                boxShadow: "0 3px 15px rgba(47, 160, 132, 0.4)",
              }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { playCutePop(); onOpenAuth(); }}
              className="hidden sm:inline-flex items-center justify-center gap-1 bg-[var(--primary-dark-deep)] hover:bg-[var(--primary-dark)] text-white font-display font-extrabold text-[11px] uppercase tracking-wider px-3 py-2 rounded-lg border border-[var(--border-color)]/20 shadow-md cursor-pointer transition-colors duration-300 relative overflow-hidden group"
            >
              <LogIn size={11} className="text-[var(--primary)] group-hover:scale-110 transition-transform duration-300" />
              <span className="relative z-10">Masuk</span>
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--primary)] transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
            </motion.button>
          )}

          {/* CTA Button */}
          <motion.button
            whileHover={{ 
              scale: 1.05, 
              boxShadow: "0 0 15px rgba(47, 160, 132, 0.6)"
            }}
            whileTap={{ scale: 0.95 }}
            animate={activeSection === 'scanner' ? {
              scale: [1, 1.02, 1],
              boxShadow: [
                "0 0 0px rgba(47, 160, 132, 0)",
                "0 0 12px rgba(47, 160, 132, 0.55)",
                "0 0 0px rgba(47, 160, 132, 0)"
              ]
            } : {}}
            transition={activeSection === 'scanner' ? {
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            } : {}}
            onClick={() => handleMenuClick('scanner')}
            className={`btn-duo-primary hidden sm:inline-flex items-center justify-center bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-bold text-[11px] uppercase px-3.5 py-2 rounded-lg shadow-md border-b-2 border-[var(--primary-dark-deep)] cursor-pointer selection:bg-transparent transition-[background-color,border-color,color] duration-200 ${
              activeSection === 'scanner' ? 'ring-2 ring-[var(--primary-light-border-active)] ring-offset-2 dark:ring-offset-[var(--bg-app-dark)] border-[var(--primary-dark)]' : ''
            }`}
          >
            Scan AI
          </motion.button>

          {/* Hamburger Mobile Menu toggle */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-lg text-[var(--text-body)] hover:bg-[var(--border-color)]/45 hover:text-[var(--primary)] dark:hover:text-[var(--primary-dark)] transition-colors pointer-events-auto cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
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
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 pointer-events-auto"
            />

            {/* Slide drawer panel */}
            <motion.div
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 h-full w-[82vw] max-w-[320px] bg-white dark:bg-stone-950 text-slate-800 dark:text-slate-100 z-55 shadow-2xl border-l border-slate-200/50 dark:border-stone-850 backdrop-blur-2xl flex flex-col justify-between p-5 pointer-events-auto xs:p-6 overflow-y-auto"
            >
              {/* Header section */}
              <div className="flex flex-col flex-1">
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-stone-850/80 mb-5">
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
                      <span className="text-[8px] font-bold text-[var(--primary)] tracking-wider leading-none mt-0.5 uppercase">
                        Eco Education
                      </span>
                    </div>
                  </div>
                  
                  <motion.button
                    whileHover={{ scale: 1.12, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => { playCutePop(); setMobileMenuOpen(false); }}
                    className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 dark:text-slate-500 hover:text-red-500 transition-colors"
                  >
                    <X size={18} />
                  </motion.button>
                </div>

                {/* Score Info Badge */}
                <div className="bg-emerald-500/5 dark:bg-emerald-400/5 rounded-2xl p-4 border border-emerald-500/15 dark:border-emerald-400/10 flex items-center justify-between mb-4.5">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-extrabold tracking-wider text-emerald-600 dark:text-emerald-400/80 uppercase">
                      Koin Terkumpul
                    </span>
                    <span className="font-display font-black text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-1 mt-1">
                      🌿 {score} <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">Daun</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-emerald-500/10 dark:bg-emerald-450/10 px-2 py-0.5 rounded-lg border border-emerald-500/15">
                    <Sparkles size={11} className="text-emerald-500" />
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      LVL {currentUser ? currentUser.level : 1}
                    </span>
                  </div>
                </div>

                {/* Navigation items list */}
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500 block mb-2 pl-2">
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
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-450 border-emerald-500/15 font-bold' 
                            : 'bg-transparent text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-white/5 hover:text-emerald-500 dark:hover:text-emerald-400'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg transition-colors ${
                            isSelected 
                              ? 'bg-emerald-500/20 text-emerald-500' 
                              : 'bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-400'
                          }`}>
                            <Icon size={15} />
                          </div>
                          <span className="tracking-tight text-slate-700 dark:text-slate-250">{item.label}</span>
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
                <div className="border-t border-slate-100 dark:border-stone-850 pt-4 mt-5">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500 block mb-2.5 pl-2">
                    Preferensi Sesi
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleToggleSound}
                      className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-stone-850 hover:border-emerald-500/20 text-slate-500 dark:text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-450 transition-all select-none cursor-pointer text-center relative"
                    >
                      {soundOn ? <Volume2 size={16} className="text-emerald-500" /> : <VolumeX size={16} />}
                      <span className="text-[9px] font-bold mt-1 text-slate-600 dark:text-slate-300">
                        {soundOn ? 'Suara Aktif' : 'Suara Senyap'}
                      </span>
                    </button>

                    <button
                      onClick={() => { playCutePop(); onToggleDarkMode(); }}
                      className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-stone-850 hover:border-emerald-500/20 text-slate-500 dark:text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-450 transition-all select-none cursor-pointer text-center"
                    >
                      {darkMode ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} />}
                      <span className="text-[9px] font-bold mt-1 text-slate-600 dark:text-slate-300">
                        {darkMode ? 'Mode Terang' : 'Mode Gelap'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom login status action area */}
              <div className="border-t border-slate-100 dark:border-stone-850/80 pt-4 mt-5">
                {currentUser ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-3 bg-slate-50 dark:bg-black/20 p-2.5 rounded-2xl border border-slate-100 dark:border-stone-850">
                      <div className="text-xl bg-emerald-500/10 dark:bg-emerald-500/20 p-1.5 rounded-xl border border-emerald-500/15 shadow-inner">
                        {currentUser.avatar}
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-display font-black text-xs text-slate-700 dark:text-slate-100 truncate">
                          {currentUser.username}
                        </span>
                        <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          Lvl {currentUser.level} • {currentUser.email}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => { playCutePop(); onOpenDashboard(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-650 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400 text-white font-display font-extrabold text-xs uppercase tracking-wider py-2.5 px-4 rounded-xl cursor-pointer active:scale-98 transition-all"
                    >
                      <span>Dashboard Pejuang</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="bg-emerald-500/[0.03] p-2.5 rounded-xl border border-emerald-500/10 text-center">
                      <p className="text-[10px] text-slate-400 dark:text-slate-400 font-medium">
                        Simpan riwayat koin & raih sertifikat pahlawan sampah Anda.
                      </p>
                    </div>
                    <button
                      onClick={() => { playCutePop(); onOpenAuth(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-stone-800 hover:bg-slate-800 text-slate-100 dark:text-slate-100 font-display font-extrabold text-xs uppercase tracking-wider py-2.5 px-4 rounded-xl cursor-pointer shadow-xs border border-slate-800/80 dark:border-stone-700/80 transition-all animate-pulse"
                    >
                      <LogIn size={13} className="text-emerald-500" />
                      <span>Masuk atau Daftar</span>
                    </button>
                  </div>
                )}
                
                <div className="text-center mt-3.5">
                  <span className="text-[8px] tracking-widest uppercase font-mono text-slate-400/80 dark:text-slate-500">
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
