import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { execSync } from "child_process";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { GoogleGenAI, Type } from "@google/genai";
import { OAuth2Client } from "google-auth-library";

let prisma = new PrismaClient();
const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "sampahku-super-secret-key-xyz-123";
const BOOTSTRAP_ADMIN_EMAIL = "nanascantiiibgt@gmail.com";

const getOAuth2Config = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  
  if (!clientId || !clientSecret) {
    console.error("[Auth] ❌ CRITICAL: GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is missing from process.env!");
    console.log("[Auth] Current environment keys available:", Object.keys(process.env).join(", "));
    return null;
  }
  return { clientId, clientSecret };
};

const getOAuth2Client = (redirectUri?: string) => {
  const config = getOAuth2Config();
  if (!config) return null;
  return new OAuth2Client(config.clientId, config.clientSecret, redirectUri);
};

const getRedirectUri = (req?: express.Request) => {
  // 1. If we have a request, use it to detect the real URL being used by the browser
  if (req) {
    let proto = req.headers['x-forwarded-proto'] || (req.get('host')?.includes('localhost') ? 'http' : 'https');
    if (Array.isArray(proto)) proto = proto[0];

    let host = req.headers['x-forwarded-host'] || req.get('host') || "";
    if (Array.isArray(host)) host = host[0];
    
    // Handle proxy comma-separated hosts
    if (host.includes(',')) {
      host = host.split(',')[0].trim();
    }

    // CRITICAL: Google OAuth is very strict about ports.
    // In our environment, the external URL NEVER uses port 3000.
    // If the host has :3000, we MUST strip it for the redirect URI if it's a .run.app domain.
    if (host.includes('.run.app') && host.includes(':')) {
      host = host.split(':')[0];
    }

    // Force HTTPS for cloud deployments
    if (host.includes('.run.app')) {
      proto = 'https';
    }
    
    const uri = `${proto}://${host}/api/auth/google/callback`;
    console.log(`[Auth] 🔗 Using Redirect URI: ${uri}`);
    return uri;
  }

  // 2. Fallback to hardcoded URL if no request context
  const baseUrl = process.env.APP_URL || "https://ais-dev-ru7cf7g5xgx7pelruki7ez-20827097454.asia-southeast1.run.app";
  const cleanBase = baseUrl.replace(/\/$/, '').replace(/^http:/, 'https:');
  return `${cleanBase}/api/auth/google/callback`;
};

// AI Client Initialization with Telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

console.log("=========================================");
console.log("🦾 AI SYSTEM INITIALIZATION");
console.log(`🔹 API KEY PRESENT: ${!!process.env.GEMINI_API_KEY}`);
console.log(`🔹 PREFERRED MODEL: gemini-3-flash-preview`);
console.log("=========================================");

// Ensure SQLite has Write-Ahead Logging (WAL) enabled for great concurrency and robust corruption-prevention
async function seedBuddyUsers() {
  try {
    const buddies = [
      { username: "rizky", email: "rizky@sampahku.id", hash: "bcrypt_dummy", avatar: "🐼", xp: 680, level: 7, streak: 4 },
      { username: "nadia", email: "nadia@sampahku.id", hash: "bcrypt_dummy", avatar: "🐯", xp: 950, level: 10, streak: 12 },
      { username: "aldi", email: "aldi@sampahku.id", hash: "bcrypt_dummy", avatar: "🐨", xp: 420, level: 5, streak: 3 },
    ];

    for (const b of buddies) {
      const existingUser = await prisma.user.findUnique({ where: { username: b.username } });
      if (!existingUser) {
        const createdUser = await prisma.user.create({
          data: {
            username: b.username,
            email: b.email,
            password: b.hash,
            avatar: b.avatar,
            xp: b.xp,
            level: b.level,
            streak: b.streak,
          },
        });

        // Seed details specifically requested by the user
        if (b.username === "rizky") {
          await prisma.socialActivity.create({
            data: {
              userId: createdUser.id,
              activityType: "COMPLETED_QUIZ",
              details: "menyelesaikan 3 kuis eco 🌱",
              points: 45,
            },
          });
        } else if (b.username === "nadia") {
          await prisma.socialActivity.create({
            data: {
              userId: createdUser.id,
              activityType: "LEVELUP",
              details: "mencapai level 10 🔥",
              points: 0,
            },
          });
        } else if (b.username === "aldi") {
          await prisma.socialActivity.create({
            data: {
              userId: createdUser.id,
              activityType: "BADGE_UNLOCKED",
              details: "membuka lencana Recycling Hero ♻️",
              points: 100,
            },
          });
        }
      }
    }
  } catch (err) {
    console.error("Failed to seed buddy users:", err);
  }
}

async function checkAndOptimizeDb() {
  try {
    // Try to set WAL journal mode for SQLite to make it highly concurrent and prevent corruption
    await prisma.$queryRawUnsafe('PRAGMA journal_mode=WAL;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout=5000;');
    
    // Perform a test lookup to verify database integrity
    await prisma.user.count();
    console.log("Database connection & integrity verification succeeded with WAL mode enabled.");
    
    // Seed our social companions
    await seedBuddyUsers();
  } catch (error: any) {
    const errorStr = String(error.message || error);
    console.warn("Database integrity test failed. Error detailed:", errorStr);
    
    if (
      errorStr.includes("malformed") || 
      errorStr.includes("database disk image is malformed") ||
      errorStr.includes("ConnectorError") ||
      errorStr.includes("SqliteError")
    ) {
      console.error("====== DATABASE CORRUPTION DETECTED! INITIATING AUTOMATIC SELF-HEALING RECOVERY ======");
      try {
        // Disconnect current client
        await prisma.$disconnect();
        
        // Define paths to database files
        const dbPath = path.join(process.cwd(), "prisma", "dev.db");
        const walPath = path.join(process.cwd(), "prisma", "dev.db-wal");
        const shmPath = path.join(process.cwd(), "prisma", "dev.db-shm");
        
        // Safely remove corrupted database file and logs
        if (fs.existsSync(dbPath)) {
          fs.unlinkSync(dbPath);
          console.log("Successfully removed corrupted dev.db file.");
        }
        if (fs.existsSync(walPath)) {
          fs.unlinkSync(walPath);
          console.log("Successfully removed corrupted dev.db-wal log file.");
        }
        if (fs.existsSync(shmPath)) {
          fs.unlinkSync(shmPath);
          console.log("Successfully removed corrupted dev.db-shm shared file.");
        }
        
        // Programmatically recreate the database using Prisma DB push command
        console.log("Re-pushing schema to regenerate a clean SQLite database...");
        execSync("npx -y prisma db push", { stdio: "inherit" });
        console.log("Database successfully regenerated!");
        
        // Re-instantiate the Prisma client
        prisma = new PrismaClient();
        
        // Enable WAL on the fresh database
        await prisma.$queryRawUnsafe('PRAGMA journal_mode=WAL;');
        await prisma.$queryRawUnsafe('PRAGMA busy_timeout=5000;');
        console.log("WAL mode configured on fresh database.");
      } catch (recoverErr) {
        console.error("Fatal failure trying to self-heal and regenerate SQLite database:", recoverErr);
        throw recoverErr;
      }
    } else {
      // Re-throw if it is an unrelated, unrecoverable query error
      throw error;
    }
  }
}

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Standard secure headers & CSP configuration (respecting development iframe parameters but securing external vectors)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  
  // High-Security CSP layout allowing Vite assets, Google fonts, media sources, and secure connections
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self' https: http:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: http:; style-src 'self' 'unsafe-inline' https: http:; img-src 'self' data: https: http: blob:; font-src 'self' https: http: data:; connect-src 'self' https: http: wss: ws:;"
  );

  // Performance monitoring header (optional but good for tracking backend speed)
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 500) {
      console.log(`[Performance] ⏳ Slow request: ${req.method} ${req.originalUrl} took ${duration}ms`);
    }
  });

  next();
});

// Authentication Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token otentikasi tidak ditemukan" });
  }

  jwt.verify(token, JWT_SECRET, async (err: any, decoded: any) => {
    if (err) {
      return res.status(403).json({ message: "Sesi kedaluwarsa atau token tidak valid" });
    }
    
    try {
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          username: true,
          email: true,
          avatar: true,
          xp: true,
          level: true,
          streak: true,
          savedArticles: true,
          createdAt: true,
        }
      });

      if (!user) {
        return res.status(404).json({ message: "User tidak ditemukan" });
      }

      req.user = user;
      next();
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  });
};

