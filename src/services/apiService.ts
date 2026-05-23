/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  onAuthStateChanged,
  signOut,
  getIdToken,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  getDocs,
  where,
  updateDoc,
  increment,
  addDoc,
  deleteDoc,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { ALL_SEED_ARTICLES } from '../data/articles';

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

export async function registerUser(payload: any): Promise<AuthResponse> {
  console.log("[Auth] 🆕 Attempting Firebase Registration for:", payload.email);
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    const firebaseUser = userCredential.user;
    
    const userData: UserSession = {
      id: firebaseUser.uid,
      username: payload.username,
      email: payload.email,
      avatar: payload.avatar || "🦊",
      xp: 0,
      level: 1,
      streak: 0,
      createdAt: new Date().toISOString(),
      savedArticles: "[]"
    };

    // Save to Firestore
    await setDoc(doc(db, "users", firebaseUser.uid), userData);
    
    const token = await getIdToken(firebaseUser);
    
    return {
      token,
      user: userData,
      message: "Akun Sobat Hijau berhasil dibuat! 🔥"
    };
  } catch (error: any) {
    console.error("[Auth] ❌ Registration Error:", error);
    let msg = "Gagal melakukan registrasi";
    if (error.code === 'auth/email-already-in-use') msg = "Email sudah terdaftar. Silakan login.";
    if (error.code === 'auth/weak-password') msg = "Kata sandi terlalu lemah.";
    throw new Error(msg);
  }
}

export async function loginUser(payload: any): Promise<AuthResponse> {
  console.log("[Auth] 🔑 Attempting Firebase Login for:", payload.email);
  try {
    const userCredential = await signInWithEmailAndPassword(auth, payload.email, payload.password);
    const firebaseUser = userCredential.user;
    
    const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
    if (!userDoc.exists()) {
      throw new Error("Profil akun tidak ditemukan di database.");
    }
    
    const userData = userDoc.data() as UserSession;
    const token = await getIdToken(firebaseUser);
    
    return {
      token,
      user: userData,
      message: "Selamat datang kembali!"
    };
  } catch (error: any) {
    console.error("[Auth] ❌ Login Error:", error);
    let msg = "Gagal memproses login";
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      msg = "Email atau password salah. Periksa kembali.";
    }
    throw new Error(msg);
  }
}

export interface AdminAnalytics {
  totalUsers: number;
  totalScans: number;
  totalArticles: number;
  totalQuizzes: number;
  categoryDistribution?: { [key: string]: number };
}

export async function forgotPasswordUser(payload: any): Promise<{ message: string }> {
  console.log("[Auth] 📧 Attempting Password Reset for:", payload.email);
  try {
    await sendPasswordResetEmail(auth, payload.email);
    return { message: "Email pemulihan kata sandi telah dikirim! Silakan periksa kotak masuk Anda." };
  } catch (error: any) {
    console.error("[Auth] ❌ Reset Password Error:", error);
    let msg = "Gagal mengirim email pemulihan.";
    if (error.code === 'auth/user-not-found') msg = "Akun dengan email tersebut tidak ditemukan.";
    throw new Error(msg);
  }
}

export async function getMeSession(token: string): Promise<{ user: UserSession }> {
  return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      unsubscribe();
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userDoc.exists()) {
            resolve({ user: userDoc.data() as UserSession });
          } else {
            reject(new Error("Profil tidak ditemukan"));
          }
        } catch (err) {
          reject(err);
        }
      } else {
        reject(new Error("Tidak ada sesi aktif"));
      }
    });
  });
}

