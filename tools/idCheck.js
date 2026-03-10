import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function check() {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);

    console.log('--- Departments defined in College ---');
    const collegesSnap = await getDocs(collection(db, 'colleges'));
    let idukkiId = '';
    collegesSnap.forEach(d => {
        if ((d.data().name || '').toUpperCase().includes('IDUKKI')) idukkiId = d.id;
    });

    if (idukkiId) {
        const deptsSnap = await getDocs(collection(db, 'colleges', idukkiId, 'departments'));
        deptsSnap.forEach(d => {
            console.log(`Dept ID: ${d.id}, Name: ${d.data().name || d.data().departmentName}`);
        });
    }

    console.log('\n--- Folders in subjects/2019 (Departments) ---');
    // Note: We can't list subcollections on client SDK.
    // Instead, we can try to guess or use collectionGroup to find what's there.
    // But since we saw 'Pkkqc...' in screenshot, let's just confirm if THAT exists.
    const path = 'subjects/2019/Pkkqc2tsQ69INE5cpBvW/year_3/sem_6';
    const snap = await getDocs(collection(db, path));
    console.log(`Checking specifically subjects/2019/Pkkqc2tsQ69INE5cpBvW/year_3/sem_6 -> Found: ${snap.size}`);
}

check();
