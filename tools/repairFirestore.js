import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function repair() {
    console.log('--- STARTING FIRESTORE REPAIR ---');
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);

    const schemesToRestore = ['2019', '2024'];

    try {
        for (const schemeId of schemesToRestore) {
            console.log(`Restoring master document for scheme: ${schemeId}...`);
            await setDoc(doc(db, 'schemes', schemeId), {
                restoredAt: serverTimestamp(),
                managedBy: 'system-repair-script',
                isActive: true
            }, { merge: true });
            console.log(`SUCCESS: ${schemeId} restored.`);
        }
        console.log('--- REPAIR COMPLETE ---');
    } catch (error) {
        console.error('REPAIR FAILED:', error);
    }
}

repair();
