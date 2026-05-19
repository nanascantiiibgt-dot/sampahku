/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Leaf, Recycle, Star, TreePine, Cloud, HelpCircle } from 'lucide-react';

export default function HeroIllustration() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div id="hero-interactive-illustration" className="relative w-full max-w-xl mx-auto aspect-square flex items-center justify-center p-4 selection:bg-transparent">
      {/* Background radial glowing garden leaf layer */}
      <div className="absolute inset-4 rounded-full bg-linear-to-tr from-green-100/70 to-emerald-50/40 blur-3xl -z-10" />

      {/* Floating Sparkles and Stars - Reduced on Mobile */}
      <motion.div 
        className="absolute top-24 left-16 text-amber-400"
        animate={!isMobile ? { y: [0, -10, 0], scale: [1, 1.2, 1], rotate: [0, 45, 0] } : {}}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <Star size={24} fill="currentColor" />
      </motion.div>

      {!isMobile && (
        <motion.div 
          className="absolute bottom-24 right-16 text-yellow-300"
          animate={{ y: [0, -12, 0], scale: [1, 1.15, 1], rotate: [0, -35, 0] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Star size={18} fill="currentColor" />
        </motion.div>
      )}

      {/* Drifting Clouds - Fewer on Mobile */}
      <motion.div 
        className="absolute top-12 right-24 text-sky-150 flex items-center gap-1 bg-white/80 py-1.5 px-3 rounded-full shadow-xs backdrop-blur-xs"
        animate={!isMobile ? { x: [0, 15, 0] } : {}}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      >
        <Cloud className="text-sky-300 size-5" fill="currentColor" />
        <span className="text-[10px] font-bold text-sky-400 tracking-wider">REDUCE</span>
      </motion.div>

      <motion.div 
        className="absolute top-36 left-8 text-sky-150 flex items-center gap-1 bg-white/85 py-1 px-2.5 rounded-full shadow-xs backdrop-blur-xs"
        animate={{ x: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Cloud className="text-sky-200 size-4" fill="currentColor" />
        <span className="text-[9px] font-bold text-sky-400/80 tracking-wider">REUSE</span>
      </motion.div>

      {/* Main Beautiful Environment Scene */}
      <div className="relative w-full h-full flex flex-col justify-end items-center pb-8">
        
        {/* Ground and Grass Layer */}
        <div className="absolute bottom-10 w-[85%] h-12 bg-linear-to-b from-green-500 to-green-600 rounded-full flex justify-around px-8 items-start pt-1.5 shadow-md">
          {/* Detailed grass leaves standing */}
          <div className="w-1.5 h-3 bg-emerald-300 rounded-full" />
          <div className="w-1.5 h-4 bg-emerald-200 rounded-full -mt-2" />
          <div className="w-2 h-3.5 bg-emerald-300 rounded-full" />
          <div className="w-1.5 h-3 bg-emerald-200 rounded-full" />
          <div className="w-2 h-4.5 bg-emerald-400 rounded-full -mt-1" />
        </div>

        {/* Trees in Background */}
        <motion.div 
          className="absolute bottom-18 left-[12%] z-0"
          animate={{ rotate: [-2, 2, -2] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="relative flex flex-col items-center">
            {/* Tree Pine custom shapes */}
            <div className="w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center text-white/20 shadow-xs">
              <TreePine className="size-8 text-emerald-100/20" />
            </div>
            <div className="w-18 h-12 bg-emerald-500 rounded-full -mt-10 flex items-center justify-center shadow-xs" />
            <div className="w-4 h-12 bg-amber-800/80 rounded-b-md shadow-inner" />
          </div>
        </motion.div>

        <motion.div 
          className="absolute bottom-16 right-[12%] z-0"
          animate={{ rotate: [1.5, -1.5, 1.5] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="relative flex flex-col items-center scale-90">
            {/* Secondary Layered Tree */}
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center text-white/20 shadow-xs" />
            <div className="w-20 h-14 bg-green-500 rounded-full -mt-12 flex items-center justify-center shadow-xs" />
            <div className="w-5 h-10 bg-amber-800/80 rounded-b-md shadow-inner" />
          </div>
        </motion.div>

        {/* Floating Icons Loop circles */}
        <motion.div 
          className="absolute bottom-40 left-[18%] z-25 bg-emerald-100 text-emerald-600 p-2.5 rounded-2xl shadow-md border-2 border-white flex items-center justify-center cursor-pointer"
          whileHover={{ scale: 1.15, rotate: 15 }}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <Leaf className="size-5" fill="currentColor" />
        </motion.div>

        <motion.div 
          className="absolute bottom-44 right-[20%] z-25 bg-amber-100 text-amber-655 p-2.5 rounded-2xl shadow-md border-2 border-white flex items-center justify-center cursor-pointer"
          whileHover={{ scale: 1.15, rotate: -15 }}
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Recycle className="size-5" />
        </motion.div>

        <motion.div 
          className="absolute top-28 left-[38%] z-25 bg-green-100 text-green-700 py-1.5 px-3 rounded-full shadow-lg border-2 border-white flex items-center gap-1.5 cursor-pointer text-xs font-bold"
          whileHover={{ scale: 1.08 }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Mari Pilah!</span>
        </motion.div>

        {/* Mascot: Green, Animated Cute Garbage Bin called "BinBin" */}
        <motion.div 
          id="mascot-binbin"
          className="z-10 relative flex flex-col items-center group cursor-pointer selection:bg-transparent drop-shadow-[0_12px_28px_rgba(11,37,26,0.18)] dark:drop-shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
          initial={{ y: 0 }}
          animate={!isMobile ? { y: [0, -10, 0] } : {}}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.03 }}
        >
          {/* Shadow of the Mascot on the floor */}
          <div className="absolute -bottom-2 w-28 h-4 bg-black/15 dark:bg-black/35 rounded-full blur-xs group-hover:scale-110 transition-transform duration-300" />

          {/* Lid of the Bin */}
          <motion.div 
            className="w-32 h-6 bg-emerald-600 dark:bg-emerald-700/90 rounded-t-xl border-t-4 border-x-2 border-b border-emerald-800 dark:border-emerald-950 flex items-center justify-center shadow-md relative z-20"
            whileHover={{ rotate: [-2, 0, 2, 0], y: -5 }}
            transition={{ duration: 0.3 }}
          >
            {/* Lid handle */}
            <div className="w-10 h-3 bg-emerald-700 dark:bg-emerald-800 rounded-t-sm -mt-4 border-t border-x border-emerald-800 dark:border-emerald-950" />
          </motion.div>

          {/* Body of the Bin */}
          <div className="w-28 h-36 bg-emerald-500 dark:bg-emerald-600 rounded-b-2xl border-x-4 border-b-4 border-t border-emerald-800 dark:border-emerald-950 shadow-lg relative z-10 flex flex-col items-center justify-between pb-4 overflow-hidden pt-2">
            
            {/* Shading/Highlights */}
            <div className="absolute top-0 left-0 w-2 h-full bg-white/20" />
            <div className="absolute top-0 right-0 w-2 h-full bg-black/10" />

            {/* Mascot Face: Big expressive Eyes and Cute Mouth */}
            <div className="flex flex-col items-center gap-2 mt-2 w-full px-4 relative z-30">
              
              {/* Cute Eyes block */}
              <div className="flex justify-between w-[65%]">
                {/* Left Eye */}
                <motion.div 
                  className="w-5 h-5 bg-stone-900 rounded-full flex items-center justify-center relative overflow-hidden border border-emerald-950/20"
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }} 
                  transition={{ repeat: Infinity, duration: 4, repeatDelay: 3 }}
                >
                  <div className="absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-white rounded-full" />
                </motion.div>
                
                {/* Right Eye */}
                <motion.div 
                  className="w-5 h-5 bg-stone-900 rounded-full flex items-center justify-center relative overflow-hidden border border-emerald-950/20"
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }} 
                  transition={{ repeat: Infinity, duration: 4, repeatDelay: 3 }}
                >
                  <div className="absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-white rounded-full" />
                </motion.div>
              </div>

              {/* Rosy Cheeks */}
              <div className="absolute top-3 w-[84%] flex justify-between">
                <div className="size-2 px-1 rounded-full bg-red-400/40 blur-[0.5px]" />
                <div className="size-2 px-1 rounded-full bg-red-400/40 blur-[0.5px]" />
              </div>

              {/* Cute Open Mouth smile */}
              <motion.div 
                className="w-4 h-2.5 bg-rose-600 rounded-b-full shadow-inner mt-0.5 border-t border-rose-800"
                whileHover={{ height: 16, width: 16 }}
              />
            </div>

            {/* Glowing Big Recycle Emblem - Bright solid contrast in light mode, trans-glowing in dark mode */}
            <div className="bg-white text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-100 p-2.5 rounded-full flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800/80 shadow-sm dark:shadow-inner select-none pointer-events-none mb-1">
              <Recycle className="size-8" fill="currentColor" />
            </div>

            {/* Tiny brand label */}
            <span className="text-[9px] font-sans font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-widest bg-emerald-100 dark:bg-emerald-950/80 py-0.5 px-2 rounded-full border border-emerald-200 dark:border-emerald-900/30">
              BINBIN
            </span>

          </div>

          {/* Cute Little Feet standing there */}
          <div className="flex gap-4 z-0 mt-[-2px]">
            <div className="w-6 h-3 bg-stone-700 dark:bg-stone-800 rounded-full border-b border-stone-850 dark:border-stone-900 shadow-sm" />
            <div className="w-6 h-3 bg-stone-700 dark:bg-stone-800 rounded-full border-b border-stone-850 dark:border-stone-900 shadow-sm" />
          </div>

        </motion.div>
        
        {/* Floating plastic recycling bottles surrounding */}
        <motion.div 
          className="absolute bottom-20 left-[2%] z-20"
          animate={{ y: [0, 8, 0], rotate: [-5, 5, -5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Custom cartoon water bottle */}
          <div className="w-7 h-14 bg-sky-100/90 rounded-md border-2 border-sky-300 relative flex flex-col justify-between items-center py-1">
            <div className="w-3.5 h-2 bg-sky-400 rounded-sm -mt-2.5" />
            <div className="w-full h-1.5 bg-sky-200" />
            <span className="text-[6px] text-sky-500 font-bold tracking-tighter">PET</span>
          </div>
        </motion.div>

        {/* Floating Apple Core */}
        <motion.div 
          className="absolute bottom-[40%] right-[4%] z-20"
          animate={{ y: [0, -10, 0], rotate: [5, -5, 5] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Mini Cute Apple Core SVG shape */}
          <div className="w-8 h-10 flex flex-col items-center justify-center">
            {/* Leaf stem */}
            <div className="w-1 h-3 bg-amber-800 rounded-full rotate-12 -mb-1" />
            {/* Apple flesh and seeds */}
            <div className="w-8 h-2 bg-red-400 rounded-t-full shadow-xs" />
            <div className="w-5 h-5 bg-amber-50 border-x-2 border-amber-200 flex items-center justify-center relative">
              <div className="size-1 bg-stone-800 rounded-full absolute left-1" />
              <div className="size-1 bg-stone-800 rounded-full absolute right-1" />
            </div>
            <div className="w-8 h-2 bg-red-400 rounded-b-full shadow-xs" />
          </div>
        </motion.div>

      </div>
    </div>
  );
}