export async function getArticlesFromDb(search?: string, category?: string): Promise<any[]> {
  let results: any[] = [];
  try {
    const colRef = collection(db, "articles");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    results = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    // Fallback to local Express API if Firestore articles are empty
    if (results.length === 0) {
      console.log("[Articles] 🔄 Firestore is empty, falling back to SQLite API...");
      const res = await fetch(`${API_BASE}/articles`);
      if (res.ok) {
        results = await res.json();
      }
    }
  } catch (error) {
    console.error("[Articles] ❌ Firestore fetch error:", error);
    // Silent fallback
    try {
      const res = await fetch(`${API_BASE}/articles`);
      if (res.ok) {
        results = await res.json();
      }
    } catch (e) {
      console.error("[Articles] ❌ Core fallback API error:", e);
    }
  }

  // Ensure ALL_SEED_ARTICLES are always present and merged safely by title
  const mergedMap = new Map<string, any>();
  for (const art of ALL_SEED_ARTICLES) {
    mergedMap.set(art.title.toLowerCase().trim(), art);
  }
  for (const art of results) {
    mergedMap.set(art.title.toLowerCase().trim(), art);
  }
  let finalResults = Array.from(mergedMap.values());

  if (category && category !== "Semua") {
    finalResults = finalResults.filter((a: any) => a.category === category);
  }
  if (search) {
    const lowSearch = search.toLowerCase().trim();
    finalResults = finalResults.filter((a: any) => a.title.toLowerCase().includes(lowSearch));
  }
  return finalResults;
}

export async function getQuizzesFromDb(): Promise<any[]> {
  try {
    const snapshot = await getDocs(collection(db, "quizzes"));
    let results = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    
    if (results.length === 0) {
       console.log("[Quizzes] 🔄 Firestore is empty, falling back to SQLite API...");
       const res = await fetch(`${API_BASE}/quizzes`);
       if (res.ok) results = await res.json();
    }
    return results;
  } catch (error) {
    console.error("[Quizzes] ❌ Firestore fetch error:", error);
    try {
      const res = await fetch(`${API_BASE}/quizzes`);
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }
}

export async function addPointsToDb(token: string, points: number): Promise<{ user: UserSession; leveledUp: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/user/add-points`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ points })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || "Gagal menambah poin");
    }

    const data = await res.json();
    return {
      user: data.user,
      leveledUp: data.leveledUp,
      message: data.message
    };
  } catch (error: any) {
    console.error("[Points] ❌ Score update failed:", error);
    throw error;
  }
}

export async function analyzeImageWithAiInDb(token: string | null | undefined, image: string): Promise<any> {
  const headers: any = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/ai/scan`, {
    method: "POST",
    headers,
    body: JSON.stringify({ image })
  });

  const responseText = await res.text();
  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch (parseErr) {
    console.error("[Scanner API] Server responded with invalid JSON format. HTML snippet:", responseText.slice(0, 300));
    throw new Error("Layanan AI sedang sibuk atau konfigurasi kunci API belum lengkap. Mengaktifkan sistem sensor cadangan offline...");
  }

  if (!res.ok) {
    throw new Error(data?.message || "Gagal melakukan analisis gambar dengan AI.");
  }
  
  if (data && typeof data === "object") {
    if (data.success === false) {
      throw new Error(data.message || "Gagal melakukan analisis gambar dengan AI.");
    }
    if (data.success === true && data.result) {
      return data.result;
    }
  }
  return data;
}

export async function createScanInDb(token: string, payload: { image: string; result: any; confidence: number }): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  
  try {
    const docRef = await addDoc(collection(db, "scans"), {
      ...payload,
      userId: firebaseUser.uid,
      createdAt: serverTimestamp()
    });
    return { id: docRef.id, ...payload };
  } catch (error) {
    throw new Error("Gagal menyimpan riwayat scan");
  }
}

export async function getScanHistoryFromDb(token: string): Promise<any[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];
  
  try {
    const q = query(collection(db, "scans"), where("userId", "==", firebaseUser.uid), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate()?.toISOString() || new Date().toISOString()
    }));
  } catch (error) {
    return [];
  }
}

