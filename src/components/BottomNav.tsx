/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Home, BookOpen, Camera, Award, User, Trophy } from 'lucide-react';
import { playCutePop } from '../lib/audioService';
import { UserSession } from '../services/apiService';

interface BottomNavProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  currentUser?: UserSession | null;
  onOpenAuth: () => void;
  onOpenDashboard: () => void;
}

export default function BottomNav({
  activeSection,
  onNavigate,
  currentUser = null,
  onOpenAuth,
  onOpenDashboard
}: BottomNavProps) {
  
  const navItems = [
    { id: 'hero', label: 'Beranda', icon: Home },
    { id: 'edukasi', label: 'Belajar', icon: BookOpen },
    { id: 'scanner', label: 'AI Scan', icon: Camera },
    { id: 'kuis', label: 'Kuis', icon: Award },
    { id: 'leaderboard', label: 'Klasemen', icon: Trophy }
  ];

  const handleItemClick = (id: string) => {
    playCutePop();
    onNavigate(id);
  };

  const handleProfileClick = () => {
    playCutePop();
    if (currentUser) {
      onOpenDashboard();
    } else {
      onOpenAuth();
    }
  };

  return (
    <motion.div 
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ 
        delay: 0.6, 
        duration: 0.8, 
        type: "spring", 
        stiffness: 120, 
        damping: 20 
      }}
      className="fixed bottom-4 left-0 right-0 mx-auto z-40 w-[94%] max-w-sm md:hidden block pb-safe"
    >
      <div className="bg-white/95 dark:bg-stone-950/95 backdrop-blur-3xl rounded-3xl shadow-[0_12px_48px_rgba(0,0,0,0.18)] border border-stone-200/80 dark:border-stone-800/90 px-1.5 py-1.5 flex items-center justify-around relative overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
        {navItems.map((item, idx) => {
          const isSelected = activeSection === item.id;
          const Icon = item.icon;

          return (
            <motion.button
              key={item.id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              whileTap={{ scale: 0.92 }}
              transition={{ delay: 0.8 + (idx * 0.1) }}
              onClick={() => handleItemClick(item.id)}
              className="relative flex flex-col items-center justify-center px-2 py-0.5 text-stone-500 dark:text-stone-400 focus:outline-hidden cursor-pointer"
            >
              <motion.div
                animate={{ 
                  scale: isSelected ? 1.15 : 1,
                  y: isSelected ? -2 : 0,
                  rotate: isSelected ? 0 : 0
                }}
                transition={{ 
                  type: "spring", 
                  stiffness: 400, 
                  damping: 15
                }}
                className={isSelected ? "text-emerald-500 dark:text-emerald-400" : "text-stone-400 dark:text-stone-500"}
              >
                <Icon size={16} strokeWidth={isSelected ? 3 : 2} />
              </motion.div>
              <span className={`text-[8px] mt-0.5 transition-all duration-300 ${
                isSelected 
                  ? "text-emerald-600 dark:text-emerald-400 font-black" 
                  : "text-stone-400 dark:text-stone-500 font-bold"
              }`}>
                {item.label}
              </span>
              
              {isSelected && (
                <motion.div 
                  layoutId="bottomNavIndicator"
                  className="absolute -bottom-1 w-5 h-1 bg-emerald-500 dark:bg-emerald-400 rounded-full"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
            </motion.button>
          );
        })}

        {/* Dynamic Account / Profile */}
        <motion.button
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          whileTap={{ scale: 0.95 }}
          transition={{ delay: 1.2 }}
          onClick={handleProfileClick}
          className="relative flex flex-col items-center justify-center px-2 py-0.5 text-stone-500 dark:text-stone-400 focus:outline-hidden cursor-pointer"
        >
          {currentUser ? (
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="flex flex-col items-center justify-center transition-all"
            >
              <div className="w-5 h-5 flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/40 rounded-full border border-emerald-200 dark:border-emerald-800 shadow-3xs overflow-hidden">
                <span className="text-[10px] select-none leading-none">{currentUser.avatar}</span>
              </div>
              <span className="text-[8px] font-black text-stone-600 dark:text-stone-400 mt-0.5 truncate max-w-[36px]">
                {currentUser.username}
              </span>
            </motion.div>
          ) : (
            <motion.div 
              whileHover={{ scale: 1.1, color: "var(--color-emerald-500)" }}
              className="flex flex-col items-center justify-center"
            >
              <User size={16} strokeWidth={2} />
              <span className="text-[8px] font-bold text-stone-400 dark:text-stone-500 mt-0.5">
                Akun
              </span>
            </motion.div>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
