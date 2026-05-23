/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Leaf, Recycle, Heart, Mail, ArrowUpCircle, Send } from 'lucide-react';
import { playCutePop, playSuccessChirp } from '../lib/audioService';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    playSuccessChirp();
    setSubscribed(true);
    setEmail('');
  };

  const scrollToTop = () => {
    playCutePop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer-eco-craft" className="bg-stone-50 dark:bg-stone-950 border-t-2 border-green-100 dark:border-stone-900 select-none pb-8 pt-18 relative overflow-hidden">
      
      {/* Decorative leafy elements */}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-green-300 via-emerald-400 to-green-500" />
      
      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 relative z-10 font-sans">
        
        {/* Top footer row: Brand message + Newsletter signup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pb-12 border-b border-stone-200 dark:border-stone-800/60">
          
          {/* Logo & About summary */}
          <div className="lg:col-span-5 flex flex-col items-start text-left">
            <div className="flex items-center gap-2 mb-4 cursor-pointer select-none" onClick={scrollToTop}>
              <div className="bg-gradient-to-tr from-green-500 to-emerald-400 p-2 rounded-xl text-white">
                <Leaf size={20} fill="currentColor" />
              </div>
              <span className="font-display font-black text-xl tracking-tight text-emerald-800 dark:text-emerald-400 font-sans">
                SampahKu
              </span>
            </div>
            
            <p className="text-stone-500 dark:text-stone-300 text-sm leading-relaxed max-w-sm mb-6">
              Mendidik masyarakat secara taktis, seru, bertenaga AI Gemini, dan mengutamakan gamifikasi untuk memilah dan mensirkulasikan kembali sisa konsumsi rumah tangga demi kelestarian bumi nusantara.
            </p>
            
            <div className="flex items-center gap-2 text-xs text-stone-400 font-semibold uppercase tracking-wider">
              <span>Made with</span>
              <Heart size={12} className="text-red-500 fill-red-400 animate-pulse" />
              <span>for a better greener earth</span>
            </div>
          </div>

          {/* Core Footer Link columns */}
          <div className="lg:col-span-3 grid grid-cols-2 gap-6 text-left">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-stone-400 dark:text-stone-300 mb-4 select-none">
                JELAJAHI
              </h4>
              <ul className="flex flex-col gap-2.5 text-xs font-semibold text-stone-500 dark:text-stone-300">
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#fitur" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Keunggulan
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#scanner" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    AI Scanner
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#edukasi" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Modul Belajar
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#kuis" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Tantangan Kuis
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#leaderboard" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Papan Klasemen
                  </motion.a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-stone-400 dark:text-stone-300 mb-4 select-none">
                KEMITRAAN
              </h4>
              <ul className="flex flex-col gap-2.5 text-xs font-semibold text-stone-500 dark:text-stone-300">
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Bank Sampah
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Sekolah Hijau
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    CSR Daur Ulang
                  </motion.a>
                </li>
                <li>
                  <motion.a 
                    whileHover={{ scale: 1.05, x: 2, color: "#10b981" }} 
                    href="#" 
                    className="hover:text-emerald-600 transition block inline-block"
                  >
                    Developer API
                  </motion.a>
                </li>
              </ul>
            </div>
          </div>
 
          {/* Newsletter Box */}
          <div className="lg:col-span-4 text-left w-full">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-4 flex items-center gap-2">
              <Mail size={14} />
              <span>BERLANGGANAN PETUNJUK BULANAN</span>
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-300 leading-normal mb-4">
              Dapatkan modul taktis pengomposan mandiri, mitos plastik, dan kupon upcycle eksklusif langsung ke surel Anda bebas biaya iklan.
            </p>
 
            {!subscribed ? (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Ketik surel Anda..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3 focus:outline-none focus:border-emerald-500 rounded-xl text-xs font-semibold font-sans placeholder-stone-400 dark:text-stone-100"
                />
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: "0 0 15px rgba(16,185,129,0.3)" }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  className="btn-duo-primary px-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-xs border-b-4 border-emerald-700 cursor-pointer flex items-center justify-center shrink-0"
                >
                  <Send size={14} />
                </motion.button>
              </form>
            ) : (
              <div className="bg-emerald-100/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400 p-3.5 rounded-xl text-xs font-bold animate-pulse-slow">
                Sip! Anda telah berlangganan lembar tips bulanan kami. 💚
              </div>
            )}
          </div>

        </div>

        {/* Bottom copyright row */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 gap-4">
          <span className="text-xs text-stone-400 dark:text-stone-350">
            © {new Date().getFullYear()} <strong>SampahKu</strong>. Hak Cipta Dilindungi Undang-Undang.
          </span>
          
          {/* Scroll to Top Circle button */}
          <button
            onClick={scrollToTop}
            className="group flex items-center gap-1.5 text-xs font-bold text-stone-400 dark:text-stone-350 hover:text-emerald-600 dark:hover:text-emerald-450 transition-colors cursor-pointer"
          >
            <span>Kembali ke Atas</span>
            <ArrowUpCircle size={18} className="group-hover:-translate-y-1 transition-transform" />
          </button>
        </div>

      </div>
    </footer>
  );
}