// Check and maintain user daily streak on login
async function checkLoginStreak(userId: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;

    // We fetch the most recent activity dates to see if streak is still active
    const lastActivity = await prisma.socialActivity.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    if (!lastActivity) {
      if (user.streak !== 0) {
        await prisma.user.update({ where: { id: userId }, data: { streak: 0 } });
      }
      return;
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const lastActDay = new Date(lastActivity.createdAt);
    lastActDay.setHours(0, 0, 0, 0);

    const diffTime = todayStart.getTime() - lastActDay.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 1) { // If last activity was before yesterday, streak is broken
      await prisma.user.update({
        where: { id: userId },
        data: { streak: 0 }
      });
    }
  } catch (err) {
    console.error("Error verifying streak on login:", err);
  }
}

// Update streak dynamically when an activity completes (scan, quiz, article read)
async function updateDailyStreak(userId: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return 0;

    const activities = await prisma.socialActivity.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 2
    });

    // If there's only 1 activity, it's their first, streak is 1
    if (activities.length < 2) {
      await prisma.user.update({
        where: { id: userId },
        data: { streak: 1 }
      });
      return 1;
    }

    const currentAct = activities[0];
    const prevAct = activities[1];

    const currentDay = new Date(currentAct.createdAt);
    currentDay.setHours(0, 0, 0, 0);

    const prevDay = new Date(prevAct.createdAt);
    prevDay.setHours(0, 0, 0, 0);

    const diffTime = currentDay.getTime() - prevDay.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    let newStreak = user.streak;
    if (diffDays === 1) { // yesterday to today transition
      newStreak = user.streak + 1;
    } else if (diffDays > 1) { // streak broken
      newStreak = 1;
    } else if (diffDays === 0) { // multiple activities on the same day
      if (user.streak === 0) {
        newStreak = 1;
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { streak: newStreak }
    });

    return newStreak;
  } catch (err) {
    console.error("Error updating daily streak:", err);
    return 0;
  }
}

// Admin authentication gate
const authenticateAdmin = (req: any, res: any, next: any) => {
  authenticateToken(req, res, () => {
    if (req.user.email === BOOTSTRAP_ADMIN_EMAIL) {
      next();
    } else {
      res.status(403).json({ message: "Akses ditolak. Rute ini hanya khusus untuk Admin." });
    }
  });
};

// ==========================================
// SEEDING ON STARTUP
// ==========================================
async function seedDatabase() {
  try {
    const articleCount = await prisma.article.count();
    if (articleCount === 0) {
      const initialArticles = [
        {
          id: 'art_1',
          title: 'Mengenal Prinsip Modern 3R (Reduce, Reuse, Recycle)',
          category: 'Dasar',
          thumbnail: '♻️',
          content: JSON.stringify([
            'Konsep 3R adalah pilar nomor satu pelestarian bumi. Reduce bermakna meminimalkan potensi tumpukan sampah sejak awal—seperti membeli sabun curah, mengabaikan plastik pembungkus belanjaan ganda, atau menolak amplop fisik jika tersedia versi e-mail.',
            'Reuse bermakna memperpanjang siklus hidup sebuah benda sebelum dilabeli sampah. Botol bekas selai kaca dikeruk bersih untuk stoples bumbu dapur, atau pakaian kaos katun robek diubah fungsional menjadi lap dapur serat penyerap air.',
            'Recycle berada di urutan terendah dari ketiganya—ini adalah peremasan atau pelelehan material sintetis menjadi produk sekunder di pabrik. Kertas bekas dilumatkan menjadi bubur karton abu-abu baru, atau botol plastik jernih disulap menjadi benang polyester tekstil baju olahraga.',
            'Dengan mengikuti rantai tindakan ini dengan disiplin, kita mengompres pembuangan gas metana harian di TPA hingga 60% dan melestarikan cadangan minyak bumi mentah!'
          ])
        },
        {
          id: 'art_2',
          title: 'Bahaya Laten Mikroplastik di Laut dan Tubuh Kita',
          category: 'Plastik',
          thumbnail: '🥤',
          content: JSON.stringify([
            'Plastik sintetis tidak pernah benar-benar hancur menyuburkan tanah rimbun. Mereka mengalami fotodegradasi oleh panas terik matahari dan empasan arus ombak laut masif, mencerai-beraikan strukturnya menjadi partikel mungil di bawah 5 milimeter yang dinamai Mikroplastik.',
            'Biota laut kerdil seperti udang krill, ikan tongkol, hingga mamalia paus besar kerap salah mengira mikroplastik berkilau ini sebagai makanan plankton alami. Akibatnya, racun plastik bersirkulasi di sepanjang piramida rantai makanan lokal.',
            'Studi terbaru mengonfirmasi mikroplastik kini ikut ditemukan di dalam pembuluh darah, paru-paru, hingga ari-ari plasenta manusia akibat kita memakan garam meja kotor, seafood terkontaminasi, atau menghirup debu mikro sintetik.',
            'Langkah taktis kita: kurangi pemakaian plastik sekali pakai (kresek, sedotan, styrofoam), serahkan botol PET jernih ke mesin pengumpul digital (vending sampah), dan dukung kebijakan regulasi bebas plastik di kotamu!'
          ])
        },
        {
          id: 'art_3',
          title: 'Mengompos Sampah Organik Dapur Tanpa Bau & Ribet',
          category: 'Kompos',
          thumbnail: '🍃',
          content: JSON.stringify([
            'Hampir 50% limbah rumah tangga adalah sampah organik sisa makanan. Membiarkannya membusuk begitu saja dalam kantong plastik tertutup di TPA memicu pelepasan gas metana penyebab efek rumah kaca.',
            'Mengompos sebenarnya sangat mudah dan tidak berbau jika Anda memahami Formula Keseimbangan Unsur Hara Hijau dan Cokelat. Unsur Hijau (nitrogen tinggi) berupa potongan sisa sayur, daun hijau segar, ampas kopi pagi.',
            'Unsur Cokelat (karbon tinggi) berupa robekan kardus cokelat polos kering, serbuk gergaji kayu, sekam padi, atau dedaunan kering yang berguguran di halaman.',
            'Campur kedua komponen dengan rasio 1 bagian Unsur Hijau banding 2 bagian Unsur Cokelat ke dalam wadah komposter berpori udara. Berikan sedikit air agar lembap seperti spons peras, lalu aduk teratur seminggu sekali. Dalam 4-6 minggu, jadilah humus subur berbau tanah natural hutan hujan!'
          ])
        },
        {
          id: 'art_4',
          title: 'Upcycling: Kreasi Kerajinan Daur Ulang Estetik',
          category: 'Kreasi',
          thumbnail: '🎨',
          content: JSON.stringify([
            'Berbeda dari daur ulang biasa (recycling) yang umumnya menurunkan nilai material, Upcycling bertujuan meningkatkan nilai estetika hiasan dan fungsional benda limbah tersebut.',
            'Contohnya, sisa potongan kain perca kain perca katun dari penjahit baju dapat ditenun rapi menjadi kesed kaki dekoratif bergradasi warna bohemian-chic yang sangat digemari pasar dekor ruang.',
            'Palet kayu palet bekas gudang semen bisa diampelas mulus, dipernis mengilap, lalu dirakit kokoh menjadi rak gantung buku dinding berpola serat kayu rustik estetis.',
            'Mari latih kreativitasmu! Sebelum melempar kaleng makanan aluminium atau karton susu tebal ke tempat sampah, pikirkan peluang kreasi kerajinan estetik apa yang bisa kamu wujudkan bersama adik atau sahabat di akhir pekan.'
          ])
        }
      ];

      for (const art of initialArticles) {
        await prisma.article.create({ data: art });
      }
      console.log("Database seeded with default articles.");
    }

    const quizCount = await prisma.quiz.count();
    if (quizCount === 0) {
      const initialQuizzes = [
        {
          id: 'q_1',
          question: 'Bahan sisa konsumsi rumah tangga manakah yang digolongkan ke kelompok sampah Organik?',
          options: JSON.stringify([
            'Gelas botol sirup kaca tebal',
            'Sisa kulit jeruk manis & bonggol buah',
            'Kemasan aluminium foil bungkus snack',
            'Logam kaleng kornet korosif'
          ]),
          correctAnswer: 1,
          xpReward: 25
        },
        {
          id: 'q_2',
          question: 'Berapa tahunkah waktu yang tersita bumi demi memecah partikel botol plastik sekali pakai secara penuh?',
          options: JSON.stringify([
            'Sekitar 2 sampai 5 tahun',
            'Mencapai 450 - 500 tahun lamanya',
            'Kurang lebih 20 tahun lamanya',
            'Hanya perlu waktu 6 bulan di tanah kering'
          ]),
          correctAnswer: 1,
          xpReward: 25
        },
        {
          id: 'q_3',
          question: 'Wadah tong sampah berkode warna biru kering di fasilitas publik idealnya dimanfaatkan warga untuk menampung sampah apa?',
          options: JSON.stringify([
            'Kaca b3 bekas medis jarum suntik',
            'Sisa soto ayam basah dan kuah kelapa',
            'Lembaran kertas kering, kardus, dan karton paket',
            'Logam baterai dan kaleng racun serangga'
          ]),
          correctAnswer: 2,
          xpReward: 25
        },
        {
          id: 'q_4',
          question: 'Aksi memotong laju pemakaian plastik belanja sekali pakai dengan membawa tas guna ransel kanvas mandiri merepresentasikan tindakan ekologi...',
          options: JSON.stringify([
            'Recycle (Daur ulang material industrial)',
            'Re-create (Menciptakan bahan sintetis pengganti)',
            'Reduce (Pengurangan eksploitasi limbah primer)',
            'Replacement (Pembuangan limbah ke bak kota)'
          ]),
          correctAnswer: 2,
          xpReward: 25
        },
        {
          id: 'q_5',
          question: 'Baterai lithium jam dinding sisa kering atau neon tabung merkuri retak adalah sampah khusus B3 yang harus diserahkan kepada...',
          options: JSON.stringify([
            'Depo tong sampah hijau pupuk organik warga',
            'Tungku pembakaran terbuka halaman pemukiman',
            'Tempat pengumpulan khusus limbah beracun B3 kota',
            'Pabrik penyamakan kain perca sisa konveksi'
          ]),
          correctAnswer: 2,
          xpReward: 25
        }
      ];

      for (const qz of initialQuizzes) {
        await prisma.quiz.create({ data: qz });
      }
      console.log("Database seeded with default quizzes.");
    }

    const badgeCount = await prisma.badge.count();
    if (badgeCount === 0) {
      const initialBadges = [
        {
          id: "badge_1",
          name: "Inisiator Hijau",
          icon: "🌱",
          requirement: "Dapatkan total 50 Daun Poin"
        },
        {
          id: "badge_2",
          name: "Sobat Pilah",
          icon: "♻️",
          requirement: "Selesaikan setidaknya 1 kali Scan AI Sampah"
        },
        {
          id: "badge_3",
          name: "Akademisi Bumi",
          icon: "🧠",
          requirement: "Selesaikan kuis interaktif dengan nilai penuh"
        },
        {
          id: "badge_4",
          name: "Penjaga Rimba",
          icon: "🌲",
          requirement: "Dapatkan total 500 Daun Poin"
        }
      ];
      for (const badge of initialBadges) {
        await prisma.badge.create({ data: badge });
      }
      console.log("Database seeded with badges.");
    }
  } catch (e) {
    console.error("Database seeding exception:", e);
  }
}

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Register
app.post("/api/auth/register", async (req, res) => {
  const { username, email, password, avatar } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: "Semua kolom input wajib diisi." });
  }

  try {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ message: "Email atau Username sudah terdaftar" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username,
        email: email.toLowerCase(),
        password: hashedPassword,
        avatar: avatar || "🦊",
        xp: 0,
        level: 1,
        streak: 1,
      }
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "30d" });

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
        createdAt: user.createdAt,
        isAdmin: user.email === BOOTSTRAP_ADMIN_EMAIL
      },
      message: "Registrasi akun berhasil!"
    });
  } catch (e) {
    console.error("Register Error:", e);
    return res.status(500).json({ message: "Terjadi kesalahan internal pendaftaran" });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email dan password wajib diisi." });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return res.status(400).json({ message: "Akun tidak ditemukan. Silakan mendaftar." });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ message: "Kombinasi password Anda salah." });
    }

    // Dynamic streak preservation / check
    await checkLoginStreak(user.id);

    const finalUser = await prisma.user.findUnique({
      where: { id: user.id }
    }) || user;

    const token = jwt.sign({ userId: finalUser.id }, JWT_SECRET, { expiresIn: "30d" });

    return res.json({
      token,
      user: {
        id: finalUser.id,
        username: finalUser.username,
        email: finalUser.email,
        avatar: finalUser.avatar,
        xp: finalUser.xp,
        level: finalUser.level,
        streak: finalUser.streak,
        createdAt: finalUser.createdAt,
        isAdmin: finalUser.email === BOOTSTRAP_ADMIN_EMAIL
      },
      message: "Login sukses! Selamat datang kembali."
    });
  } catch (e) {
    console.error("Login Error:", e);
    return res.status(500).json({ message: "Gagal memproses permintaan login." });
  }
});

