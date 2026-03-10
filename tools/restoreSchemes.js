import { initializeApp, getApps, getApp } from 'firebase/app';
import {
    getFirestore,
    collectionGroup,
    getDocs,
    doc,
    setDoc,
    serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function restore() {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);
    console.log('--- Restoring Master Scheme List ---');

    try {
        // Query ALL documents in collections named 'year_1'
        // This is a reliable way to find which schemes have data
        console.log('Searching for subjects to identify active schemes...');
        const querySnapshot = await getDocs(collectionGroup(db, 'year_1'));

        const schemeIds = new Set();
        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.schemeId) {
                schemeIds.add(data.schemeId.toString());
            }
        });

        console.log(`Found ${schemeIds.size} unique schemes with data:`, Array.from(schemeIds));

        for (const schemeId of schemeIds) {
            console.log(`Restoring scheme: ${schemeId}`);
            await setDoc(doc(db, 'schemes', schemeId), {
                restoredAt: serverTimestamp(),
                managedBy: 'restoration-script'
            }, { merge: true });
        }

        console.log('Restoration complete! Restart the app to see the changes.');
    } catch (error) {
        console.error('Restoration failed:', error);
    }
}

restore();
