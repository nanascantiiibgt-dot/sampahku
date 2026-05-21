/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LeaderboardUser } from '../types';
import { Trophy, Star, Medal, Sparkles, UserPlus, Flame, Search, ChevronUp, UserCheck, X } from 'lucide-react';
import { playCutePop, playSuccessChirp } from '../lib/audioService';
import { getLeaderboardFromDb } from '../services/apiService';
import UserAvatar from './UserAvatar';

interface LeaderboardProps {
  userScore: number;
}

export default function Leaderboard({ userScore }: LeaderboardProps) {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [username, setUsername] = useState('');
  const [registered, setRegistered] = useState(false);
  const [justRanked, setJustRanked] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    getLeaderboardFromDb()
      .then(res => {
        setUsers(res.map(u => ({
          rank: u.rank,
          name: u.username,
          points: u.xp,
          avatar: u.avatar,
          level: u.level,
          badge: getBadgeTitle(u.xp)
        })));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Auto calculate and position user in active standings list
  const getAppendedStandings = (): LeaderboardUser[] => {
    let list = [...users];
    
    // If registered, make sure user exists
    const userIndex = list.findIndex(u => u.isCurrentUser);
    
    if (registered) {
      if (userIndex !== -1) {
        list[userIndex].points = userScore;
      } else {
        list.push({
          rank: 99, // Temp placeholder
          name: username || 'Sobat Hijau',
          points: userScore,
          avatar: '🦖',
          level: Math.max(1, Math.floor(userScore / 100)),
          badge: getBadgeTitle(userScore),
          isCurrentUser: true
        });
      }
    } else if (userScore > 0) {
      // Show draft user if unregistered but has score
      list.push({
        rank: 99,
        name: 'Nilai Anda (Belum Terdaftar)',
        points: userScore,
        avatar: '🦖',
        level: Math.max(1, Math.floor(userScore / 100)),
        badge: getBadgeTitle(userScore),
        isCurrentUser: true
      });
    }

    // Sorrt list on sorted points
    list.sort((a, b) => b.points - a.points);

    // Recheck rank indexing
    return list.map((user, idx) => ({
      ...user,
      rank: idx + 1
    }));
  };

  const getBadgeTitle = (pts: number): string => {
    if (pts >= 800) return 'Dewa Ekologi';
    if (pts >= 400) return 'Eco-Warrior';
    if (pts >= 150) return 'Sobat Daur Ulang';
    return 'Kadet Hijau';
  };

  const handleRegisterUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    playSuccessChirp();
    setRegistered(true);
  };

  const [searchQuery, setSearchQuery] = useState('');

  const currentStandings = getAppendedStandings();

  // Filter based on search query
  const filteredStandings = currentStandings.filter((user) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      user.name.toLowerCase().includes(query) ||
      (user.badge && user.badge.toLowerCase().includes(query))
    );
  });

  const currentUserFromStandings = currentStandings.find((u) => u.isCurrentUser);
  const isCurrentUserVisible = filteredStandings.some((u) => u.isCurrentUser);

  const renderUserRow = (user: LeaderboardUser, idx: number, isPinned = false) => {
    const isTop3 = user.rank <= 3;
    const isUser = user.isCurrentUser;
    
    return (
      <motion.div
        key={`${user.name}-${isPinned ? 'pinned' : 'list'}`}
        layout
        initial={isPinned ? { opacity: 0, y: 12 } : { opacity: 0, x: -15, scale: 0.98 }}
        animate={{ opacity: 1, x: 0, scale: 1, y: 0 }}
        transition={{ 
          type: "spring", 
          stiffness: 100, 
          damping: 14,
          delay: isPinned ? 0 : Math.min(idx * 0.07, 0.4) 
        }}
        className={`grid grid-cols-12 items-center p-3 sm:p-4.5 rounded-2xl border transition-all ${
          isUser 
            ? 'border-emerald-400 bg-emerald-500/5 shadow-2xs ring-1 ring-emerald-300 dark:bg-emerald-950/20' 
            : isTop3 
              ? 'border-amber-200 bg-amber-500/5 shadow-[0_0_15px_rgba(245,158,11,0.065)] dark:bg-amber-950/20 dark:border-amber-900/60' 
              : 'border-stone-200 dark:border-stone-800 hover:border-emerald-100 dark:hover:border-stone-800 bg-white hover:bg-stone-50/40 dark:bg-transparent shadow-3xs'
        }`}
      >
        {/* Column 1: Rank Indicator */}
        <div className="col-span-2 flex items-center pr-1 select-none">
          {user.rank === 1 && (
            <motion.div 
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="bg-yellow-100 text-yellow-600 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black shadow-[0_0_12px_rgba(245,158,11,0.22)] text-[11px] sm:text-xs border border-yellow-300 relative shrink-0"
            >
              <span>1</span>
              <Medal size={9} className="absolute -bottom-1 -right-1 text-yellow-500 fill-amber-300" />
            </motion.div>
          )}
          {user.rank === 2 && (
            <div className="bg-stone-200 text-stone-600 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black text-[11px] sm:text-xs border border-stone-300 relative shrink-0">
              <span>2</span>
              <Medal size={9} className="absolute -bottom-1 -right-1 text-stone-400 fill-stone-300" />
            </div>
          )}
          {user.rank === 3 && (
            <div className="bg-amber-100 text-amber-700 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black text-[11px] sm:text-xs border border-amber-200 relative shrink-0">
              <span>3</span>
              <Medal size={9} className="absolute -bottom-1 -right-1 text-amber-500 fill-amber-400" />
            </div>
          )}
          {user.rank > 3 && (
            <span className="text-[11px] sm:text-xs font-black text-stone-400 font-mono pl-1.5 sm:pl-3 block">
              #{user.rank}
            </span>
          )}
        </div>

        {/* Column 2: Avatar & Name & Badge */}
        <div className="col-span-6 flex items-center gap-2 sm:gap-3 min-w-0">
          <UserAvatar avatar={user.avatar} size="custom" className="text-xl sm:text-2xl w-8 h-8 sm:w-10 sm:h-10" />
          <div className="flex flex-col min-w-0 truncate pr-1">
            <span className={`text-[11px] sm:text-xs md:text-sm font-bold truncate flex items-center gap-1 sm:gap-1.5 ${
              isUser ? 'text-emerald-800 dark:text-emerald-300 font-extrabold' : 'text-stone-800 dark:text-stone-200'
            }`}>
              <span className="truncate">{user.name}</span>
              {isUser && (
                <span className="text-[8px] sm:text-[9px] font-black tracking-widest text-emerald-600 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-1 py-0.5 rounded-md uppercase shrink-0">
                  ANDA
                </span>
              )}
            </span>
            <span className="text-[9px] sm:text-[10px] text-stone-400 dark:text-stone-500 font-medium truncate block">
              {user.badge}
            </span>
          </div>
        </div>

        {/* Column 3: Level */}
        <span className="col-span-2 text-center text-[10px] sm:text-xs font-bold text-stone-500 font-mono">
          Lv.{user.level}
        </span>

        {/* Column 4: Points */}
        <motion.div 
          key={user.points}
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          className="col-span-2 text-right flex items-center justify-end gap-0.5 sm:gap-1 font-display font-black text-[11px] sm:text-xs md:text-sm text-emerald-800 dark:text-emerald-300"
        >
          <span>{user.points?.toLocaleString()}</span>
          <motion.svg 
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            className="size-3.5 sm:size-4 text-emerald-500 shrink-0" 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
          </motion.svg>
        </motion.div>
      </motion.div>
    );
  };

  return (
    <section 
      id="leaderboard" 
      className="py-12 sm:py-24 bg-white dark:bg-stone-950 relative overflow-hidden border-b border-stone-200/50 dark:border-stone-900"
    >
      <div className="w-full max-w-4xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider bg-emerald-50 dark:bg-emerald-950/40 py-1.5 px-4 rounded-full border border-emerald-100 dark:border-emerald-900/40">
            Papan Klasemen Komunitas
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-neutral-800 dark:text-neutral-800 mt-4 mb-5">
            Zonasi Eco-Warrior Teraktif <br />
            <span className="text-emerald-500">Kumpulkan Daun & Bersaing!</span>
          </h2>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-sm sm:text-base">
            Saksikan peringkat para penunggu bumi dan pecinta kelola alam daerahmu. Kumpulkan poin Daun sebanyak mungkin dan catat namamu di singgasana lima pahlawan teratas!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          
          {/* LEFT CHASSIS: Registration and Streak status card */}
          <div className="md:col-span-4 flex flex-col gap-6">
            
            {/* Registration Box Form */}
            <div className="bg-emerald-50/50 dark:bg-emerald-950/10 rounded-3xl p-6 border border-emerald-100 dark:border-emerald-900/30 shadow-2xs">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={18} className="text-amber-500 fill-amber-400" />
                <h3 className="font-display font-black text-sm text-emerald-800 dark:text-emerald-400 uppercase tracking-wide">
                  GABUNG PAPAN SKOR
                </h3>
              </div>

              {!registered ? (
                <form onSubmit={handleRegisterUser} className="flex flex-col gap-4">
                  <p className="text-xs text-stone-500 dark:text-stone-400 leading-normal">
                    Daftarkan nama panggungmu sekarang untuk merekam perolehan poin Daun-mu secara permanen di papan klasemen komunitas kita!
                  </p>
                  <div>
                    <label className="text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 mb-1.5 block">
                      Nickname Ekologi
                    </label>
                    <input
                      type="text"
                      maxLength={18}
                      placeholder="Contoh: Andi Hijau Daun"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-white p-3.5 border-2 border-stone-200 hover:border-emerald-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 font-sans"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-duo-primary w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md border-b-4 border-emerald-700 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <UserPlus size={14} />
                    <span>Daftarkan Akun</span>
                  </button>
                </form>
              ) : (
                <div className="flex flex-col gap-4 text-left font-sans">
                  <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-emerald-100">
                    <UserAvatar avatar={currentUserFromStandings?.avatar || '🦖'} size="lg" />
                    <div>
                      <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest block leading-none">Registered Nickname</span>
                      <strong className="text-sm text-stone-800 leading-none">{username}</strong>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center text-xs text-stone-500">
                    <span>Rank Aktif Anda:</span>
                    <strong className="text-emerald-700 font-extrabold">
                      #{currentStandings.find(u => u.isCurrentUser)?.rank || '-'} dari {currentStandings.length}
                    </strong>
                  </div>

                  <div className="h-0.5 bg-stone-200 dark:bg-stone-800 border-b border-white dark:border-stone-900 border" />

                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 leading-normal">
                    <UserCheck className="size-4 text-emerald-500 shrink-0" />
                    <span>Akun tersambung! Klik Scan AI Sampah atau Modul Belajar untuk meningkatkan peringkatmu.</span>
                  </div>
                </div>
              )}
            </div>

            {/* Streak & Achievements mini card */}
            <div className="bg-stone-50 dark:bg-stone-900/40 p-6 rounded-3xl border border-stone-200 dark:border-stone-800">
              <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 mb-3 font-display font-extrabold text-sm uppercase tracking-wide">
                <Flame size={18} className="animate-pulse" fill="currentColor" />
                <span>ECO STREAK AKTIF</span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mb-4 leading-relaxed font-sans">
                Pelajari setidaknya satu modul belajar atau kumpulkan satu scan sampah harian berturut-turut demi melindungi kelestarian streak dan klaim bonus pengkali daun ganda.
              </p>
              <div className="bg-white dark:bg-stone-900 p-4.5 rounded-2xl flex items-center justify-between border dark:border-stone-800">
                <div>
                  <span className="text-2xl font-black text-stone-800 dark:text-stone-100 leading-none block">2 Hari</span>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 block uppercase font-bold tracking-wider">Streak Terjaga</span>
                </div>
                <div className="bg-orange-50 dark:bg-amber-950/20 text-orange-600 dark:text-amber-400 font-bold p-2 rounded-xl text-xs flex items-center justify-center border border-orange-100 dark:border-amber-900/40">
                  ⚡ 1.2x Boost
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT CHASSIS: Glorious Leaderboard Standings Table */}
          <div className="md:col-span-8 flex flex-col gap-3">
            
            {/* Search Input Bar */}
            <div className="relative flex items-center bg-stone-50 dark:bg-stone-900/40 p-1.5 rounded-2xl border border-stone-200 dark:border-stone-800 focus-within:ring-2 focus-within:ring-emerald-400 dark:focus-within:ring-emerald-700 transition-all shadow-3xs mb-1">
              <div className="pl-3.5 pr-2 flex items-center justify-center text-stone-600 dark:text-stone-300 shrink-0">
                <Search size={16} />
              </div>
              <input
                type="text"
                placeholder="Cari pejuang atau lencana (e.g. Bimo, Eco-Warrior)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border-0 py-2.5 px-1 rounded-xl text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-100 placeholder-stone-600 dark:placeholder-stone-400 focus:outline-none focus:ring-0 font-sans"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-2 mr-1 rounded-xl text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100/40 dark:hover:bg-stone-800/40 transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {searchQuery && (
              <div className="text-stone-600 dark:text-stone-300 text-[10px] font-extrabold uppercase tracking-widest px-2.5 flex justify-between select-none">
                <span>Daftar hasil pencarian</span>
                <span className="text-emerald-600 dark:text-emerald-400">{filteredStandings.length} pejuang ditemukan</span>
              </div>
            )}

            {/* Headers row */}
            <div className="hidden sm:grid grid-cols-12 px-6 py-2.5 text-[10px] font-black uppercase text-stone-600 dark:text-stone-300 tracking-widest border-b select-none">
              <span className="col-span-2">Peringkat</span>
              <span className="col-span-6">Nama Pejuang & Badge</span>
              <span className="col-span-2 text-center">Tingkat</span>
              <span className="col-span-2 text-right">Poin Daun</span>
            </div>

            {/* Leaderboard records map */}
            <div className="flex flex-col gap-2">
              <AnimatePresence>
                {filteredStandings.length > 0 ? (
                  filteredStandings.map((user, idx) => renderUserRow(user, idx))
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-12 px-4 bg-stone-50/40 dark:bg-stone-900/10 rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 select-none my-2"
                  >
                    <Search className="size-8 text-stone-300 dark:text-stone-600 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">Pejuang Eco-Warrior Tidak Ditemukan</p>
                    <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                      Cari dengan nama nickname lain atau lencana pencapaian.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* Sticky bottom highlight panel when current user is not in the filtered search outcomes */}
              {currentUserFromStandings && !isCurrentUserVisible && (
                <div className="mt-4 pt-4 border-t-2 border-dashed border-stone-200 dark:border-stone-800 pointer-events-none">
                  <div className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-widest mb-2.5 px-2 select-none flex items-center gap-1.5 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Peringkat Anda saat ini (Di luar hasil pencarian)</span>
                  </div>
                  {renderUserRow(currentUserFromStandings, 0, true)}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