// Helper for debugging Auth
app.get("/api/auth/debug", (req, res) => {
  const currentUri = getRedirectUri(req);
  res.json({
    message: "Gunakan URI berikut untuk konfigurasi Google Cloud Console Anda.",
    authorized_redirect_uri: currentUri,
    app_url_env: process.env.APP_URL || "Not Set",
    headers: {
      host: req.headers.host,
      "x-forwarded-host": req.headers["x-forwarded-host"],
      "x-forwarded-proto": req.headers["x-forwarded-proto"]
    }
  });
});

// Google Login Integration (REAL OAUTH FLOW) - TEMPORARILY DISABLED
app.get("/api/auth/google/url", (req, res) => {
  return res.status(503).json({ 
    message: "Login Google sedang dalam pemeliharaan (maintenance). Silakan gunakan email dan password untuk masuk.",
    maintenance: true
  });
});

app.get(["/api/auth/google/callback", "/api/auth/google/callback/"], async (req, res) => {
  res.send(`
    <html>
      <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background: #fafaf9;">
        <div style="max-width: 400px; margin: 0 auto; background: white; padding: 30px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);">
           <h2 style="color: #0d9488;">Oops! Maintenance</h2>
           <p style="color: #57534e;">Login Google sedang maintenance. Anda akan diarahkan kembali ke aplikasi...</p>
           <script>
             setTimeout(() => { window.location.href = '/'; }, 3000);
           </script>
        </div>
      </body>
    </html>
  `);
});

// Forgot Password
app.post("/api/auth/forgot-password", async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({ message: "Harap ketik email dan password baru Anda." });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return res.status(404).json({ message: "Email ini belum terdaftar di database kami." });
    }

    const hashedNew = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedNew }
    });

    return res.json({ message: "Sandi akun berhasil disetel ulang. Silakan masuk!" });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menyetel ulang password." });
  }
});

// Me Session
app.get("/api/auth/me", authenticateToken, (req: any, res) => {
  return res.json({
    user: {
      ...req.user,
      isAdmin: req.user.email === BOOTSTRAP_ADMIN_EMAIL
    }
  });
});


// ==========================================
// ARTICLES & BULK BOOKMARKS API
// ==========================================

// Get All Articles with optional title / category filter
app.get("/api/articles", async (req, res) => {
  const { search, category } = req.query;
  try {
    let whereConfig: any = {};
    if (search) {
      whereConfig.title = { contains: String(search) };
    }
    if (category && category !== "Semua") {
      whereConfig.category = String(category);
    }

    const databaseArticles = await prisma.article.findMany({
      where: whereConfig,
      orderBy: { createdAt: "desc" }
    });

    // Parse string content array to native Array
    const mapped = databaseArticles.map(a => ({
      ...a,
      content: JSON.parse(a.content)
    }));

    return res.json(mapped);
  } catch (e) {
    return res.status(500).json({ message: "Gagal memuat daftar artikel." });
  }
});

// Create a new article generated dynamically or by an admin
app.post("/api/articles", async (req, res) => {
  const { title, content, thumbnail, category } = req.body;
  if (!title || !content || !category) {
    return res.status(400).json({ message: "Parameter input artikel tidak lengkap." });
  }
  try {
    const article = await prisma.article.create({
      data: {
        title,
        content: typeof content === 'string' ? content : JSON.stringify(content),
        thumbnail: thumbnail || "♻️",
        category
      }
    });
    return res.status(201).json({
      ...article,
      content: JSON.parse(article.content)
    });
  } catch (e) {
    console.error("Gagal menyimpan artikel baru:", e);
    return res.status(500).json({ message: "Gagal menyimpan artikel baru ke database." });
  }
});

// ==========================================
// USER DASHBOARD / GAMIFICATION ACTIONS
// ==========================================

