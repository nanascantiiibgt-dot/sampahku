/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const API_BASE = "/api";

export interface UserSession {
  id: string;
  username: string;
  email: string;
  avatar: string;
  xp: number;
  level: number;
  streak: number;
  createdAt: string;
  savedArticles?: string; // stringified array
  isAdmin?: boolean;
}

export interface AuthResponse {
  token: string;
  user: UserSession;
  message: string;
}

export interface AdminAnalytics {
  totalUsers: number;
  totalScans: number;
  totalArticles: number;
  totalQuizzes: number;
  categoryDistribution: { [key: string]: number };
}

export async function registerUser(payload: any): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal melakukan registrasi");
  return data;
}

export async function loginUser(payload: any): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memproses login");
  return data;
}

export async function getGoogleAuthUrl(): Promise<{ url: string }> {
  const res = await fetch(`${API_BASE}/auth/google/url`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal mendapatkan URL Google Auth");
  return data;
}

export async function forgotPasswordUser(payload: any): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memproses ganti password");
  return data;
}

export async function getMeSession(token: string): Promise<{ user: UserSession }> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Sesi kedaluwarsa");
  return data;
}

export async function getArticlesFromDb(search?: string, category?: string): Promise<any[]> {
  const query = new URLSearchParams();
  if (search) query.append("search", search);
  if (category) query.append("category", category);

  const res = await fetch(`${API_BASE}/articles?${query.toString()}`);
  if (!res.ok) throw new Error("Gagal mengambil artikel.");
  return await res.json();
}

export async function postArticleToDb(payload: { title: string; content: any; thumbnail: string; category: string }): Promise<any> {
  const res = await fetch(`${API_BASE}/articles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menyimpan artikel baru");
  return data;
}

export async function getQuizzesFromDb(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/quizzes`);
  if (!res.ok) throw new Error("Gagal mengambil daftar kuis.");
  return await res.json();
}

export async function analyzeImageWithAiInDb(token: string, image: string): Promise<any> {
  const res = await fetch(`${API_BASE}/ai/scan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ image })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal melakukan analisis AI.");
  return data;
}

export async function generateAiArticle(token: string, category: string, existingTitles: string[], focusDesc: string): Promise<any> {
  const res = await fetch(`${API_BASE}/ai/generate-article`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ category, existingTitles, focusDesc })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal membuat artikel AI.");
  return data;
}

export async function addPointsToDb(token: string, points: number): Promise<{ user: UserSession; leveledUp: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/user/add-points`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ points })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menyimpan koin");
  return data;
}

export async function toggleSaveArticleInDb(token: string, articleId: string): Promise<{ savedArticles: string[]; message: string }> {
  const res = await fetch(`${API_BASE}/user/save-article`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ articleId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menyimpan artikel");
  return data;
}

export async function getScanHistoryFromDb(token: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/user/scan-history`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal mengambil riwayat scan.");
  return await res.json();
}

export async function createScanInDb(token: string, payload: { image: string; result: any; confidence: number }): Promise<any> {
  const res = await fetch(`${API_BASE}/user/scan-history`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menyimpan riwayat scan");
  return data;
}

export async function getLeaderboardFromDb(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/leaderboard`);
  if (!res.ok) throw new Error("Gagal mematangkan data klasemen.");
  return await res.json();
}

// ==========================================
// ADMIN DASHBOARD API FUNCTIONS
// ==========================================

export async function getAdminAnalyticsFromDb(token: string): Promise<AdminAnalytics> {
  const res = await fetch(`${API_BASE}/admin/analytics`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memuat statistik");
  return data;
}

export async function getAdminUsersFromDb(token: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal mengambil daftar pengguna");
  return data;
}

export async function deleteAdminUserInDb(token: string, userId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memproses penghapusan user");
  return data;
}

export async function createAdminArticleInDb(token: string, payload: any): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/articles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal membuat artikel");
  return data;
}

export async function updateAdminArticleInDb(token: string, id: string, payload: any): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/articles/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menyunting artikel");
  return data;
}

export async function deleteAdminArticleInDb(token: string, id: string): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/articles/${id}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menghapus artikel");
  return data;
}

export async function createAdminQuizInDb(token: string, payload: any): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/quizzes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal membuat kuis");
  return data;
}

export async function updateAdminQuizInDb(token: string, id: string, payload: any): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/quizzes/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memperbarui kuis");
  return data;
}

export async function deleteAdminQuizInDb(token: string, id: string): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/quizzes/${id}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menghapus kuis");
  return data;
}

// ==========================================
// SOCIAL & FRIEND SYSTEM SERVICES
// ==========================================

