import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function seed() {
  console.log("Seeding Firestore...");

  // Articles
  const articles = [
    {
      title: "Mengenal Jenis-Jenis Sampah",
      category: "Edukasi",
      thumbnail: "♻️",
      content: ["Sampah organik berasal dari sisa makhluk hidup.", "Sampah anorganik sulit terurai oleh alam.", "Penting untuk memilah sampah sejak dari rumah."],
      createdAt: new Date().toISOString()
    },
    {
      title: "Cara Kompos di Rumah Sederhana",
      category: "Tutorial",
      thumbnail: "🌱",
      content: ["Siapkan wadah berventilasi.", "Campur sisa sayuran dengan tanah.", "Tunggu 4-6 minggu hingga menjadi pupuk."],
      createdAt: new Date().toISOString()
    }
  ];

  for (const a of articles) {
    await addDoc(collection(db, "articles"), a);
  }

  // Quizzes
  const quizzes = [
    {
      question: "Manakah yang termasuk sampah organik?",
      options: ["Botol Plastik", "Sisa Kulit Pisang", "Kaleng Bekas", "Baterai Sedang"],
      correctAnswer: 1,
      xpReward: 25
    },
    {
      question: "Berapa lama plastik butuh waktu untuk terurai?",
      options: ["10 tahun", "50 tahun", "Ratusan tahun", "1 minggu"],
      correctAnswer: 2,
      xpReward: 30
    }
  ];

  for (const q of quizzes) {
    await addDoc(collection(db, "quizzes"), q);
  }

  console.log("Seeding complete!");
}

seed().catch(err => console.error("Seeding failed:", err));