// Add Points / XP and Sync progression
app.post("/api/user/add-points", authenticateToken, async (req: any, res) => {
  const { points } = req.body;
  if (!points || typeof points !== "number") {
    return res.status(400).json({ message: "Poin harus dalam bentuk angka" });
  }

  try {
    const newXP = req.user.xp + points;
    const newLevel = Math.max(1, Math.floor(newXP / 100) + 1);

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        xp: newXP,
        level: newLevel,
      }
    });

    // Level up check popup notification logic
    const leveledUp = newLevel > req.user.level;

    // Track challenges progress for XP accumulation
    await trackChallengeProgress(req.user.id, "XP_RACE", points);
    if (points >= 15) {
      await trackChallengeProgress(req.user.id, "QUIZ", 1);
    }

    // Log this learning event on Social Activity Feed
    try {
      await prisma.socialActivity.create({
        data: {
          userId: req.user.id,
          activityType: points >= 15 ? "COMPLETED_QUIZ" : "LEVELUP",
          details: points >= 15 
            ? `menyelesaikan kuis pembelajaran dan meraih +${points} Daun Poin! 🌟`
            : `membaca materi edukasi dan memanen +${points} Daun Poin! 🌿`,
          points
        }
      });

      if (leveledUp) {
        await prisma.socialActivity.create({
          data: {
            userId: req.user.id,
            activityType: "LEVELUP",
            details: `hebat! Naik tingkat ke Level ${newLevel}! Pejuang lingkungan sejati! 🥳🌻`,
            points: 0
          }
        });
      }
    } catch (socialErr) {
      console.error("Failed to create social activity log on add-points:", socialErr);
    }

    // Update and calculate correct streak dynamically
    const finalStreak = await updateDailyStreak(req.user.id);
    await trackChallengeProgress(req.user.id, "STREAK", finalStreak);

    return res.json({
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        xp: updatedUser.xp,
        level: updatedUser.level,
        streak: finalStreak,
        createdAt: updatedUser.createdAt,
        isAdmin: updatedUser.email === BOOTSTRAP_ADMIN_EMAIL
      },
      leveledUp,
      message: leveledUp 
        ? `Selamat! Anda berhasil NAIK TINGKAT ke Level ${newLevel}! 🎉` 
        : `Berhasil memperoleh +${points} Daun Poin!`
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menyimpan poin pengguna." });
  }
});

// Toggle Save/Bookmark Article
app.post("/api/user/save-article", authenticateToken, async (req: any, res) => {
  const { articleId } = req.body;
  if (!articleId) {
    return res.status(400).json({ message: "Article ID wajib dilampirkan" });
  }

  try {
    let saved: string[] = [];
    try {
      saved = JSON.parse(req.user.savedArticles || "[]");
    } catch {
      saved = [];
    }

    let message = "";
    if (saved.includes(articleId)) {
      saved = saved.filter(id => id !== articleId);
      message = "Artikel dihapus dari penanda.";
    } else {
      saved.push(articleId);
      message = "Artikel berhasil disimpan / ditandai.";
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        savedArticles: JSON.stringify(saved)
      }
    });

    return res.json({
      savedArticles: saved,
      message
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menyimpan penanda artikel." });
  }
});

// Get Scan History list
app.get("/api/user/scan-history", authenticateToken, async (req: any, res) => {
  try {
    const scans = await prisma.scanHistory.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" }
    });

    const parsedScans = scans.map(s => ({
      ...s,
      result: JSON.parse(s.result)
    }));

    return res.json(parsedScans);
  } catch (e) {
    return res.status(500).json({ message: "Gagal memproses log scan AI Anda." });
  }
});



// Save AI Garbage scan log
app.post("/api/user/scan-history", authenticateToken, async (req: any, res) => {
  const { image, result, confidence } = req.body;

  if (!image || !result) {
    return res.status(400).json({ message: "Parameter log hasil scan tidak lengkap." });
  }

  try {
    const log = await prisma.scanHistory.create({
      data: {
        userId: req.user.id,
        image,
        result: typeof result === "object" ? JSON.stringify(result) : result,
        confidence: Number(confidence) || 0.95
      }
    });

    // Provide default XP reward for Scanning (e.g. +30 pts)
    const newXP = req.user.xp + 30;
    const newLevel = Math.max(1, Math.floor(newXP / 100) + 1);

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        xp: newXP,
        level: newLevel
      }
    });

    const leveledUp = newLevel > req.user.level;

    // Track active challenges for AI SCAN and XP accumulates
    await trackChallengeProgress(req.user.id, "XP_RACE", 30);
    await trackChallengeProgress(req.user.id, "SCAN", 1);

    // Save Social activity log
    try {
      let categoryLabel = "Sampah";
      if (typeof result === "object" && result && result.category) {
        categoryLabel = result.category;
      } else if (typeof result === "string") {
        try {
          const parsed = JSON.parse(result);
          if (parsed && parsed.category) {
            categoryLabel = parsed.category;
          }
        } catch (_) {
          categoryLabel = result;
        }
      }

      await prisma.socialActivity.create({
        data: {
          userId: req.user.id,
          activityType: "WASTE_SCANNED",
          details: `menscan dan memilah sampah kategori "${categoryLabel}" menggunakan Gemini AI (+30 XP)! ♻️`,
          points: 30
        }
      });

      if (leveledUp) {
        await prisma.socialActivity.create({
          data: {
            userId: req.user.id,
            activityType: "LEVELUP",
            details: `hebat! Naik tingkat ke Level ${newLevel}! Pejuang lingkungan sejati! 🥳🌻`,
            points: 0
          }
        });
      }
    } catch (socialErr) {
      console.error("Failed to create social activity log on scanning:", socialErr);
    }

    // Update and calculate correct streak dynamically
    const finalStreak = await updateDailyStreak(req.user.id);
    await trackChallengeProgress(req.user.id, "STREAK", finalStreak);

    return res.status(201).json({
      log: {
        ...log,
        result: typeof result === "string" ? JSON.parse(result) : result
      },
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        xp: updatedUser.xp,
        level: updatedUser.level,
        streak: finalStreak,
        createdAt: updatedUser.createdAt,
        isAdmin: updatedUser.email === BOOTSTRAP_ADMIN_EMAIL
      },
      xpBonusEarned: 30,
      leveledUp
    });
  } catch (e) {
    console.error("Scan History upload error:", e);
    return res.status(500).json({ message: "Gagal mengunggah riwayat scan AI." });
  }
});

