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
  getMeSession, 
  UserSession 
} from './services/apiService';

// Lazy load heavy interactive components to improve Initial Page Load on Mobile
const AuthModal = lazy(() => import('./components/AuthModal'));
const DashboardModal = lazy(() => import('./components/DashboardModal'));
import BottomNav from './components/BottomNav';
import { Sparkles, Download, X } from 'lucide-react';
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

  // Dark Mode Support Style State
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('sampahku_dark_mode');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Dynamic SQL Datastore States
  const [apiArticles, setApiArticles] = useState<any[]>([]);
  const [apiQuizzes, setApiQuizzes] = useState<any[]>([]);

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

  // Toggle Dark theme styling
  useEffect(() => {
    try {
      const el = document.documentElement;
      if (darkMode) {
        el.classList.add('dark');
        localStorage.setItem('sampahku_dark_mode', 'true');
      } else {
        el.classList.remove('dark');
        localStorage.setItem('sampahku_dark_mode', 'false');
      }
    } catch (e) {
      console.warn("Dark mode style toggling error", e);
    }
  }, [darkMode]);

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
  const fetchArticlesAndQuizzes = () => {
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
  };

  // Check login session on boot
  useEffect(() => {
    if (authToken) {
      getMeSession(authToken)
        .then(res => {
          if (res && res.user) {
            setCurrentUser(res.user);
            setUserScore(res.user.xp);
          }
        })
        .catch(err => {
          console.warn("Session checked invalid, cleaning tokens:", err);
          setAuthToken(null);
          setCurrentUser(null);
          localStorage.removeItem('sampahku_auth_token');
        });
    } else {
      setCurrentUser(null);
    }
  }, [authToken]);

  useEffect(() => {
    fetchArticlesAndQuizzes();
  }, []);

  // High-fidelity active section scroll spying helper with Throttling for Mobile Performance
  useEffect(() => {
    let ticking = false;
    const handleScrollSpy = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const sections = ['hero', 'fitur', 'scanner', 'edukasi', 'kuis', 'leaderboard'];
          // Use a more relaxed threshold for better mobile detection
          const scrollPosition = window.scrollY + (window.innerHeight * 0.4);

          for (const sectionId of sections) {
            const el = document.getElementById(sectionId);
            if (el) {
              const top = el.offsetTop;
              const height = el.offsetHeight;
              if (scrollPosition >= top && scrollPosition < top + height) {
                if (activeSection !== sectionId) {
                  setActiveSection(sectionId);
                }
                break;
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    // Initial check
    handleScrollSpy();
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, [activeSection]);

  const handleToggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const handleAuthSuccess = (token: string, user: UserSession) => {
    setAuthToken(token);
    setCurrentUser(user);
    setUserScore(user.xp);
    localStorage.setItem('sampahku_auth_token', token);
    setAuthModalOpen(false);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    localStorage.removeItem('sampahku_auth_token');
    setDashboardOpen(false);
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
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  };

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

      <div id="sampahku-applet" className="min-h-screen bg-stone-50 dark:bg-stone-950 select-none text-stone-800 dark:text-stone-150 font-sans antialiased flex flex-col justify-between selection:bg-emerald-100 no-scrollbar transition-colors duration-300 relative">
      
      {/* Absolute Ambient Background Layer - Optimized for Performance */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Soft glowing ambient circle 1 */}
        <motion.div 
          animate={!isMobile ? {
            x: [0, 80, -40, 0],
            y: [0, -90, 50, 0],
            scale: [1, 1.2, 0.9, 1],
          } : {}}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/4 -left-48 w-96 h-96 bg-emerald-100/15 dark:bg-emerald-900/5 rounded-full blur-3xl"
        />

        {/* Soft glowing ambient circle 2 */}
        <motion.div 
          animate={!isMobile ? {
            x: [0, -70, 60, 0],
            y: [0, 80, -60, 0],
            scale: [1, 0.85, 1.15, 1],
          } : {}}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-1/4 -right-48 w-96 h-96 bg-green-150/15 dark:bg-green-900/5 rounded-full blur-3xl"
        />

        {/* Drifting Leaves - Fewer on Mobile */}
        <motion.div
          initial={{ y: -50, x: "10vw", rotate: 0, opacity: 0 }}
          animate={{ 
            y: "110vh", 
            x: ["10vw", "15vw", "8vw", "12vw"],
            rotate: [0, 180, 360],
            opacity: [0, 0.4, 0.4, 0]
          }}
          transition={{
            duration: isMobile ? 22 : 18,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute text-xl pointer-events-none select-none left-0"
        >
          🍃
        </motion.div>

        {!isMobile && (
          <>
            <motion.div
              initial={{ y: -50, x: "85vw", rotate: 0, opacity: 0 }}
              animate={{ 
                y: "110vh", 
                x: ["85vw", "75vw", "80vw", "85vw"],
                rotate: [0, -180, -360],
                opacity: [0, 0.35, 0.35, 0]
              }}
              transition={{
                duration: 22,
                repeat: Infinity,
                ease: "linear",
                delay: 4
              }}
              className="absolute text-2xl pointer-events-none select-none left-0"
            >
              🌿
            </motion.div>

            <motion.div
              initial={{ y: -50, x: "40vw", rotate: 0, opacity: 0 }}
              animate={{ 
                y: "110vh", 
                x: ["40vw", "50vw", "45vw", "40vw"],
                rotate: [0, 90, 180],
                opacity: [0, 0.3, 0.3, 0]
              }}
              transition={{
                duration: 26,
                repeat: Infinity,
                ease: "linear",
                delay: 10
              }}
              className="absolute text-lg pointer-events-none select-none left-0"
            >
              ☘️
            </motion.div>
          </>
        )}
      </div>

      {/* Floating Header Navbar */}
      <Navbar 
        score={userScore} 
        activeSection={activeSection} 
        onNavigate={handleNavigationSpy} 
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenDashboard={() => setDashboardOpen(true)}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />

      {/* Main Single Page Sections */}
      <main className="flex-1 w-full flex flex-col">
        {/* Hero Landing */}
        <Hero onStartAction={handleNavigationSpy} />

        {/* Feature Highlights Bento info */}
        <Features onStartAction={handleNavigationSpy} />

        {/* Gemini powered Live AI Waste Scanner */}
        <AIScanner onAddPoints={handleAddPoints} token={authToken} />

        {/* Interactive E-Learn Module Center */}
        <EduHub 
          onAddPoints={handleAddPoints} 
          completedArticles={completedArticles} 
          onCompleteArticle={handleCompleteArticle} 
          apiArticles={apiArticles}
          token={authToken}
          user={currentUser}
          onUpdateUser={handleUpdateSuccess}
        />

        {/* Gamified Retro Eco-quiz box panel */}
        <Quiz onAddPoints={handleAddPoints} apiQuizzes={apiQuizzes} />

        {/* Community Leaderboard Arena stand */}
        <Leaderboard userScore={userScore} />
      </main>

      {/* Interactive Clean Footer element */}
      <Footer />

      {/* Mobile Bottom Navigation Bar (PWA Premium Style) */}
      <BottomNav
        activeSection={activeSection}
        onNavigate={handleNavigationSpy}
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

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
                  <h4 className="font-display font-extrabold text-sm text-stone-800 dark:text-stone-200 leading-tight">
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
          />
        </Suspense>
      )}
    </div>
    </>
  );
}

