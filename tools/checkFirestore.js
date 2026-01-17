import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function main() {
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  const db = getFirestore(app);
  console.log('[checkFirestore] app name:', app.name || '(default)');
  console.log('[checkFirestore] projectId:', app.options && app.options.projectId);
  try {
    const snap = await getDocs(collection(db, 'colleges'));
    console.log('[checkFirestore] colleges count:', snap.size);
    snap.forEach((d) => console.log('[checkFirestore] doc:', d.id, d.data()));
  } catch (err) {
    console.error('[checkFirestore] error reading colleges:', err);
  }
}

main().catch(console.error);