// New Endpoint: AI Image Analysis using Server-side Gemini
app.post("/api/ai/scan", authenticateToken, async (req: any, res) => {
  const { image } = req.body; // Base64 image
  
  if (!image) {
    console.error("[AI Scan] Error: No image provided in request body");
    return res.status(400).json({ message: "Gambar harus disertakan untuk analisis AI." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    console.error("[AI Scan] Error: GEMINI_API_KEY is missing or invalid");
    return res.status(503).json({ 
      message: "Layanan AI belum siap. Silakan lengkapi Gemini API Key di panel Secrets.",
      code: "MISSING_API_KEY"
    });
  }

  console.log(`[AI Scan] 📸 Processing new scan request. Image payload size: ${(image.length / 1024).toFixed(2)} KB`);
  
  let base64Data = "";
  let mimeType = "image/jpeg";
  
  if (image.includes(',')) {
    base64Data = image.split(',')[1];
    mimeType = image.split(',')[0].split(':')[1].split(';')[0];
  } else {
    base64Data = image;
  }

  try {
    console.log(`[AI Scan] 🔍 Detected MimeType: ${mimeType}`);

    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: base64Data
      }
    };

    const textPart = {
      text: `Analisis gambar ini dengan sangat teliti sebagai detektor sampah profesional.

KRITERIA DETEKSI KETAT:
1. HANYA deteksi objek yang merupakan sampah, limbah, atau barang bekas yang perlu dibuang/didaur ulang.
2. JIKA gambar mengandung manusia, wajah manusia, bagian tubuh, hewan peliharaan, furnitur rumah tangga yang masih utuh, atau pemandangan umum tanpa sampah yang jelas, Anda WAJIB menandai 'isWaste' sebagai false.
3. JIKA gambar terlalu gelap, buram, atau tidak jelas objeknya, berikan nilai confidence yang rendah.

KLASIFIKASI KATEGORI (Hanya pilih salah satu):
- Plastik
- Organik
- Kertas
- Logam
- Kaca
- Elektronik
- B3 (Bahan Berbahaya)
- Residu (Jika tidak masuk kategori di atas tapi tetap sampah)

STRUKTUR RESPON:
- isWaste: boolean (true jika objek adalah sampah)
- itemName: Nama spesifik benda (contoh: "Botol Plastik Bekas", "Kulit Pisang")
- confidence: Nilai kepastian 0.0 sampai 1.0
- rejectionReason: Alasan jika isWaste=false (contoh: "Ini adalah manusia, bukan sampah")
`
    };

    console.log(`[AI Scan] 🤖 Calling Gemini model: gemini-1.5-flash...`);
    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: { parts: [imagePart, textPart] },
        config: {
          systemInstruction: "Anda adalah 'SampahKu AI Expert'. Tugas Anda adalah memberikan analisis teknis sampah yang akurat, jujur, dan tidak pernah berhalusinasi. Jika gambar bukan sampah, katakan dengan jujur.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isWaste: { type: Type.BOOLEAN },
              itemName: { type: Type.STRING },
              category: { 
                type: Type.STRING, 
                enum: ["Plastik", "Organik", "Kertas", "Logam", "Kaca", "Elektronik", "B3 (Bahan Berbahaya)", "Residu"]
              },
              confidence: { type: Type.NUMBER },
              rejectionReason: { type: Type.STRING },
              biodegradationTime: { type: Type.STRING },
              howToDispose: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING }
              },
              howToReuse: { type: Type.STRING },
              ecoTips: { type: Type.STRING },
              pointsEarned: { type: Type.INTEGER },
              trivia: { type: Type.STRING },
              dangerLevel: { 
                type: Type.STRING, 
                enum: ["Rendah", "Sedang", "Tinggi"]
              }
            },
            required: ["isWaste", "itemName", "category", "confidence", "dangerLevel", "pointsEarned"]
          }
        }
      });
    } catch (genError: any) {
      console.error("[AI Scan] ❌ Gemini API generation failed:", genError);
      throw new Error(`Gagal berkomunikasi dengan layanan AI: ${genError.message || "Unknown error"}`);
    }

    if (!response || !response.text) {
      console.error("[AI Scan] ❌ Error: AI Model returned empty text response");
      throw new Error("Layanan AI tidak mengembalikan data yang valid. Silakan coba lagi.");
    }
    
    console.log(`[AI Scan] ✅ AI Analysis Successful!`);
    
    // Clean potential markdown code blocks from the response
    let cleanedResponse = response.text.trim();
    if (cleanedResponse.startsWith("```")) {
      cleanedResponse = cleanedResponse.replace(/^```json\s*/, "").replace(/^```\s*/, "").replace(/```$/, "").trim();
    }
    
    try {
      const result = JSON.parse(cleanedResponse);
      console.log(`[AI Scan] 📦 Result parsed: ${result.itemName}`);
      res.json(result);
    } catch (parseError) {
      console.error("[AI Scan] ❌ JSON Parsing Error. Raw response was:", response.text);
      throw new Error("Gagal membaca format data dari AI.");
    }
  } catch (error: any) {
    console.error("[AI Scan] ❌ EXCEPTION:", error);
    if (error?.status === 429) {
      return res.status(429).json({ message: "Kuota AI harian tercapai. Silakan coba lagi besok atau gunakan mode simulasi." });
    }
    res.status(500).json({ message: `Gagal menganalisis gambar dengan AI: ${error.message || "Mohon cek gambar atau coba kembali."}` });
  }
});

// AI Article Generation
app.post("/api/ai/generate-article", authenticateToken, async (req: any, res) => {
  const { category, existingTitles, focusDesc } = req.body;
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return res.status(503).json({ message: "Layanan AI generator belum siap. Hubungkan Google Gemini API Key di Settings." });
  }

  try {
    const dateStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const prompt = `Buat artikel edukasi ekologi baru kategori: "${category}" (Fokus: ${focusDesc}). Kalender: ${dateStr}. Judul hindari: ${existingTitles.join(', ')}. Format JSON sesuai skema. Gaya santai informatif.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "Anda adalah pakar kelestarian lingkungan Edu-Nexus. Buat artikel 4 paragraf mendalam tentang pengelolaan sampah dan gaya hidup ekologis. Balas HANYA dengan JSON murni.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            thumbnail: { type: Type.STRING },
            difficulty: { type: Type.STRING, enum: ["Pemula", "Menengah", "Ahli"] },
            readTime: { type: Type.STRING },
            points: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            paragraphs: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["title", "thumbnail", "difficulty", "readTime", "points", "summary", "paragraphs"]
        }
      }
    });

    const responseText = response.text;
    if (!responseText) throw new Error("AI gagal menulis artikel.");
    res.json(JSON.parse(responseText));
  } catch (error: any) {
    console.error("AI Article Generation Error:", error);
    res.status(500).json({ message: "Sistem AI Edu-Nexus sedang sibuk memproses data lingkungan global. Coba beberapa saat lagi." });
  }
});

// ==========================================
// SOCIAL FRIEND SYSTEM ENDPOINTS & LOGIC
// ==========================================

// Helper function to track and update active challenges progress
async function trackChallengeProgress(userId: string, actionType: string, pointsGained: number) {
  try {
    const activeChallenges = await prisma.challenge.findMany({
      where: {
        status: "ACCEPTED",
        OR: [
          { challengerId: userId },
          { inviteeId: userId }
        ]
      }
    });

    for (const c of activeChallenges) {
      const isChallenger = c.challengerId === userId;
      let newProgress = isChallenger ? c.challengerProgress : c.inviteeProgress;

      if (c.challengeType === "XP_RACE") {
        newProgress += pointsGained;
      } else if (c.challengeType === "QUIZ_BATTLE" && actionType === "QUIZ") {
        newProgress += 1;
      } else if (c.challengeType === "SCAN_CHALLENGE" && actionType === "SCAN") {
        newProgress += 1;
      } else if (c.challengeType === "STREAK_CHALLENGE" && actionType === "STREAK") {
        newProgress = pointsGained;
      }

      const updateData: any = {};
      if (isChallenger) {
        updateData.challengerProgress = newProgress;
      } else {
        updateData.inviteeProgress = newProgress;
      }

      const isOver = newProgress >= c.targetValue;
      if (isOver) {
        updateData.status = "COMPLETED";
        updateData.winnerId = userId;

        // Award reward XP to the winner
        await prisma.user.update({
          where: { id: userId },
          data: { xp: { increment: c.rewardXp } }
        });

        // Notifications
        await prisma.notification.create({
          data: {
            userId: userId,
            type: "CHALLENGE_COMPLETED",
            refId: c.id,
            title: "Tantangan Dimenangkan! 🏆",
            message: `Hore! Anda memenangkan tantangan ${c.challengeType === 'XP_RACE' ? 'Balap XP' : c.challengeType === 'QUIZ_BATTLE' ? 'Pertempuran Kuis' : 'Petualangan Scan'} dan meraih bonus ${c.rewardXp} XP!`
          }
        });

        const opponentId = isChallenger ? c.inviteeId : c.challengerId;
        await prisma.notification.create({
          data: {
            userId: opponentId,
            type: "CHALLENGE_COMPLETED",
            refId: c.id,
            title: "Tantangan Selesai 🏁",
            message: `Tantangan ${c.challengeType === 'XP_RACE' ? 'Balap XP' : c.challengeType === 'QUIZ_BATTLE' ? 'Pertempuran Kuis' : 'Petualangan Scan'} diselesaikan oleh lawan Anda.`
          }
        });

        // Log Social Activity
        await prisma.socialActivity.create({
          data: {
            userId,
            activityType: "COMPLETED_CHALLENGE",
            details: `sukses menundukkan lawannya dalam tantangan ${c.challengeType === 'XP_RACE' ? 'Balap XP' : c.challengeType === 'QUIZ_BATTLE' ? 'Kuis' : 'AI Scan'} dan memperoleh bonus +${c.rewardXp} XP! ⚔️`,
            points: c.rewardXp
          }
        });
      }

      await prisma.challenge.update({
        where: { id: c.id },
        data: updateData
      });
    }
  } catch (err) {
    console.error("Challenge tracking error:", err);
  }
}

