/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Article {
  id: string;
  title: string;
  category: string;
  difficulty: "Pemula" | "Menengah" | "Ahli";
  readTime: string;
  points: number;
  iconName: string;
  summary: string;
  content: string[];
  isCompleted?: boolean;
  publishDate?: string;
  author?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: "Mudah" | "Sedang" | "SULIT";
}

export interface LeaderboardUser {
  rank: number;
  name: string;
  points: number;
  avatar: string;
  level: number;
  badge: string;
  isCurrentUser?: boolean;
}

export interface WasteAnalysisResult {
  isWaste: boolean;
  itemName: string;
  category: "Plastik" | "Organik" | "Kertas" | "Logam" | "Kaca" | "Elektronik" | "B3 (Bahan Berbahaya)" | "Residu";
  confidence: number;
  rejectionReason?: string;
  biodegradationTime: string;
  howToDispose: string[];
  howToReuse?: string;
  ecoTips: string;
  pointsEarned: number;
  trivia: string;
  dangerLevel: "Rendah" | "Sedang" | "Tinggi";
}