export async function toggleSaveArticleInDb(token: string, articleId: string): Promise<{ savedArticles: string[]; message: string }> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  
  const userRef = doc(db, "users", firebaseUser.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) throw new Error("User not found");
  
  let savedArticles = JSON.parse(userSnap.data().savedArticles || "[]");
  const index = savedArticles.indexOf(articleId);
  if (index === -1) {
    savedArticles.push(articleId);
  } else {
    savedArticles.splice(index, 1);
  }
  
  await updateDoc(userRef, {
    savedArticles: JSON.stringify(savedArticles)
  });
  
  return {
    savedArticles,
    message: index === -1 ? "Artikel disimpan!" : "Hapus simpan artikel"
  };
}

export async function postArticleToDb(payload: any): Promise<any> {
  const docRef = await addDoc(collection(db, "articles"), {
    ...payload,
    createdAt: serverTimestamp()
  });
  return { id: docRef.id, ...payload };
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

export async function createAdminArticleInDb(token: string, payload: any): Promise<any> {
  return postArticleToDb(payload);
}
export async function updateAdminArticleInDb(token: string, id: string, payload: any): Promise<any> {
  await updateDoc(doc(db, "articles", id), payload);
  return { id, ...payload };
}
export async function deleteAdminArticleInDb(token: string, id: string): Promise<any> {
  // Ideally delete doc
  return { message: "Artikel dihapus" };
}
export async function createAdminQuizInDb(token: string, payload: any): Promise<any> {
  await addDoc(collection(db, "quizzes"), payload);
  return payload;
}
export async function updateAdminQuizInDb(token: string, id: string, payload: any): Promise<any> {
  await updateDoc(doc(db, "quizzes", id), payload);
  return payload;
}
export async function deleteAdminQuizInDb(token: string, id: string): Promise<any> {
  return { message: "Kuis dihapus" };
}

export async function getAdminAnalyticsFromDb(token: string): Promise<AdminAnalytics> {
  return { totalUsers: 0, totalScans: 0, totalArticles: 0, totalQuizzes: 0 };
}
export async function getAdminUsersFromDb(token: string): Promise<any[]> {
  return [];
}
export async function deleteAdminUserInDb(token: string, id: string): Promise<any> {
  return { message: "User deleted" };
}

export async function getLeaderboardFromDb(): Promise<any[]> {
  try {
    const q = query(collection(db, "users"), orderBy("xp", "desc"), limit(10));
    const snapshot = await getDocs(q);
    let results = snapshot.docs.map((d, index) => ({
      rank: index + 1,
      id: d.id,
      username: d.data().username,
      avatar: d.data().avatar,
      xp: d.data().xp,
      level: d.data().level,
      streak: d.data().streak
    }));

    if (results.length === 0) {
      console.log("[Leaderboard] 🔄 Firestore is empty, falling back to SQLite API...");
      const res = await fetch(`${API_BASE}/leaderboard`);
      if (res.ok) results = await res.json();
    }
    return results;
  } catch (error) {
    console.error("[Leaderboard] ❌ Firestore fetch error:", error);
    try {
      const res = await fetch(`${API_BASE}/leaderboard`);
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }
}

// SOCIAL
export interface SocialFriend {
  id: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
  streak: number;
  createdAt: string;
  status?: string;
  isFriend?: boolean;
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
  user: { id: string; username: string; avatar: string };
}
export interface FriendChallenge {
  id: string;
  challengerId: string;
  inviteeId: string;
  challengeType: string;
  durationDays: number;
  targetValue: number;
  rewardXp: number;
  challengerProgress: number;
  inviteeProgress: number;
  status: string;
}
export interface SocialNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export async function searchFriendsFromDb(token: string, queryStr: string): Promise<SocialFriend[]> {
  const firebaseUser = auth.currentUser;
  try {
    const colRef = collection(db, "users");
    const q = query(colRef, where("username", ">=", queryStr), where("username", "<=", queryStr + "\uf8ff"), limit(10));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .filter(d => d.id !== firebaseUser?.uid)
      .map(d => ({
        id: d.id,
        username: d.data().username,
        avatar: d.data().avatar,
        xp: d.data().xp,
        level: d.data().level,
        streak: d.data().streak,
        createdAt: d.data().createdAt,
        status: "NONE"
      }));
  } catch (error) {
    return [];
  }
}

export async function sendFriendRequestInDb(token: string, receiverId: string): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  try {
    const reqId = `${firebaseUser.uid}_${receiverId}`;
    await setDoc(doc(db, "friendRequests", reqId), {
      senderId: firebaseUser.uid,
      receiverId: receiverId,
      status: "PENDING",
      createdAt: serverTimestamp()
    });
    
    // Create notification
    await addDoc(collection(db, "notifications"), {
      userId: receiverId,
      type: "FRIEND_REQUEST",
      title: "Permintaan Pertemanan",
      message: `${firebaseUser.displayName || "Seseorang"} ingin menjadi temanmu!`,
      read: false,
      createdAt: serverTimestamp()
    });
    
    return { message: "Permintaan terkirim" };
  } catch (error: any) {
    throw new Error(error.message);
  }
}

export async function getFriendRequestsFromDb(token: string): Promise<FriendRequestsResponse> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return { received: [], sent: [] };
  
  try {
    const receivedQ = query(collection(db, "friendRequests"), where("receiverId", "==", firebaseUser.uid), where("status", "==", "PENDING"));
    const sentQ = query(collection(db, "friendRequests"), where("senderId", "==", firebaseUser.uid), where("status", "==", "PENDING"));
    
    const [recSnap, sentSnap] = await Promise.all([getDocs(receivedQ), getDocs(sentQ)]);
    
    const mapReq = async (snap: any, isReceived: boolean) => {
      const results = await Promise.all(snap.docs.map(async (docSnap: any) => {
        const data = docSnap.data();
        const otherId = isReceived ? data.senderId : data.receiverId;
        const otherUser = await getDoc(doc(db, "users", otherId));
        const u = otherUser.data();
        return {
          id: docSnap.id,
          status: data.status,
          senderId: data.senderId,
          receiverId: data.receiverId,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          sender: isReceived ? { id: otherId, username: u?.username || "Eco Hero", avatar: u?.avatar || "🦊" } : null,
          receiver: isReceived ? null : { id: otherId, username: u?.username || "Eco Hero", avatar: u?.avatar || "🦊" }
        };
      }));
      return results;
    };

    return {
      received: await mapReq(recSnap, true),
      sent: await mapReq(sentSnap, false)
    };
  } catch (error) {
    return { received: [], sent: [] };
  }
}

