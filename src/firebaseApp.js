import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from './firebaseConfig';

// Prevent re-initializing the app if already initialized (important in hot-reload/dev)
const apps = getApps();
console.log('🔍 [firebaseApp] Number of existing app instances:', apps.length);

const app = apps.length ? getApp() : initializeApp(firebaseConfig);
const database = getDatabase(app);
const firestore = getFirestore(app);

// CRITICAL DIAGNOSTIC LOGS
console.log('═══════════════════════════════════════════════════');
console.log('🚀 [firebaseApp] FIREBASE INITIALIZATION');
console.log('═══════════════════════════════════════════════════');
console.log('✅ App name:', app.name || '[DEFAULT]');
console.log('✅ ProjectId from app.options:', app.options?.projectId);
console.log('✅ ProjectId from config:', firebaseConfig.projectId);
console.log('✅ Match?', app.options?.projectId === firebaseConfig.projectId ? '✓ YES' : '✗ NO MISMATCH!');
console.log('✅ Firestore instance created?', firestore ? 'YES' : 'NO ❌');
console.log('✅ Auth Domain:', firebaseConfig.authDomain);
console.log('═══════════════════════════════════════════════════');

export { app, database, firestore };
