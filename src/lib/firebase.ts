import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Connectivity validation
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'system', 'health'));
    console.log("[Firebase] 🔥 Connection successful");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("[Firebase] ⚠️ Client is offline or config is invalid.");
    } else {
      console.log("[Firebase] ℹ️ Connection test completed.");
    }
  }
}

testConnection();