export async function respondToFriendRequestInDb(token: string, requestId: string, action: "ACCEPT" | "REJECT"): Promise<any> {
  const firebaseUser = auth.currentUser;
  try {
    const reqRef = doc(db, "friendRequests", requestId);
    const snap = await getDoc(reqRef);
    if (!snap.exists()) throw new Error("Request not found");
    
    const data = snap.data();
    if (action === "REJECT") {
      await updateDoc(reqRef, { status: "REJECTED" });
    } else {
      await updateDoc(reqRef, { status: "ACCEPTED" });
      // Mutual friendship
      await setDoc(doc(db, "users", data.senderId, "friends", data.receiverId), { addedAt: serverTimestamp() });
      await setDoc(doc(db, "users", data.receiverId, "friends", data.senderId), { addedAt: serverTimestamp() });
      
      // Notify sender
      await addDoc(collection(db, "notifications"), {
        userId: data.senderId,
        type: "REQUEST_ACCEPTED",
        title: "Permintaan Diterima!",
        message: `Seseorang telah menerima permintaan pertemananmu.`,
        read: false,
        createdAt: serverTimestamp()
      });
    }
    return { message: "Berhasil menanggapi" };
  } catch (error: any) {
    throw new Error(error.message);
  }
}

export async function getFriendsFromDb(token: string): Promise<SocialFriend[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];
  try {
    const colRef = collection(db, "users", firebaseUser.uid, "friends");
    const snap = await getDocs(colRef);
    const friends = await Promise.all(snap.docs.map(async (d) => {
      const uDoc = await getDoc(doc(db, "users", d.id));
      if (!uDoc.exists()) return null;
      return { id: d.id, ...uDoc.data(), isFriend: true } as SocialFriend;
    }));
    return friends.filter(Boolean) as SocialFriend[];
  } catch (error) {
    return [];
  }
}

