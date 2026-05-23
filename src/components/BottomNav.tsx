/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Home, BookOpen, Landmark, Camera, Trophy, Sparkles } from 'lucide-react';
import { playCutePop } from '../lib/audioService';
import { UserSession } from '../services/apiService';
import UserAvatar from './UserAvatar';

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
    { id: 'fitur', label: 'Fitur', icon: BookOpen },
    { id: 'edukasi', label: 'Belajar', icon: Landmark },
    { id: 'scanner', label: 'AI Scan', icon: Camera },
    { id: 'kuis', label: 'Kuis', icon: Sparkles },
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

  // Check if any sub-item is active
  const isProfileActive = activeSection === 'dashboard' || activeSection === 'profile';

  return (
    <motion.div 
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ 
        delay: 0.3, 
        duration: 0.6, 
        type: "spring", 
        stiffness: 140, 
        damping: 22 
      }}
      className="fixed bottom-3 left-0 right-0 mx-auto z-40 w-[95%] max-w-md md:hidden block pb-safe"
    >
      <div className="bg-white/95 dark:bg-stone-900/95 backdrop-blur-3xl rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-stone-200/80 dark:border-stone-800/80 px-1 py-1.5 grid grid-cols-7 items-center justify-items-center relative overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
        {navItems.map((item, idx) => {
          const isSelected = activeSection === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className="relative w-full flex flex-col items-center justify-center py-0.5 text-stone-500 dark:text-stone-300 focus:outline-hidden cursor-pointer"
            >
              <motion.div
                animate={{ 
                  scale: isSelected ? 1.12 : 1,
                  y: isSelected ? -1 : 0
                }}
                transition={{ 
                  type: "spring", 
                  stiffness: 350, 
                  damping: 15
                }}
                className={isSelected ? "text-emerald-500 dark:text-emerald-400" : "text-stone-400 dark:text-stone-300"}
              >
                <Icon size={14.5} strokeWidth={isSelected ? 3 : 2} />
              </motion.div>
              <span className={`text-[7px] mt-0.5 tracking-tight transition-all duration-300 ${
                isSelected 
                  ? "text-emerald-600 dark:text-emerald-400 font-extrabold" 
                  : "text-stone-400 dark:text-stone-300 font-bold"
              }`}>
                {item.label}
              </span>
              
              {isSelected && (
                <motion.div 
                  layoutId="bottomNavIndicator"
                  className="absolute bottom-[-1.5px] w-4.5 h-[3px] bg-emerald-500 dark:bg-emerald-400 rounded-full"
                  transition={{ type: "spring", stiffness: 450, damping: 25 }}
                />
              )}
            </button>
          );
        })}

        {/* Dynamic Account / Profile element (The 7th Column) */}
        <button
          onClick={handleProfileClick}
          className="relative w-full flex flex-col items-center justify-center py-0.5 text-stone-500 dark:text-stone-300 focus:outline-hidden cursor-pointer"
        >
          {currentUser ? (
            <motion.div 
              animate={{ 
                scale: isProfileActive ? 1.12 : 1,
                y: isProfileActive ? -1 : 0
              }}
              className="flex flex-col items-center justify-center transition-all"
            >
              <div className={`w-4.5 h-4.5 flex items-center justify-center rounded-full border shadow-3xs overflow-hidden ${
                isProfileActive ? "border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/10" : "border-stone-200 dark:border-stone-800"
              }`}>
                <UserAvatar avatar={currentUser.avatar} size="custom" className="text-[9px] w-full h-full" />
              </div>
              <span className={`text-[7px] mt-0.5 tracking-tight truncate max-w-[42px] font-bold ${
                isProfileActive ? "text-emerald-600 dark:text-emerald-400 font-extrabold" : "text-stone-400 dark:text-stone-300"
              }`}>
                Profile
              </span>
            </motion.div>
          ) : (
            <motion.div 
              animate={{ 
                scale: isProfileActive ? 1.12 : 1,
                y: isProfileActive ? -1 : 0
              }}
              className="flex flex-col items-center justify-center"
            >
              <svg className={`w-3.5 h-3.5 ${isProfileActive ? "text-emerald-500 dark:text-emerald-400" : "text-stone-450 dark:text-stone-300"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isProfileActive ? 3 : 2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className={`text-[7px] mt-0.5 tracking-tight font-bold ${
                isProfileActive ? "text-emerald-600 dark:text-emerald-400 font-extrabold" : "text-stone-400 dark:text-stone-300"
              }`}>
                Masuk
              </span>
            </motion.div>
          )}

          {isProfileActive && (
            <motion.div 
              layoutId="bottomNavIndicator"
              className="absolute bottom-[-1.5px] w-4.5 h-[3px] bg-emerald-500 dark:bg-emerald-400 rounded-full"
              transition={{ type: "spring", stiffness: 450, damping: 25 }}
            />
          )}
        </button>
      </div>
    </motion.div>
  );
}