// 1. Friend Search Engine
app.get("/api/friends/search", authenticateToken, async (req: any, res) => {
  const { query } = req.query;
  const qStr = String(query || "").trim().toLowerCase();
  if (!qStr) {
    return res.json([]);
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        username: {
          contains: qStr
        },
        id: {
          not: req.user.id
        }
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        xp: true,
        level: true,
        streak: true,
      },
      take: 20
    });

    const friendships = await prisma.friend.findMany({
      where: { userId: req.user.id }
    });
    const friendIds = new Set(friendships.map(f => f.friendId));

    const sentRequests = await prisma.friendRequest.findMany({
      where: { senderId: req.user.id }
    });
    const sentReqs = new Map(sentRequests.map(r => [r.receiverId, { id: r.id, status: r.status }]));

    const receivedRequests = await prisma.friendRequest.findMany({
      where: { receiverId: req.user.id }
    });
    const receivedReqs = new Map(receivedRequests.map(r => [r.senderId, { id: r.id, status: r.status }]));

    const results = users.map(u => {
      let status = "NONE";
      let requestId = null;

      if (friendIds.has(u.id)) {
        status = "FRIEND";
      } else if (sentReqs.has(u.id)) {
        const reqData = sentReqs.get(u.id);
        if (reqData?.status === "PENDING") {
          status = "SENT";
          requestId = reqData.id;
        } else if (reqData?.status === "ACCEPTED") {
          status = "FRIEND";
        }
      } else if (receivedReqs.has(u.id)) {
        const reqData = receivedReqs.get(u.id);
        if (reqData?.status === "PENDING") {
          status = "RECEIVED";
          requestId = reqData.id;
        } else if (reqData?.status === "ACCEPTED") {
          status = "FRIEND";
        }
      }

      return {
        ...u,
        status,
        requestId
      };
    });

    return res.json(results);
  } catch (err) {
    console.error("Search friends error:", err);
    return res.status(500).json({ message: "Gagal memproses pencarian pejuang." });
  }
});

// 2. Send Friend Request
app.post("/api/friends/request", authenticateToken, async (req: any, res) => {
  const { receiverId } = req.body;
  if (!receiverId || receiverId === req.user.id) {
    return res.status(400).json({ message: "ID sasaran pertemanan tidak valid." });
  }

  try {
    const friendCheck = await prisma.friend.findFirst({
      where: { userId: req.user.id, friendId: receiverId }
    });
    if (friendCheck) {
      return res.status(400).json({ message: "Anda berdua sudah menjalin pertemanan." });
    }

    const requestCheck = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: req.user.id, receiverId },
          { senderId: receiverId, receiverId: req.user.id }
        ]
      }
    });

    if (requestCheck) {
      if (requestCheck.status === "PENDING") {
        return res.status(400).json({ message: "Permintaan pertemanan Anda sebelumnya sedang tertunda (pending)." });
      } else if (requestCheck.status === "ACCEPTED") {
        return res.status(400).json({ message: "Anda berdua sudah menjadi teman." });
      }
      
      // If previously rejected, we'll allow a fresh request by deleting the old one
      await prisma.friendRequest.delete({ where: { id: requestCheck.id } });
    }

    const newReq = await prisma.friendRequest.create({
      data: {
        senderId: req.user.id,
        receiverId,
        status: "PENDING"
      }
    });

    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: "FRIEND_REQUEST",
        refId: newReq.id,
        title: "Permintaan Teman Baru 🤝",
        message: `@${req.user.username} mengirimkan Anda permintaan pertemanan. Ayo kenalan!`
      }
    });

    return res.status(201).json({ request: newReq, message: "Permintaan pertemanan berhasil dikirim!" });
  } catch (err) {
    console.error("Create request error:", err);
    return res.status(500).json({ message: "Gagal mengirim permintaan pertemanan." });
  }
});

// 3. Get Pending Requests (both received and sent)
app.get("/api/friends/requests", authenticateToken, async (req: any, res) => {
  try {
    const received = await prisma.friendRequest.findMany({
      where: { receiverId: req.user.id, status: "PENDING" },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatar: true,
            xp: true,
            level: true,
          }
        }
      }
    });

    const sent = await prisma.friendRequest.findMany({
      where: { senderId: req.user.id, status: "PENDING" },
      include: {
        receiver: {
          select: {
            id: true,
            username: true,
            avatar: true,
            xp: true,
            level: true,
          }
        }
      }
    });

    return res.json({ received, sent });
  } catch (err) {
    console.error("Get request state error:", err);
    return res.status(500).json({ message: "Gagal memproses daftar permintaan." });
  }
});

// 4. Respond to Friend Request (Accept or Reject)
app.post("/api/friends/request/:id/respond", authenticateToken, async (req: any, res) => {
  const { id } = req.params;
  const { action } = req.body; // ACCEPT or REJECT

  if (action !== "ACCEPT" && action !== "REJECT") {
    return res.status(400).json({ message: "Tindakan respon harus ACCEPT atau REJECT." });
  }

  try {
    const freq = await prisma.friendRequest.findUnique({
      where: { id },
      include: { sender: true, receiver: true }
    });

    if (!freq || freq.receiverId !== req.user.id) {
      return res.status(404).json({ message: "Permintaan pertemanan tidak ditemukan." });
    }

    if (freq.status !== "PENDING") {
      return res.status(400).json({ message: "Permintaan ini sudah diproses." });
    }

    if (action === "REJECT") {
      await prisma.friendRequest.update({
        where: { id },
        data: { status: "REJECTED" }
      });
      return res.json({ message: "Permintaan pertemanan telah Anda tolak secara sopan." });
    }

    // Process ACCEPT: create bidirectional friendship linkages
    await prisma.$transaction([
      prisma.friendRequest.update({
        where: { id },
        data: { status: "ACCEPTED" }
      }),
      prisma.friend.create({
        data: { userId: freq.senderId, friendId: freq.receiverId }
      }),
      prisma.friend.create({
        data: { userId: freq.receiverId, friendId: freq.senderId }
      })
    ]);

    // Create confirmation notifications
    await prisma.notification.create({
      data: {
        userId: freq.senderId,
        type: "REQUEST_ACCEPTED",
        refId: id,
        title: "Permintaan Diterima! 🎉",
        message: `@${freq.receiver.username} kini telah resmi menjadi teman Anda. Sapa mereka!`
      }
    });

    // Create Social Feed Activity log for both participants
    const friendshipDetails = `berjabat tangan dan resmi berteman dengan @${freq.receiver.username}! 🤝`;
    const reverseFriendshipDetails = `resmi berteman dengan @${freq.sender.username}! 🤝`;

    await prisma.socialActivity.createMany({
      data: [
        {
          userId: freq.senderId,
          activityType: "COMPLETED_CHALLENGE",
          details: friendshipDetails,
          points: 10
        },
        {
          userId: freq.receiverId,
          activityType: "COMPLETED_CHALLENGE",
          details: reverseFriendshipDetails,
          points: 10
        }
      ]
    });

    return res.json({ message: `Anda sekarang berteman dengan @${freq.sender.username}!` });
  } catch (err) {
    console.error("Friend accept error:", err);
    return res.status(500).json({ message: "Gagal menerima pertemanan." });
  }
});

// 5. Get List of Friends
app.get("/api/friends", authenticateToken, async (req: any, res) => {
  try {
    const list = await prisma.friend.findMany({
      where: { userId: req.user.id },
      include: {
        friend: {
          select: {
            id: true,
            username: true,
            avatar: true,
            xp: true,
            level: true,
            streak: true,
            createdAt: true,
          }
        }
      },
      orderBy: {
        friend: {
          xp: "desc"
        }
      }
    });

    return res.json(list.map(f => f.friend));
  } catch (err) {
    console.error("Get friends query error:", err);
    return res.status(500).json({ message: "Gagal memuat silsilah teman." });
  }
});

// 6. Delete Friend Relation
app.delete("/api/friends/:friendId", authenticateToken, async (req: any, res) => {
  const { friendId } = req.params;

  try {
    await prisma.friend.deleteMany({
      where: {
        OR: [
          { userId: req.user.id, friendId },
          { userId: friendId, friendId: req.user.id }
        ]
      }
    });

    await prisma.friendRequest.deleteMany({
      where: {
        OR: [
          { senderId: req.user.id, receiverId: friendId },
          { senderId: friendId, receiverId: req.user.id }
        ]
      }
    });

    return res.json({ message: "Hubungan pertemanan telah berhasil dihapus." });
  } catch (err) {
    console.error("Delete friend error:", err);
    return res.status(500).json({ message: "Gagal menghapus hubungan pertemanan." });
  }
});