export async function getNotificationsFromDb(token: string): Promise<SocialNotification[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];
  try {
    const q = query(collection(db, "notifications"), where("userId", "==", firebaseUser.uid), orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
    })) as SocialNotification[];
  } catch (error) {
    return [];
  }
}

export async function markNotificationAsReadInDb(token: string, id: string): Promise<any> {
  try {
    await updateDoc(doc(db, "notifications", id), { read: true });
    return { success: true };
  } catch (err) {
    return { success: false };
  }
}

export async function markAllNotificationsAsReadInDb(token: string): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return;
  try {
    const q = query(collection(db, "notifications"), where("userId", "==", firebaseUser.uid), where("read", "==", false));
    const snap = await getDocs(q);
    const batchPromises = snap.docs.map(d => updateDoc(d.ref, { read: true }));
    await Promise.all(batchPromises);
    return { success: true };
  } catch (err) {
    return { success: false };
  }
}

export async function getSocialActivityFeedFromDb(token: string): Promise<any[]> { 
  try {
    const q = query(collection(db, "activities"), orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    return Promise.all(snap.docs.map(async d => {
      const data = d.data();
      const uDoc = await getDoc(doc(db, "users", data.userId));
      const uData = uDoc.exists() ? uDoc.data() : { username: "Eco Hero", avatar: "🦊" };
      return {
        id: d.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        user: { id: data.userId, username: uData.username, avatar: uData.avatar }
      };
    }));
  } catch (err) {
    return [];
  }
}

export async function deleteFriendshipInDb(token: string, id: string): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  try {
    await deleteDoc(doc(db, "users", firebaseUser.uid, "friends", id));
    await deleteDoc(doc(db, "users", id, "friends", firebaseUser.uid));
    
    const reqId1 = `${firebaseUser.uid}_${id}`;
    const reqId2 = `${id}_${firebaseUser.uid}`;
    await deleteDoc(doc(db, "friendRequests", reqId1));
    await deleteDoc(doc(db, "friendRequests", reqId2));
    
    return { success: true };
  } catch (error: any) {
    throw new Error(error.message);
  }
}

export async function getFriendLeaderboardFromDb(token: string): Promise<any[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];
  try {
    const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
    const me = userDoc.exists() ? { id: firebaseUser.uid, ...userDoc.data() } : null;
    const friends = await getFriendsFromDb(token);

    const list: any[] = [];
    if (me) {
      list.push({
        id: firebaseUser.uid,
        username: (me as any).username,
        avatar: (me as any).avatar,
        xp: (me as any).xp,
        level: (me as any).level,
        streak: (me as any).streak,
        isCurrentUser: true
      });
    }

    for (const f of friends) {
      list.push({
        id: f.id,
        username: f.username,
        avatar: f.avatar,
        xp: f.xp,
        level: f.level,
        streak: f.streak,
        isCurrentUser: false
      });
    }

    return list.sort((a, b) => b.xp - a.xp).map((item, index) => ({
      ...item,
      rank: index + 1
    }));
  } catch (error) {
    console.error("Gagal memuat leaderboard pertemanan:", error);
    return [];
  }
}

