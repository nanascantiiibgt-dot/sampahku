/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Leaf, Sparkles, Volume2, Recycle } from 'lucide-react';
import HeroIllustration from './illustrations/HeroIllustration';
import { playCutePop } from '../lib/audioService';

interface HeroProps {
  onStartAction: (sectionId: string) => void;
}

export default function Hero({ onStartAction }: HeroProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleCtaClick = (sectionId: string) => {
    playCutePop();
    onStartAction(sectionId);
  };

  // Modern Framer Motion Orchestrated Staggered Animation Variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 16,
        mass: 0.9,
      },
    },
  };

  return (
    <section 
      id="hero" 
      className="relative min-h-[85vh] lg:min-h-screen flex items-center justify-center pt-20 pb-8 sm:pt-28 sm:pb-16 overflow-hidden bg-gradient-to-b from-emerald-50/50 via-white to-green-50/20 dark:from-stone-950 dark:via-stone-950 dark:to-stone-900 transition-colors duration-300"
    >
      {/* Parallax background blobs that pulse and float fluidly - Reduced on Mobile */}
      <motion.div 
        animate={!isMobile ? { 
          scale: [1, 1.15, 0.92, 1],
          x: [0, 30, -25, 0],
          y: [0, -30, 20, 0]
        } : {}}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-28 left-[10%] w-72 h-72 bg-emerald-100 rounded-full blur-3xl opacity-45 dark:opacity-20 -z-10" 
      />
      <motion.div 
        animate={!isMobile ? { 
          scale: [1, 0.9, 1.12, 1],
          x: [0, -40, 25, 0],
          y: [0, 35, -25, 0]
        } : {}}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 right-[5%] w-96 h-96 bg-green-100 rounded-full blur-3xl opacity-40 dark:opacity-15 -z-10" 
      />

      {/* Floating physical green leaf elements behind layout */}
      <motion.div 
        className="absolute top-44 left-[5%] text-emerald-200 hidden lg:block"
        animate={{ y: [0, -15, 0], x: [0, 8, 0], rotate: [0, 360] }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
      >
        <Leaf size={48} className="text-emerald-300/40 dark:text-emerald-500/20" fill="currentColor" />
      </motion.div>

      <motion.div 
        className="absolute bottom-28 left-[40%] text-green-200 hidden lg:block"
        animate={{ y: [0, 15, 0], x: [0, -12, 0], rotate: [10, -10, 10] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Leaf size={32} className="text-green-300/45 dark:text-green-500/25" fill="currentColor" />
      </motion.div>

      <motion.div 
        className="absolute top-32 right-[32%] hidden lg:block"
        animate={{ y: [0, -25, 0], rotate: [0, -360] }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
      >
        <Recycle size={32} className="text-emerald-300/35 dark:text-emerald-500/15" />
      </motion.div>

      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
          
          {/* Left Column: Typography & CTAs with animated variants */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left"
          >
            
            {/* Soft Green Tag */}
            <motion.div 
              variants={itemVariants}
              className="flex items-center gap-1.5 bg-emerald-100 text-emerald-700 font-display font-extrabold text-[10px] sm:text-[11px] uppercase tracking-wider py-1 px-3 rounded-full mb-4 sm:mb-6 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800"
            >
              <Sparkles size={11} className="text-amber-500 fill-amber-400" />
              <span>Edu-Tech Eco Terdepan #1</span>
            </motion.div>

            {/* Main Catchy Headline */}
            <motion.h1 
              variants={itemVariants}
              className="font-display font-extrabold text-2xl xs:text-3xl sm:text-5xl lg:text-6xl text-stone-800 dark:text-stone-100 leading-[1.1] mb-3 sm:mb-6 tracking-tight selection:bg-emerald-100"
            >
              Smart Waste Education, <br />
              <span className="text-emerald-500 font-black relative px-2 inline-block">
                For a Better Future
                <svg className="absolute left-0 bottom-[-4px] w-full h-2 text-green-300 dark:text-green-800 z-[-1]" viewBox="0 0 100 10" preserveAspectRatio="none">
                  <path d="M0,5 Q50,9 100,5" stroke="currentColor" strokeWidth="6" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </motion.h1>

            {/* Clear Professional Subtitle */}
            <motion.p 
              variants={itemVariants}
              className="text-stone-600 dark:text-stone-300 font-sans text-xs xs:text-sm sm:text-base lg:text-lg leading-relaxed mb-6 sm:mb-8 max-w-xl"
            >
              SampahKu adalah platform edukasi interaktif berbasis <strong className="text-emerald-600 dark:text-emerald-400 font-bold">AI</strong> untuk memilah sampah secara bijak. Pelajari konsep 3R, kumpulkan koin reward, dan scan sampah lewat <strong className="text-emerald-600 dark:text-emerald-400 font-bold">AI Scanner Gemini</strong> untuk mengenali kategori secara instan.
            </motion.p>

            {/* Duo CTA Buttons with physical button style */}
            <motion.div 
              variants={itemVariants}
              className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
            >
              <motion.button
                whileHover={{ scale: 1.03, y: -2, boxShadow: "0 8px 20px -4px rgba(16, 185, 129, 0.4)" }}
                whileTap={{ scale: 0.98, y: 0 }}
                onClick={() => handleCtaClick('scanner')}
                className="btn-duo-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-linear-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white font-bold text-xs sm:text-sm tracking-wide uppercase px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl shadow-lg border-b-4 border-emerald-800 dark:border-emerald-700 cursor-pointer text-center transition-all duration-300"
              >
                <span>Coba AI Scanner</span>
                <ArrowRight size={14} />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -2, boxShadow: "0 8px 20px -4px rgba(120, 120, 120, 0.1)" }}
                whileTap={{ scale: 0.98, y: 0 }}
                onClick={() => handleCtaClick('kuis')}
                className="btn-duo-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-stone-50 dark:bg-stone-900 dark:hover:bg-stone-850 text-emerald-600 dark:text-emerald-400 font-bold text-xs sm:text-sm tracking-wide uppercase px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl shadow-xs border border-emerald-200 dark:border-emerald-800 border-b-4 border-emerald-300 dark:border-b-emerald-950 cursor-pointer text-center transition-shadow"
              >
                <span>Uji Kuis & Poin</span>
                <Recycle size={14} />
              </motion.button>
            </motion.div>

            {/* Trust and Stats Strip - Redesigned as compact responsive tiles */}
            <motion.div 
              variants={itemVariants}
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-6 mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-emerald-100/85 dark:border-emerald-950/80 w-full"
            >
              <div className="flex flex-col bg-emerald-500/[0.03] dark:bg-white/[0.02] p-2.5 sm:p-0 rounded-xl sm:rounded-none border border-emerald-500/10 dark:border-emerald-500/5 sm:border-0 select-none">
                <span className="font-display font-extrabold text-md xs:text-lg sm:text-2xl lg:text-3xl text-emerald-600 dark:text-emerald-450">98%</span>
                <span className="text-[9px] sm:text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider mt-0.5">Akurasi Scan</span>
              </div>
              <div className="flex flex-col bg-emerald-500/[0.03] dark:bg-white/[0.02] p-2.5 sm:p-0 rounded-xl sm:rounded-none border border-emerald-500/10 dark:border-emerald-500/5 sm:border-0 select-none">
                <span className="font-display font-extrabold text-md xs:text-lg sm:text-2xl lg:text-3xl text-emerald-600 dark:text-emerald-450">14K+</span>
                <span className="text-[9px] sm:text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider mt-0.5">Siswa Aktif</span>
              </div>
              <div className="flex flex-col col-span-2 sm:col-span-1 bg-emerald-500/[0.03] dark:bg-white/[0.02] p-2.5 sm:p-0 rounded-xl sm:rounded-none border border-emerald-500/10 dark:border-emerald-500/5 sm:border-0 items-center sm:items-start text-center sm:text-left justify-center sm:justify-start select-none">
                <span className="font-display font-extrabold text-md xs:text-lg sm:text-2xl lg:text-3xl text-emerald-600 dark:text-emerald-450">8.9 Ton</span>
                <span className="text-[9px] sm:text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider mt-0.5">Sampah Terpilah</span>
              </div>
            </motion.div>

          </motion.div>

          {/* Right Column: Custom Animated Mascot environment illustration */}
          <motion.div 
            className="lg:col-span-5 relative w-full flex items-center justify-center pt-4 lg:pt-0"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2, type: "spring", bounce: 0.2 }}
          >
            <div className="w-full max-w-[280px] xs:max-w-[320px] sm:max-w-[380px] lg:max-w-none">
              <HeroIllustration />
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