// 7. Get Friend Profile Card Detail
app.get("/api/friends/profile/:username", authenticateToken, async (req: any, res) => {
  const { username } = req.params;

  try {
    const target = await prisma.user.findFirst({
      where: {
        username: {
          equals: username
        }
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        xp: true,
        level: true,
        streak: true,
        createdAt: true,
        scans: {
          take: 5,
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!target) {
      return res.status(404).json({ message: "Pejuang sampah tersebut tidak ditemukan" });
    }

    let badge = "Kadet Hijau";
    if (target.xp >= 800) badge = "Dewa Ekologi";
    else if (target.xp >= 400) badge = "Eco-Warrior";
    else if (target.xp >= 150) badge = "Sobat Daur Ulang";

    return res.json({
      id: target.id,
      username: target.username,
      avatar: target.avatar,
      xp: target.xp,
      level: target.level,
      streak: target.streak,
      badge,
      totalScans: target.scans.length,
      createdAt: target.createdAt,
    });
  } catch (err) {
    console.error("Profile view error:", err);
    return res.status(500).json({ message: "Gagal memuat profil pejuang." });
  }
});

// 8. XP Comparisons Engine
app.get("/api/friends/comparison", authenticateToken, async (req: any, res) => {
  try {
    const friends = await prisma.friend.findMany({
      where: { userId: req.user.id },
      include: {
        friend: {
          select: {
            id: true,
            username: true,
            avatar: true,
            xp: true,
            level: true,
            streak: true,
          }
        }
      }
    });

    const friendDetails = friends.map(f => f.friend);
    const selfDetail = {
      id: req.user.id,
      username: req.user.username,
      avatar: req.user.avatar,
      xp: req.user.xp,
      level: req.user.level,
      streak: req.user.streak,
    };

    const sortedRankings = [selfDetail, ...friendDetails].sort((a, b) => b.xp - a.xp);

    return res.json({
      self: selfDetail,
      rankings: sortedRankings,
      totalFriends: friendDetails.length
    });
  } catch (err) {
    console.error("Comparison load error:", err);
    return res.status(500).json({ message: "Gagal membandingkan status pertarungan." });
  }
});

// 9. Friend Leaderboards (Filtered specific to your friends list & self)
app.get("/api/friends/leaderboard", authenticateToken, async (req: any, res) => {
  try {
    const list = await prisma.friend.findMany({
      where: { userId: req.user.id },
      include: {
        friend: {
          select: {
            id: true,
            username: true,
            avatar: true,
            xp: true,
            level: true,
            streak: true,
          }
        }
      }
    });

    const friendsList = list.map(f => f.friend);
    const selfItem = {
      id: req.user.id,
      username: req.user.username,
      avatar: req.user.avatar,
      xp: req.user.xp,
      level: req.user.level,
      streak: req.user.streak,
      isCurrentUser: true,
    };

    const sortedList = [...friendsList.map(f => ({ ...f, isCurrentUser: false })), selfItem]
      .sort((a, b) => b.xp - a.xp);

    const rankings = sortedList.map((item, index) => {
      let badge = "Kadet Hijau";
      if (item.xp >= 800) badge = "Dewa Ekologi";
      else if (item.xp >= 400) badge = "Eco-Warrior";
      else if (item.xp >= 150) badge = "Sobat Daur Ulang";

      return {
        rank: index + 1,
        id: item.id,
        username: item.username,
        avatar: item.avatar,
        xp: item.xp,
        level: item.level,
        streak: item.streak,
        badge,
        isCurrentUser: item.isCurrentUser
      };
    });

    return res.json(rankings);
  } catch (err) {
    console.error("Load friend leaderboard error:", err);
    return res.status(500).json({ message: "Gagal memproses papan juara teman." });
  }
});

// 10. Social Activity Timelines Feed
app.get("/api/friends/activity-feed", authenticateToken, async (req: any, res) => {
  try {
    const list = await prisma.friend.findMany({
      where: { userId: req.user.id },
      select: { friendId: true }
    });

    const scopeIds = list.map(f => f.friendId);
    scopeIds.push(req.user.id); // view self's logs as well

    const feed = await prisma.socialActivity.findMany({
      where: {
        userId: {
          in: scopeIds
        }
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 30
    });

    return res.json(feed);
  } catch (err) {
    console.error("Feed timeline error:", err);
    return res.status(500).json({ message: "Gagal memproses rincian lini masa sosial." });
  }
});

// 11. Friend Challenges Engine
app.get("/api/friends/challenges", authenticateToken, async (req: any, res) => {
  try {
    const list = await prisma.challenge.findMany({
      where: {
        OR: [
          { challengerId: req.user.id },
          { inviteeId: req.user.id }
        ]
      },
      include: {
        challenger: {
          select: { id: true, username: true, avatar: true, xp: true }
        },
        invitee: {
          select: { id: true, username: true, avatar: true, xp: true }
        },
        winner: {
          select: { id: true, username: true }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.json(list);
  } catch (err) {
    console.error("Get challenges error:", err);
    return res.status(500).json({ message: "Gagal memuat petualangan duel." });
  }
});

app.post("/api/friends/challenges", authenticateToken, async (req: any, res) => {
  const { inviteeId, challengeType, durationDays, targetValue, rewardXp } = req.body;

  if (!inviteeId || !challengeType) {
    return res.status(400).json({ message: "Variabel rincian tantangan tidak lengkap" });
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: inviteeId }
    });
    if (!target) {
      return res.status(404).json({ message: "Pejuang lawan tanding tidak tersedia." });
    }

    const expiry = new Date();
    expiry.setDate(expiry.getDate() + (Number(durationDays) || 3));

    const battle = await prisma.challenge.create({
      data: {
        challengerId: req.user.id,
        inviteeId,
        challengeType,
        durationDays: Number(durationDays) || 3,
        targetValue: Number(targetValue) || 120,
        rewardXp: Number(rewardXp) || 50,
        expiresAt: expiry,
        status: "PENDING"
      }
    });

    // Make notification
    await prisma.notification.create({
      data: {
        userId: inviteeId,
        type: "CHALLENGE_INVITE",
        refId: battle.id,
        title: "Duel Tantangan Baru! ⚔️",
        message: `@${req.user.username} menantang Anda duel "${challengeType === 'XP_RACE' ? 'Balap XP' : challengeType === 'QUIZ_BATTLE' ? 'Kuis' : 'AI Scan'}". Berani terima?`
      }
    });

    return res.status(201).json({ challenge: battle, message: "Tantangan duel berhasil dikirim!" });
  } catch (err) {
    console.error("Challenge creations error:", err);
    return res.status(500).json({ message: "Gagal mengirimkan berkas tantangan." });
  }
});

app.post("/api/friends/challenges/:id/respond", authenticateToken, async (req: any, res) => {
  const { id } = req.params;
  const { action } = req.body; // ACCEPT or DECLINED

  if (action !== "ACCEPT" && action !== "DECLINED") {
    return res.status(400).json({ message: "Respons status harus ACCEPT atau DECLINED." });
  }

  try {
    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: { challenger: true, invitee: true }
    });

    if (!challenge || challenge.inviteeId !== req.user.id) {
      return res.status(404).json({ message: "Tantangan duel tidak sesuai atau Anda tidak berwenang." });
    }

    if (challenge.status !== "PENDING") {
      return res.status(400).json({ message: "Tantangan duel ini telah direspon sebelumnya." });
    }

    if (action === "DECLINED") {
      await prisma.challenge.update({
        where: { id },
        data: { status: "DECLINED" }
      });

      await prisma.notification.create({
        data: {
          userId: challenge.challengerId,
          type: "CHALLENGE_DECLINED",
          refId: id,
          title: "Duel Dilewati 🛡️",
          message: `@${req.user.username} memilih untuk mengabaikan sinyal tantangan Anda.`
        }
      });

      return res.json({ message: "Anda menolak tantangan tarung dengan sopan." });
    }

    // ACCEPT
    const updated = await prisma.challenge.update({
      where: { id },
      data: { status: "ACCEPTED" }
    });

    await prisma.notification.create({
      data: {
        userId: challenge.challengerId,
        type: "CHALLENGE_COMPLETED",
        refId: id,
        title: "Duel Diterima! 🔥",
        message: `@${req.user.username} berani menerima tantangan Anda! Kumpulkan poin sekarang juga!`
      }
    });

    await prisma.socialActivity.create({
      data: {
        userId: req.user.id,
        activityType: "COMPLETED_CHALLENGE",
        details: `resmi memicu duel panas "${challenge.challengeType === 'XP_RACE' ? 'Balap XP' : 'Kuis'}" melawan @${challenge.challenger.username}! ⚔️`,
        points: 5
      }
    });

    return res.json({ challenge: updated, message: "Duel siap dimulai! Kalahkan temanmu!" });
  } catch (err) {
    console.error("Challenge respond error:", err);
    return res.status(500).json({ message: "Gagal merespon tantangan." });
  }
});

// 12. Notifications Services
app.get("/api/notifications", authenticateToken, async (req: any, res) => {
  try {
    const list = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: 40
    });
    return res.json(list);
  } catch (err) {
    console.error("Notifications fetch fail:", err);
    return res.status(500).json({ message: "Gagal memproses berkas pemberitahuan." });
  }
});

app.post("/api/notifications/read-all", authenticateToken, async (req: any, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true }
    });
    return res.json({ message: "Tandai dibaca untuk semua notifikasi sukses." });
  } catch (err) {
    console.error("Read all notifications failure:", err);
    return res.status(500).json({ message: "Gagal memproses penandaan notifikasi." });
  }
});

