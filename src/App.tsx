/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import AIScanner from './components/AIScanner';
import EduHub from './components/EduHub';
import Quiz from './components/Quiz';
import Leaderboard from './components/Leaderboard';
import Footer from './components/Footer';
import { playCutePop } from './lib/audioService';

// Dynamic Fullstack Database Services
import { 
  getArticlesFromDb, 
  getQuizzesFromDb, 
  addPointsToDb, 
  getNotificationsFromDb,
  markNotificationAsReadInDb,
  UserSession 
} from './services/apiService';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

// Lazy load heavy interactive components to improve Initial Page Load on Mobile
const AuthModal = lazy(() => import('./components/AuthModal'));
const DashboardModal = lazy(() => import('./components/DashboardModal'));
import BottomNav from './components/BottomNav';
import { Sparkles, Download, X, Swords, UserPlus, Trophy, Bell } from 'lucide-react';
import IntroSplash from './components/IntroSplash';

export default function App() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const [userScore, setUserScore] = useState(() => {
    try {
      const saved = localStorage.getItem('sampahku_user_score');
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });

  const [completedArticles, setCompletedArticles] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sampahku_completed_articles');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeSection, setActiveSection] = useState('hero');
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('sampahku_splash_shown') !== 'true';
    } catch (_) {
      return true;
    }
  });

  // Secure User Auth Session States
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('sampahku_auth_token');
    } catch {
      return null;
    }
  });
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);

  // Deep linking starting tabs for the DashboardModal
  const [dashboardInitialTab, setDashboardInitialTab] = useState<"progress" | "badges" | "scans" | "saved" | "friends" | "admin" | undefined>(undefined);
  const [dashboardInitialFriendsTab, setDashboardInitialFriendsTab] = useState<"feed" | "list" | "leaderboard" | "challenges" | undefined>(undefined);
  
  // Real-time toast state tracking
  const [shownNotifIds, setShownNotifIds] = useState<Set<string>>(() => new Set());
  const [liveToasts, setLiveToasts] = useState<any[]>([]);

  // Dark Mode Support Style State (deactivated for pure clean light/soft-gray theme)
  const [darkMode] = useState(false);

  // Dynamic SQL Datastore States
  const [apiArticles, setApiArticles] = useState<any[]>([]);
  const [apiQuizzes, setApiQuizzes] = useState<any[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  // Progressive Web App (PWA) Install Prompt States
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  // PWA beforeinstallprompt lifecycle listener
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const hasDismissed = localStorage.getItem('sampahku_pwa_dismissed') === 'true';
      if (!hasDismissed) {
        setShowInstallPrompt(true);
      }
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installation outcome: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallPrompt(false);
  };

  const handleDismissInstall = () => {
    setShowInstallPrompt(false);
    localStorage.setItem('sampahku_pwa_dismissed', 'true');
  };

  // PWA Native Push/Local Notification Trigger Helper
  const triggerLocalNotification = (title: string, body: string) => {
    try {
      if ('Notification' in window) {
        if (Notification.permission === 'granted') {
          navigator.serviceWorker.ready.then((registration) => {
            registration.showNotification(title, {
              body,
              icon: '/icons/icon.svg',
              badge: '/icons/icon.svg',
            });
          });
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission().then((permission) => {
            if (permission === 'granted') {
              triggerLocalNotification(title, body);
            }
          });
        }
      }
    } catch (e) {
      console.warn("Notification system error: ", e);
    }
  };

  // Maintain clean startup light mode styling
  useEffect(() => {
    try {
      const el = document.documentElement;
      el.classList.remove('dark');
      localStorage.setItem('sampahku_dark_mode', 'false');
    } catch (e) {
      console.warn("Light mode styling error", e);
    }
  }, []);

  // Sync state to local storage safely
  useEffect(() => {
    try {
      localStorage.setItem('sampahku_user_score', userScore.toString());
    } catch (e) {
      console.warn("Storage sync issues:", e);
    }
  }, [userScore]);

  useEffect(() => {
    try {
      localStorage.setItem('sampahku_completed_articles', JSON.stringify(completedArticles));
    } catch (e) {
      console.warn("Storage sync issues:", e);
    }
  }, [completedArticles]);

  // Load articles & quizzes from the SQLite database
  const fetchArticlesAndQuizzes = useCallback(() => {
    getArticlesFromDb()
      .then(res => {
        if (res && res.length > 0) setApiArticles(res);
      })
      .catch(err => console.error("Could not fetch sync database articles:", err));

    getQuizzesFromDb()
      .then(res => {
        if (res && res.length > 0) setApiQuizzes(res);
      })
      .catch(err => console.error("Could not fetch sync database quizzes:", err));
  }, []);

  useEffect(() => {
    fetchArticlesAndQuizzes();
  }, [fetchArticlesAndQuizzes]);

  // Check login session with Firebase Listener
  useEffect(() => {
    // Backup finish signal to prevent infinite loading if Firebase hangs
    const safetyTimeout = setTimeout(() => {
      setIsInitializing(false);
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // Fetch profile with a timeout-like behavior or just let it try
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserSession;
            console.log("[Auth] Session recovered for:", userData.username);
            setCurrentUser(userData);
            setUserScore(userData.xp);
            const token = await firebaseUser.getIdToken();
            setAuthToken(token);
            localStorage.setItem('sampahku_auth_token', token);
          } else {
            console.warn("[Auth] Firebase user exists but Firestore profile missing.");
          }
        } else {
          setCurrentUser(null);
          setAuthToken(null);
          localStorage.removeItem('sampahku_auth_token');
        }
      } catch (err) {
        console.error("Firebase session sync error:", err);
      } finally {
        clearTimeout(safetyTimeout);
        setIsInitializing(false);
      }
    });

    return () => {
      unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, []);

  // Live Notifications Poller for Duel Challenges & Friend Requests
  useEffect(() => {
    if (!authToken || !currentUser) {
      setLiveToasts([]);
      return;
    }

    const checkFreshNotifications = async () => {
      try {
        const notifs = await getNotificationsFromDb(authToken);
        const unread = notifs.filter(n => !n.read);
        
        setShownNotifIds(prev => {
          const nextSet = new Set(prev);
          const freshToasts: any[] = [];

          unread.forEach(n => {
            if (!nextSet.has(n.id)) {
              nextSet.add(n.id);
              freshToasts.push(n);
            }
          });

          if (freshToasts.length > 0) {
            playCutePop();
            setLiveToasts(curr => {
              const uniqueNew = freshToasts.filter(ft => !curr.some(c => c.id === ft.id));
              return [...curr, ...uniqueNew];
            });
          }

          return nextSet;
        });
      } catch (err) {
        console.warn("Gagal mengecek notifikasi berkala:", err);
      }
    };

    checkFreshNotifications();

    // Check every 6 seconds for high responsiveness while keeping reads optimized
    const interval = setInterval(checkFreshNotifications, 6000);
    return () => clearInterval(interval);
  }, [authToken, currentUser]);

  const handleToastClick = async (notif: any) => {
    try {
      if (authToken) {
        await markNotificationAsReadInDb(authToken, notif.id);
      }
    } catch (_) {}

    setLiveToasts(prev => prev.filter(t => t.id !== notif.id));

    // Deep link directly to the correct friends/social duel tab
    setDashboardInitialTab("friends");
    if (notif.type?.includes("CHALLENGE") || notif.title?.includes("⚔️") || notif.title?.includes("Tantangan")) {
      setDashboardInitialFriendsTab("challenges");
    } else {
      setDashboardInitialFriendsTab("feed");
    }
    setDashboardOpen(true);
  };

  const handleDismissToast = async (notifId: string) => {
    try {
      if (authToken) {
        await markNotificationAsReadInDb(authToken, notifId);
      }
    } catch (_) {}
    setLiveToasts(prev => prev.filter(t => t.id !== notifId));
  };

  const handleOpenDashboardFromMenu = (tab?: "progress" | "friends" | "badges" | "scans" | "saved" | "admin") => {
    setDashboardInitialTab(tab || "progress");
    setDashboardInitialFriendsTab(undefined);
    setDashboardOpen(true);
  };

  const handleToggleDarkMode = () => {
    // No-op. Permanently in clean white / soft gray eco-tech mode.
  };

  const handleAuthSuccess = (token: string, user: UserSession) => {
    setAuthToken(token);
    setCurrentUser(user);
    setUserScore(user.xp);
    localStorage.setItem('sampahku_auth_token', token);
    setAuthModalOpen(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setAuthToken(null);
      setCurrentUser(null);
      localStorage.removeItem('sampahku_auth_token');
      setDashboardOpen(false);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleUpdateSuccess = (updatedUser: UserSession) => {
    setCurrentUser(updatedUser);
    setUserScore(updatedUser.xp);
  };

  const handleAddPoints = async (amount: number) => {
    setUserScore(prev => prev + amount);
    if (authToken) {
      try {
        const oldLevel = currentUser?.level || 1;
        const updateRes = await addPointsToDb(authToken, amount);
        if (updateRes && updateRes.user) {
          const newLevel = updateRes.user.level;
          setCurrentUser(updateRes.user);
          
          if (newLevel > oldLevel) {
            triggerLocalNotification(
              'Naik Tingkat! 🎉', 
              `Selamat! Anda berhasil mencapai Level ${newLevel}! Teruskan menyortir sampah.`
            );
          } else {
            triggerLocalNotification(
              'Daun Poin Diperoleh! 🍃', 
              `Anda mendapatkan +${amount} Daun Poin! Total: ${updateRes.user.xp} Daun.`
            );
          }
        }
      } catch (err) {
        console.warn("Could not save XP: ", err);
      }
    } else {
      triggerLocalNotification(
        'Poin Ditambah Offline! 🍃', 
        `Anda mendapatkan +${amount} Daun Poin! Hubungkan akun Anda untuk menyimpan kemajuan secara permanen.`
      );
    }
  };

  const handleCompleteArticle = (id: string) => {
    if (!completedArticles.includes(id)) {
      setCompletedArticles(prev => [...prev, id]);
    }
  };

  const handleNavigationSpy = (sectionId: string) => {
    playCutePop();
    setActiveSection(sectionId);
    // Smooth scroll for internal desktop accessibility if needed, but primary is state change
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveSection = () => {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="flex-1 w-full flex flex-col"
        >
          {activeSection === 'hero' && <Hero onStartAction={handleNavigationSpy} />}
          
          {(activeSection === 'fitur' || activeSection === 'features') && (
            <Features onStartAction={handleNavigationSpy} />
          )}

          {activeSection === 'scanner' && (
            <AIScanner onAddPoints={handleAddPoints} token={authToken} />
          )}

          {activeSection === 'edukasi' && (
            <EduHub 
              onAddPoints={handleAddPoints} 
              completedArticles={completedArticles} 
              onCompleteArticle={handleCompleteArticle} 
              apiArticles={apiArticles}
              token={authToken}
              user={currentUser}
              onUpdateUser={handleUpdateSuccess}
            />
          )}

          {activeSection === 'kuis' && (
            <Quiz onAddPoints={handleAddPoints} apiQuizzes={apiQuizzes} />
          )}

          {activeSection === 'leaderboard' && (
            <Leaderboard userScore={userScore} />
          )}
        </motion.div>
      </AnimatePresence>
    );
  };

  if (isInitializing && !showSplash) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-900 flex flex-col items-center justify-center transition-colors duration-300">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="size-12 border-4 border-emerald-500 border-t-transparent rounded-full mb-4"
        />
        <p className="text-stone-500 font-bold animate-pulse text-sm">Menyiapkan ekosistem...</p>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <IntroSplash 
            authToken={authToken}
            currentUser={currentUser}
            onAuthSuccess={handleAuthSuccess}
            onComplete={() => {
              try {
                sessionStorage.setItem('sampahku_splash_shown', 'true');
              } catch (_) {}
              setShowSplash(false);
            }} 
          />
        )}
      </AnimatePresence>

      <div id="sampahku-applet" className="min-h-screen bg-[#f5f7f5] select-none text-stone-800 font-sans antialiased flex flex-col justify-between selection:bg-emerald-100 no-scrollbar overflow-x-hidden transition-colors duration-300 relative">
      
      {/* Absolute Ambient Background Layer - Optimized for Performance */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Futuristic Grid Pattern Overlay */}
        <div className="absolute inset-0 eco-grid-pattern opacity-100 mix-blend-normal pointer-events-none" />

        {/* Premium Fine Noise Texture Overlay */}
        <div className="absolute inset-0 eco-noise-overlay pointer-events-none" />

        {/* Ambient Radial Color Glows */}
        <div className="absolute inset-0 eco-ambient-radial animated-ambient-shift pointer-events-none opacity-90" />

        {/* Blurred Huge Ambient Glow Spheres (Slow Cinematic Motion) */}
        {!isMobile && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
            <motion.div
              animate={{
                x: [0, 45, -25, 0],
                y: [0, -50, 30, 0],
                scale: [1, 1.08, 0.95, 1],
              }}
              transition={{
                duration: 25,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute top-[-10%] left-[15%] w-[450px] h-[450px] rounded-full bg-emerald-400/10 filter blur-[100px] pointer-events-none"
            />
            <motion.div
              animate={{
                x: [0, -55, 35, 0],
                y: [0, 40, -45, 0],
                scale: [1, 0.92, 1.06, 1],
              }}
              transition={{
                duration: 30,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] rounded-full bg-green-300/10 filter blur-[120px] pointer-events-none"
            />
            <motion.div
              animate={{
                scale: [0.95, 1.05, 0.98, 0.95],
                opacity: [0.35, 0.55, 0.45, 0.35],
              }}
              transition={{
                duration: 20,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-emerald-300/8 filter blur-[95px] pointer-events-none"
            />
          </div>
        )}

        {/* Elegant Floating Eco Particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
          {/* Particle 1 */}
          <motion.div
            animate={{
              y: [0, -100, 0],
              x: [0, 30, 0],
              opacity: [0.2, 0.7, 0.2],
            }}
            transition={{
              duration: 18,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute top-[15%] left-[20%] w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-300 blur-[0.5px] shadow-[0_0_8px_rgba(52,211,153,0.5)]"
          />
          {/* Particle 2 */}
          <motion.div
            animate={{
              y: [0, -150, 0],
              x: [0, -40, 0],
              opacity: [0.1, 0.6, 0.1],
            }}
            transition={{
              duration: 24,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 2,
            }}
            className="absolute top-[60%] left-[80%] w-3 h-3 rounded-full bg-green-400 dark:bg-emerald-400 blur-[0.5px] shadow-[0_0_10px_rgba(16,185,129,0.4)]"
          />
          {/* Particle 3 */}
          <motion.div
            animate={{
              y: [0, -75, 0],
              x: [0, 20, 0],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 15,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 5,
            }}
            className="absolute top-[40%] left-[10%] w-1.5 h-1.5 rounded-full bg-emerald-300 dark:bg-green-300 shadow-[0_0_6px_rgba(16,185,129,0.5)]"
          />
          {/* Particle 4 */}
          <motion.div
            animate={{
              y: [0, -125, 0],
              x: [0, -25, 0],
              opacity: [0.2, 0.7, 0.2],
            }}
            transition={{
              duration: 21,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 8,
            }}
            className="absolute top-[80%] left-[30%] w-2.5 h-2.5 rounded-full bg-green-500/80 dark:bg-emerald-300/60 blur-[0.5px] shadow-[0_0_8px_rgba(16,185,129,0.3)]"
          />
          {/* Particle 5 */}
          <motion.div
            animate={{
              y: [0, -110, 0],
              x: [0, 40, 0],
              opacity: [0.15, 0.65, 0.15],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 4,
            }}
            className="absolute top-[30%] right-[15%] w-2 h-2 rounded-full bg-emerald-400 dark:bg-green-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]"
          />
        </div>
      </div>

      {/* Floating Header Navbar */}
      <Navbar 
        score={userScore} 
        activeSection={activeSection} 
        onNavigate={handleNavigationSpy} 
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenDashboard={() => handleOpenDashboardFromMenu()}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />

      {/* Main Single Page Sections using Tabbed Motion Rendering */}
      <main className="flex-1 w-full flex flex-col pt-20 pb-24 md:pb-12 h-full">
        {renderActiveSection()}
      </main>

      {/* Interactive Clean Footer element */}
      <Footer />

      {/* Mobile Bottom Navigation Bar (PWA Premium Style) */}
      <BottomNav
        activeSection={activeSection}
        onNavigate={handleNavigationSpy}
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenDashboard={() => handleOpenDashboardFromMenu()}
      />

      {/* Real-time Push Alert/Toast Notification System (Compact & Elegant) */}
      <div className="fixed top-4 right-4 z-50 pointer-events-none flex flex-col gap-3 w-full max-w-sm px-4 sm:px-0">
        <AnimatePresence>
          {liveToasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 50, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="pointer-events-auto bg-white/95 dark:bg-stone-900/95 backdrop-blur-md rounded-2xl p-4 shadow-[0_12px_30px_rgba(0,0,0,0.12)] border border-emerald-500/25 dark:border-emerald-500/40 shrink-0 flex items-start gap-3 cursor-pointer hover:border-emerald-550 hover:shadow-lg transition-all duration-200"
              onClick={() => handleToastClick(toast)}
            >
              <div className="flex items-center justify-center bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 p-2 rounded-xl shrink-0">
                {toast.type?.includes("CHALLENGE") ? (
                  <Swords size={18} className="animate-pulse" />
                ) : toast.type === "FRIEND_REQUEST" ? (
                  <UserPlus size={18} />
                ) : toast.type === "CHALLENGE_ACCEPTED" || toast.type === "FRIEND_ACCEPTED" ? (
                  <Trophy size={18} className="text-amber-500" />
                ) : (
                  <Bell size={18} />
                )}
              </div>
              
              <div className="flex-1 min-w-0 pr-1">
                <h4 className="font-sans font-bold text-xs text-stone-800 dark:text-stone-800 leading-none mb-1">
                  {toast.title}
                </h4>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 font-sans leading-relaxed truncate-2-lines">
                  {toast.message}
                </p>
                <span className="text-[9px] text-emerald-600 font-extrabold tracking-tight mt-1 inline-block animate-pulse">
                  Ketuk untuk membalas duel ⚔️
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDismissToast(toast.id);
                }}
                className="bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-500 p-1 rounded-lg shrink-0 transition cursor-pointer"
              >
                <X size={12} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Modern PWA Install App Overlay Card */}
      <AnimatePresence>
        {showInstallPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-24 right-4 z-50 w-[92%] sm:w-85 bg-white dark:bg-stone-900 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.15)] border border-stone-200/60 dark:border-stone-800 p-4 shrink-0 flex flex-col gap-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400">
                  <Sparkles size={20} className="animate-pulse" />
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-sm text-stone-800 dark:text-stone-800 leading-tight">
                    Pasang Aplikasi SampahKu!
                  </h4>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 leading-normal">
                    Dapatkan akses offline instan & rute pintas di layar utama Anda.
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismissInstall}
                className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 dark:text-stone-500 transition-colors pointer-events-auto cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDismissInstall}
                className="flex-1 py-1.5 text-xs font-bold text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleInstallPWA}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 shadow-md text-white py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Download size={14} />
                <span>Pasang</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User Session Auth Modal Dialog */}
      <Suspense fallback={null}>
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      </Suspense>

      {/* Gamified User Dashboard Modals with XP/Streaks, and Administrator Tab */}
      {authToken && currentUser && (
        <Suspense fallback={null}>
          <DashboardModal
            isOpen={dashboardOpen}
            onClose={() => setDashboardOpen(false)}
            user={currentUser}
            token={authToken}
            onUpdateUser={handleUpdateSuccess}
            onLogout={handleLogout}
            allArticles={apiArticles}
            onRefreshArticles={fetchArticlesAndQuizzes}
            initialTab={dashboardInitialTab}
            initialFriendsTab={dashboardInitialFriendsTab}
          />
        </Suspense>
      )}
    </div>
    </>
  );
}