export interface SocialFriend {
  id: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
  streak: number;
  createdAt: string;
  status?: string; // NONE, FRIEND, SENT, RECEIVED
  requestId?: string;
}

export interface FriendRequestsResponse {
  received: any[];
  sent: any[];
}

export interface SocialActivity {
  id: string;
  userId: string;
  activityType: string;
  details: string;
  points: number;
  createdAt: string;
  user: {
    id: string;
    username: string;
    avatar: string;
  };
}

export interface FriendChallenge {
  id: string;
  challengerId: string;
  inviteeId: string;
  challengeType: string; // XP_RACE, QUIZ_BATTLE, SCAN_CHALLENGE, STREAK_CHALLENGE
  durationDays: number;
  targetValue: number;
  rewardXp: number;
  challengerProgress: number;
  inviteeProgress: number;
  status: string; // PENDING, ACCEPTED, REJECTED, DECLINED, COMPLETED, EXPIRED
  winnerId?: string;
  expiresAt: string;
  createdAt: string;
  challenger: { id: string; username: string; avatar: string; xp: number };
  invitee: { id: string; username: string; avatar: string; xp: number };
  winner?: { id: string; username: string };
}

export interface SocialNotification {
  id: string;
  userId: string;
  type: string;
  refId?: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// 1. Search users to add as friend
export async function searchFriendsFromDb(token: string, query: string): Promise<SocialFriend[]> {
  const res = await fetch(`${API_BASE}/friends/search?query=${encodeURIComponent(query)}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal mencari pejuang sampah");
  return res.json();
}

// 2. Send friend request
export async function sendFriendRequestInDb(token: string, receiverId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ receiverId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal mengirim permintaan pertemanan");
  return data;
}

// 3. Get pending requests
export async function getFriendRequestsFromDb(token: string): Promise<FriendRequestsResponse> {
  const res = await fetch(`${API_BASE}/friends/requests`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memuat daftar permintaan pertemanan");
  return res.json();
}

// 4. Respond to friend request (ACCEPT or REJECT)
export async function respondToFriendRequestInDb(token: string, requestId: string, action: "ACCEPT" | "REJECT"): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/request/${requestId}/respond`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ action })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menanggapi permintaan pertemanan");
  return data;
}

// 5. Get active friends list
export async function getFriendsFromDb(token: string): Promise<SocialFriend[]> {
  const res = await fetch(`${API_BASE}/friends`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memperoleh daftar teman");
  return res.json();
}

// 6. Delete a friendship connection
export async function deleteFriendshipInDb(token: string, friendId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/${friendId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menghapus pertemanan");
  return data;
}

// 7. Get social Activity Feed
export async function getSocialActivityFeedFromDb(token: string): Promise<SocialActivity[]> {
  const res = await fetch(`${API_BASE}/friends/activity-feed`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memproses lini masa sosial");
  return res.json();
}

// 8. Get friend-only leaderboard rankings
export async function getFriendLeaderboardFromDb(token: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/friends/leaderboard`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memproses papan juara teman");
  return res.json();
}

// 9. Load Friend Challenges
export async function getFriendChallengesFromDb(token: string): Promise<FriendChallenge[]> {
  const res = await fetch(`${API_BASE}/friends/challenges`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memuat tantangan duel");
  return res.json();
}

// 10. Direct create friend challenge
export async function createChallengeInDb(
  token: string, 
  inviteeId: string, 
  challengeType: string, 
  durationDays: number, 
  targetValue: number, 
  rewardXp: number
): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/challenges`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ inviteeId, challengeType, durationDays, targetValue, rewardXp })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal meluncurkan tantangan duel baru");
  return data;
}

// 11. Respond to friend challenge invitation
export async function respondToChallengeInDb(token: string, challengeId: string, action: "ACCEPT" | "DECLINED"): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/challenges/${challengeId}/respond`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ action })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal menjawab undangan duel");
  return data;
}

// 12. Load notifications
export async function getNotificationsFromDb(token: string): Promise<SocialNotification[]> {
  const res = await fetch(`${API_BASE}/notifications`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memproses pemberitahuan");
  return res.json();
}

// 13. Mark single notification as read
export async function markNotificationAsReadInDb(token: string, notificationId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal memperbarui status notifikasi");
  return res.json();
}

// 14. Mark all notifications as read
export async function markAllNotificationsAsReadInDb(token: string): Promise<any> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Gagal menandai seluruh notifikasi");
  return res.json();
}

// 15. Get detailed profile of a friend or user by username
export async function getFriendProfileFromDb(token: string, username: string): Promise<any> {
  const res = await fetch(`${API_BASE}/friends/profile/${encodeURIComponent(username)}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal memuat profil pejuang");
  return data;
}




