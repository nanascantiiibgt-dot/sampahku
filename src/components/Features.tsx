/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Camera, BookOpen, BrainCircuit, Trophy, ArrowRight, ShieldCheck, HeartPulse, Recycle } from 'lucide-react';
import { playCutePop } from '../lib/audioService';

interface FeaturesProps {
  onStartAction: (sectionId: string) => void;
}

export default function Features({ onStartAction }: FeaturesProps) {
  const cards = [
    {
      id: 'scanner',
      title: 'AI Scanner Sampah',
      description: 'Gunakan kamera atau unggah foto untuk mendeteksi jenis sampah secara cerdas menggunakan algoritma AI Gemini. Dapatkan waktu urai, panduan pembuangan, dan tips daur ulang otomatis.',
      icon: Camera,
      color: 'bg-emerald-50 dark:bg-stone-900/70 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700',
      actionText: 'Buka Scanner',
      stat: '98% Akurasi Pengenal',
      badge: 'Bertenaga AI'
    },
    {
      id: 'edukasi',
      title: 'Edukasi & Modul Pintar',
      description: 'Koleksi artikel ringkas bergaya micro-learning. Pelajari tentang pengomposan mandiri, kerajinan berbahan daur ulang, bahaya kimia plastik, dan pemisahan botol PET.',
      icon: BookOpen,
      color: 'bg-green-50 dark:bg-stone-900/70 text-green-600 dark:text-green-400 border-green-100 dark:border-stone-800 hover:border-green-300 dark:hover:border-green-700',
      actionText: 'Mulai Belajar',
      stat: '8 Level Tersedia',
      badge: 'Kurikulum Nasional'
    },
    {
      id: 'kuis',
      title: 'Kuis & Misi Harian',
      description: 'Latih pengetahuan ekologimu dengan kuis harian interaktif dan animasi interaktif. Selesaikan pertanyaan dengan tuntas untuk mengklaim poin reward berupa Daun.',
      icon: BrainCircuit,
      color: 'bg-amber-50 dark:bg-stone-900/70 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-stone-800 hover:border-amber-300 dark:hover:border-amber-700',
      actionText: 'Uji Pengetahuan',
      stat: 'Reward Daun Instan',
      badge: 'Game Edukatif'
    },
    {
      id: 'leaderboard',
      title: 'Papan Klasemen Publik',
      description: 'Bersaing secara sehat dengan puluhan ribu eco-warrior lainnya di seluruh Indonesia. Raih level tertinggi, capai rank teratas, dan dapatkan lencana eksklusif!',
      icon: Trophy,
      color: 'bg-sky-50 dark:bg-stone-900/70 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-stone-800 hover:border-sky-300 dark:hover:border-sky-700',
      actionText: 'Lihat Peringkat',
      stat: 'Perolehan Real-time',
      badge: 'Komunitas Hijau'
    }
  ];

  const handleCardClick = (id: string) => {
    playCutePop();
    onStartAction(id);
  };

  return (
    <section 
      id="fitur" 
      className="py-12 sm:py-24 bg-white dark:bg-stone-950 relative overflow-hidden border-b border-stone-200/50 dark:border-stone-900"
    >
      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Section Heading with adaptive spacing */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-16">
          <span className="text-[10px] sm:text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider bg-emerald-50 dark:bg-emerald-950/40 py-1 sm:py-1.5 px-3 sm:px-4 rounded-full border border-emerald-100 dark:border-emerald-900/40 animate-pulse-slow">
            Platform Lengkap Edukasi Sampah
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-neutral-800 dark:text-stone-100 mt-3 sm:mt-4 mb-4 sm:mb-6 leading-tight">
            Bagaimana SampahKu <br />
            <span className="text-emerald-500">Membantu Belajar Ekologi?</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-305 font-sans text-xs sm:text-base leading-relaxed">
            Menyediakan ekosistem kelola lingkungan yang seru, bertenaga AI, dan mengutamakan gamifikasi agar siapa pun bisa paham dasar-dasar pemilahan limbah lingkungan.
          </p>
        </div>

        {/* Features Grid layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 lg:gap-10">
          {cards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                whileHover="hover"
                className={`group flex flex-col justify-between p-5 sm:p-8 rounded-2xl sm:rounded-3xl border-2 cursor-pointer bg-stone-50/20 dark:bg-stone-900/40 transition-all duration-300 ${card.color} shadow-xs`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ type: "spring", stiffness: 80, damping: 15, delay: i * 0.05 }}
                variants={{
                  hover: { 
                    y: -6, 
                    scale: 1.015,
                    boxShadow: "0 15px 20px -5px rgba(16, 185, 129, 0.08), 0 8px 8px -4px rgba(16, 185, 129, 0.04)"
                  }
                }}
              >
                <div>
                  {/* Top line with mini badge and icon */}
                  <div className="flex items-center justify-between mb-4 sm:mb-6">
                    <motion.div 
                      variants={{
                        hover: { scale: 1.1, rotate: [0, -5, 5, 0] }
                      }}
                      transition={{ duration: 0.3 }}
                      className="p-2.5 sm:p-3 bg-white dark:bg-stone-800 rounded-xl sm:rounded-2xl shadow-xs"
                    >
                      <Icon size={20} className="stroke-[2.2] sm:size-6" />
                    </motion.div>
                    <span className="text-[9px] sm:text-[10px] font-extrabold px-2.5 py-0.5 sm:py-1 bg-white dark:bg-stone-800 rounded-full border text-stone-600 dark:text-stone-100 uppercase tracking-wider">
                      {card.badge}
                    </span>
                  </div>

                  {/* Title and description */}
                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-neutral-800 dark:text-stone-100 mb-2 sm:mb-3 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-stone-500 dark:text-stone-200 text-xs sm:text-sm leading-relaxed mb-4 sm:mb-6">
                    {card.description}
                  </p>
                </div>

                {/* Bottom stat line and arrow CTA */}
                <div className="flex items-center justify-between pt-3 sm:pt-4 border-t border-dashed border-stone-200 dark:border-stone-800 mt-auto">
                  <span className="text-[10px] sm:text-xs font-extrabold text-stone-400 dark:text-stone-300">
                    {card.stat}
                  </span>
                  <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1.5 transition-transform duration-250">
                    <span>{card.actionText}</span>
                    <ArrowRight size={12} className="sm:size-14" />
                  </div>
                </div>

              </motion.div>
            );
          })}
        </div>

        {/* Bottom micro credentials banner / highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 bg-emerald-50/50 dark:bg-emerald-950/10 rounded-2xl sm:rounded-3xl p-5 sm:p-8 mt-10 sm:mt-16 border border-emerald-100/60 dark:border-emerald-900/30 text-left">
          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-3 bg-white dark:bg-stone-900 text-emerald-600 rounded-xl sm:rounded-2xl shadow-2xs shrink-0">
              <ShieldCheck size={18} className="sm:size-5" />
            </div>
            <div>
              <h4 className="font-display font-bold text-neutral-800 dark:text-stone-100 text-xs sm:text-sm">Privasi AI Aman</h4>
              <p className="text-[10px] sm:text-xs text-stone-500 dark:text-stone-200 mt-0.5">Analisis instan langsung aman.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-3 bg-white dark:bg-stone-900 text-emerald-600 rounded-xl sm:rounded-2xl shadow-2xs shrink-0">
              <Recycle size={18} className="sm:size-5" />
            </div>
            <div>
              <h4 className="font-display font-bold text-neutral-800 dark:text-stone-100 text-xs sm:text-sm">Komitmen 3R Sejati</h4>
              <p className="text-[10px] sm:text-xs text-stone-500 dark:text-stone-200 mt-0.5">Fokus pada daur ulang.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-3 bg-white dark:bg-stone-900 text-emerald-600 rounded-xl sm:rounded-2xl shadow-2xs shrink-0">
              <HeartPulse size={18} className="sm:size-5" />
            </div>
            <div>
              <h4 className="font-display font-bold text-neutral-800 dark:text-stone-100 text-xs sm:text-sm">Edukasi Bebas Iklan</h4>
              <p className="text-[10px] sm:text-xs text-stone-500 dark:text-stone-200 mt-0.5">Fokus pelatihan murni.</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