app.post("/api/notifications/:id/read", authenticateToken, async (req: any, res) => {
  const { id } = req.params;
  try {
    await prisma.notification.update({
      where: { id, userId: req.user.id },
      data: { read: true }
    });
    return res.json({ message: "Pemberitahuan berhasil ditandai dibaca." });
  } catch (err) {
    console.error("Read single notification error:", err);
    return res.status(500).json({ message: "Gagal menandai pembacaan notifikasi." });
  }
});

// Get Leaderboards (Real-time DB query sorted by user.xp)
app.get("/api/leaderboard", async (req, res) => {
  try {
    const rawUsers = await prisma.user.findMany({
      orderBy: { xp: "desc" },
      take: 20
    });

    const mapped = rawUsers.map((u, idx) => {
      let badge = "Kadet Hijau";
      if (u.xp >= 800) badge = "Dewa Ekologi";
      else if (u.xp >= 400) badge = "Eco-Warrior";
      else if (u.xp >= 150) badge = "Sobat Daur Ulang";

      return {
        rank: idx + 1,
        id: u.id,
        name: u.username,
        points: u.xp,
        avatar: u.avatar,
        level: u.level,
        badge,
        email: u.email
      };
    });

    return res.json(mapped);
  } catch (e) {
    return res.status(500).json({ message: "Gagal memproses data klasemen." });
  }
});

// ==========================================
// QUIZZES RETRIEVAL API
// ==========================================
app.get("/api/quizzes", async (req, res) => {
  try {
    const rawQuizzes = await prisma.quiz.findMany();
    const mapped = rawQuizzes.map(q => ({
      ...q,
      options: JSON.parse(q.options)
    }));
    return res.json(mapped);
  } catch (e) {
    return res.status(500).json({ message: "Gagal mengambil daftar modul kuis." });
  }
});


// ==========================================
// ADMIN DASHBOARD CRUDS & STATISTICS
// ==========================================

// Analytics dashboard parameters
app.get("/api/admin/analytics", authenticateAdmin, async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalScans = await prisma.scanHistory.count();
    const totalArticles = await prisma.article.count();
    const totalQuizzes = await prisma.quiz.count();

    // Group scans by waste categories
    const allScans = await prisma.scanHistory.findMany({
      select: { result: true }
    });

    const categoryDistribution: { [key: string]: number } = {
      "Organik": 0,
      "Anorganik / Daur Ulang": 0,
      "B3 (Bahan Berbahaya)": 0,
      "Kertas / Karton": 0,
      "Residu / Sisa": 0
    };

    allScans.forEach((s) => {
      try {
        const payload = JSON.parse(s.result);
        const cat = payload.category;
        if (cat in categoryDistribution) {
          categoryDistribution[cat]++;
        } else {
          categoryDistribution[cat] = (categoryDistribution[cat] || 0) + 1;
        }
      } catch {}
    });

    return res.json({
      totalUsers,
      totalScans,
      totalArticles,
      totalQuizzes,
      categoryDistribution
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal memuat data statistik admin." });
  }
});

// Manage articles: CREATE
app.post("/api/admin/articles", authenticateAdmin, async (req, res) => {
  const { title, category, thumbnail, content } = req.body;
  if (!title || !category || !content) {
    return res.status(400).json({ message: "Parameter data artikel tidak lengkap" });
  }

  try {
    const formattedContent = typeof content === "string" ? content : JSON.stringify(content);
    const item = await prisma.article.create({
      data: {
        title,
        category,
        thumbnail: thumbnail || "♻️",
        content: formattedContent
      }
    });

    return res.status(201).json({
      ...item,
      content: JSON.parse(item.content)
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menyimpan artikel baru." });
  }
});

// Manage articles: UPDATE
app.put("/api/admin/articles/:id", authenticateAdmin, async (req, res) => {
  const { title, category, thumbnail, content } = req.body;
  try {
    const updateData: any = {};
    if (title) updateData.title = title;
    if (category) updateData.category = category;
    if (thumbnail) updateData.thumbnail = thumbnail;
    if (content) updateData.content = typeof content === "string" ? content : JSON.stringify(content);

    const item = await prisma.article.update({
      where: { id: req.params.id },
      data: updateData
    });

    return res.json({
      ...item,
      content: JSON.parse(item.content)
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal memperbarui artikel." });
  }
});

// Manage articles: DELETE
app.delete("/api/admin/articles/:id", authenticateAdmin, async (req, res) => {
  try {
    await prisma.article.delete({
      where: { id: req.params.id }
    });
    return res.json({ message: "Artikel berhasil dihapus." });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menghapus artikel." });
  }
});

// Manage quizzes: CREATE
app.post("/api/admin/quizzes", authenticateAdmin, async (req, res) => {
  const { question, options, correctAnswer, xpReward } = req.body;
  if (!question || !options || correctAnswer === undefined) {
    return res.status(400).json({ message: "Parameter kuis tidak lengkap." });
  }

  try {
    const item = await prisma.quiz.create({
      data: {
        question,
        options: typeof options === "string" ? options : JSON.stringify(options),
        correctAnswer: parseInt(correctAnswer, 10),
        xpReward: parseInt(xpReward, 10) || 25
      }
    });

    return res.status(201).json({
      ...item,
      options: JSON.parse(item.options)
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal membuat butir kuis baru." });
  }
});

// Manage quizzes: UPDATE
app.put("/api/admin/quizzes/:id", authenticateAdmin, async (req, res) => {
  const { question, options, correctAnswer, xpReward } = req.body;
  try {
    const updateData: any = {};
    if (question) updateData.question = question;
    if (options) updateData.options = typeof options === "string" ? options : JSON.stringify(options);
    if (correctAnswer !== undefined) updateData.correctAnswer = parseInt(correctAnswer, 10);
    if (xpReward !== undefined) updateData.xpReward = parseInt(xpReward, 10);

    const item = await prisma.quiz.update({
      where: { id: req.params.id },
      data: updateData
    });

    return res.json({
      ...item,
      options: JSON.parse(item.options)
    });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menyunting kuis." });
  }
});

// Manage quizzes: DELETE
app.delete("/api/admin/quizzes/:id", authenticateAdmin, async (req, res) => {
  try {
    await prisma.quiz.delete({
      where: { id: req.params.id }
    });
    return res.json({ message: "Kuis berhasil dihapus." });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menghapus kuis." });
  }
});

// Manage users list
app.get("/api/admin/users", authenticateAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        xp: true,
        level: true,
        streak: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" }
    });

    const parsedUsers = users.map(u => ({
      ...u,
      isAdmin: u.email === BOOTSTRAP_ADMIN_EMAIL
    }));

    return res.json(parsedUsers);
  } catch (e) {
    return res.status(500).json({ message: "Gagal mengambil daftar pengguna." });
  }
});

// Delete user account
app.delete("/api/admin/users/:id", authenticateAdmin, async (req, res) => {
  try {
    const userToDelete = await prisma.user.findUnique({
      where: { id: req.params.id }
    });

    if (userToDelete?.email === BOOTSTRAP_ADMIN_EMAIL) {
      return res.status(400).json({ message: "Tidak dapat menghapus Akun Admin Utama." });
    }

    // Delete scan records first (Cascade delete)
    await prisma.scanHistory.deleteMany({
      where: { userId: req.params.id }
    });

    await prisma.user.delete({
      where: { id: req.params.id }
    });

    return res.json({ message: "Akun pengguna berhasil dihapus dari sistem." });
  } catch (e) {
    return res.status(500).json({ message: "Gagal menghapus akun pengguna." });
  }
});


// ==========================================
// VITE AND ASSETS STATIC HANDLER
// ==========================================
async function startServer() {
  // Check database integrity, enforce journal_mode=WAL, and auto-heal if corruption is found
  try {
    await checkAndOptimizeDb();
  } catch (error) {
    console.error("Warning: DB optimization check failed:", error);
  }

  // Ensure database is seeded BEFORE starting to listen to requests!
  try {
    await seedDatabase();
  } catch (error) {
    console.error("Critical error during startup database seed:", error);
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server listening on http://localhost:${PORT}`);
  });
}

startServer();