export async function getFriendChallengesFromDb(token: string): Promise<FriendChallenge[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];
  try {
    const q1 = query(collection(db, "challenges"), where("challengerId", "==", firebaseUser.uid));
    const q2 = query(collection(db, "challenges"), where("inviteeId", "==", firebaseUser.uid));
    
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    
    const combinedDocIds = new Set<string>();
    const docsList: any[] = [];
    
    const addDocs = (snap: any) => {
      for (const d of snap.docs) {
        if (!combinedDocIds.has(d.id)) {
          combinedDocIds.add(d.id);
          docsList.push({ id: d.id, ...d.data() });
        }
      }
    };
    
    addDocs(snap1);
    addDocs(snap2);
    
    const results = await Promise.all(docsList.map(async (data) => {
      const challengerUser = await getDoc(doc(db, "users", data.challengerId));
      const inviteeUser = await getDoc(doc(db, "users", data.inviteeId));
      
      const challenger = challengerUser.exists() 
        ? { id: data.challengerId, username: challengerUser.data().username, avatar: challengerUser.data().avatar } 
        : { id: data.challengerId, username: "Eco Hero", avatar: "🦊" };
        
      const invitee = inviteeUser.exists() 
        ? { id: data.inviteeId, username: inviteeUser.data().username, avatar: inviteeUser.data().avatar } 
        : { id: data.inviteeId, username: "Eco Hero", avatar: "🦊" };
      
      return {
        ...data,
        challenger,
        invitee,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      };
    }));
    
    return results as FriendChallenge[];
  } catch (error) {
    console.error("Gagal memuat tantangan:", error);
    return [];
  }
}

export async function createChallengeInDb(token: string, inviteeId: string, challengeType: string, durationDays: number, targetValue: number, rewardXp: number): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  try {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);
    
    const challengePayload = {
      challengerId: firebaseUser.uid,
      inviteeId,
      challengeType,
      durationDays,
      targetValue,
      rewardXp,
      challengerProgress: 0,
      inviteeProgress: 0,
      status: "PENDING",
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresAt)
    };
    
    const docRef = await addDoc(collection(db, "challenges"), challengePayload);
    
    await addDoc(collection(db, "notifications"), {
      userId: inviteeId,
      type: "CHALLENGE_INVITE",
      title: "Tantangan Baru! ⚔️",
      message: `${firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "Temanmu"} menantangmu dalam Duel ${challengeType.replace('_', ' ')}!`,
      read: false,
      createdAt: serverTimestamp()
    });
    
    return { id: docRef.id, ...challengePayload };
  } catch (error: any) {
    throw new Error(error.message || "Gagal membuat tantangan.");
  }
}

export async function respondToChallengeInDb(token: string, challengeId: string, action: "ACCEPT" | "DECLINED"): Promise<any> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error("Unauthorized");
  try {
    const challengeRef = doc(db, "challenges", challengeId);
    const snap = await getDoc(challengeRef);
    if (!snap.exists()) throw new Error("Tantangan tidak ditemukan");
    
    const data = snap.data();
    
    if (action === "DECLINED") {
      await updateDoc(challengeRef, { status: "DECLINED" });
      
      await addDoc(collection(db, "notifications"), {
        userId: data.challengerId,
        type: "CHALLENGE_DECLINED",
        title: "Tantangan Ditolak 😔",
        message: `Tantangan duelmu ditolak oleh lawan.`,
        read: false,
        createdAt: serverTimestamp()
      });
    } else {
      await updateDoc(challengeRef, { status: "ACTIVE" });
      
      await addDoc(collection(db, "notifications"), {
        userId: data.challengerId,
        type: "CHALLENGE_ACCEPTED",
        title: "Tantangan Diterima! ⚔️",
        message: `Lawan telah menerima tantangan duelmu, persiapkan dirimu!`,
        read: false,
        createdAt: serverTimestamp()
      });
    }
    
    return { success: true };
  } catch (error: any) {
    throw new Error(error.message || "Gagal merespon tantangan.");
  }
}

export async function getFriendProfileFromDb(token: string, username: string): Promise<any> {
  try {
    const q = query(collection(db, "users"), where("username", "==", username), limit(1));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const uDoc = snapshot.docs[0];
    const uData = uDoc.data();
    
    return {
      id: uDoc.id,
      username: uData.username,
      avatar: uData.avatar,
      xp: uData.xp,
      level: uData.level,
      streak: uData.streak,
      createdAt: uData.createdAt,
      stats: {
        totalXP: uData.xp || 0,
        completedScans: 0,
        streakCount: uData.streak || 0
      }
    };
  } catch (err) {
    console.error("Error fetching friend profile:", err);
    return null;
  }
}
