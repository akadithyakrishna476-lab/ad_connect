import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function check() {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);
    console.log('--- SUBJECT DATA HIERARCHY CHECK ---');

    try {
        const schemes = ['2019', '2024'];
        for (const s of schemes) {
            console.log(`\nScheme: ${s}`);
            // Check top level under subjects/{scheme}
            // Note: subjects/{scheme} is a doc, we can't 'listCollections' in JS SDK
            // But we know the next level is departmentId.
            // Since we can't list collections, let's look for departments.
            const colSnap = await getDocs(collection(db, 'colleges'));
            let idukki = null;
            colSnap.forEach(d => {
                if ((d.data().name || '').toUpperCase().includes('IDUKKI')) idukki = d.id;
            });

            if (idukki) {
                const depts = await getDocs(collection(db, 'colleges', idukki, 'departments'));
                for (const d of depts.docs) {
                    const deptId = d.id;
                    const path = `subjects/${s}/${deptId}/year_3/sem_6`;
                    const snap = await getDocs(collection(db, path));
                    console.log(`Checking path: ${path} -> Found: ${snap.size} subjects`);
                    if (snap.size > 0) {
                        snap.forEach(sub => console.log(`  - ${sub.id}: ${sub.data().fullName}`));
                    } else {
                        // Try without underscore
                        const altPath = `subjects/${s}/${deptId}/year3/sem6`;
                        const altSnap = await getDocs(collection(db, altPath));
                        if (altSnap.size > 0) {
                            console.log(`  [ALT FOUND] ${altPath} -> ${altSnap.size} subjects`);
                        }
                    }
                }
            }
        }
    } catch (e) {
        console.error('Check failed:', e);
    }
}

check();
