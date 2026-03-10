import { initializeApp, getApps, getApp } from 'firebase/app';
import {
    getFirestore,
    collection,
    getDocs,
    doc,
    setDoc,
    serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function main() {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);
    console.log('[migrateSubjects] app:', app.name || '(default)');

    try {
        const subjectsSnap = await getDocs(collection(db, 'subjects'));
        console.log('[migrateSubjects] flat subjects found:', subjectsSnap.size);

        let migratedCount = 0;
        for (const s of subjectsSnap.docs) {
            const data = s.data();
            const { schemeId, year, semester, fullName, shortName, code } = data;

            if (!schemeId || !year || !semester) {
                console.warn(`[migrateSubjects] skipping subject ${s.id} due to missing fields:`, { schemeId, year, semester });
                continue;
            }

            const schemeDocId = schemeId.toString(); // e.g. "2019"
            const yearId = `year${year}`;
            const semId = `sem${semester}`;

            // 1. Ensure Scheme Doc exists
            await setDoc(doc(db, 'schemes', schemeDocId), { createdAt: serverTimestamp() }, { merge: true });

            // Path: schemes/{schemeId}/years/year{year}/semesters/sem{sem}/subjects/{subjectId}
            const subjectDocId = code || shortName || s.id;
            const newSubjectRef = doc(
                db,
                'schemes', schemeDocId,
                'years', yearId,
                'semesters', semId,
                'subjects', subjectDocId
            );

            await setDoc(newSubjectRef, {
                fullName,
                shortName,
                code: code || shortName,
                schemeId: schemeDocId,
                year: parseInt(year),
                semester: parseInt(semester),
                createdAt: data.createdAt || serverTimestamp()
            });

            console.log(`[migrateSubjects] migrated ${s.id} to ${newSubjectRef.path}`);
            migratedCount++;
        }

        console.log(`[migrateSubjects] migration complete. Migrated ${migratedCount} subjects.`);
    } catch (err) {
        console.error('[migrateSubjects] error:', err);
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
